import React, { Fragment, useEffect, useRef, useState } from "react";
import "./../../style.scss";
import isLazyLoadEnabled from "../../../../hooks/utils/lazyLoad";
import { isGoogleViewerUrl, GOOGLE_VIEWER_SANDBOX } from "../../../../hooks/utils/safeFileUrl";

/** Bundled sample PDF shown until a file is chosen; `pdfp.dir` is localized in the editor and on the front end. */
const exampleFile = () =>
  typeof pdfp !== "undefined" && pdfp?.dir ? `${pdfp.dir}assets/images/placeholder.pdf` : "";

/** The URL the viewer will really request. */
const extractFileParam = (url) => {
  if (typeof url !== "string" || !url.includes("viewer.html")) return url;
  try {
    return new URL(url, window.location.origin).searchParams.get("file") || url;
  } catch (e) {
    return url;
  }
};

/** Turn a 404 into something the reader can act on. */
/** Read the first bytes of a file: true when it is really empty, false when it has content, null when unknown. */
const isReallyEmpty = async (url) => {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const response = await fetch(url, { signal: controller?.signal });
    if (!response.ok || !response.body || typeof response.body.getReader !== "function") return null;
    const reader = response.body.getReader();
    let empty = true;
    for (;;) {
      const { done, value } = await reader.read();
      if (value && value.length) {
        empty = false;
        break;
      }
      if (done) break;
    }
    reader.cancel().catch(() => {});
    return empty;
  } catch (e) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
    controller?.abort();
  }
};

const describeMissingFile = (url, __, canDiagnose) => {
  if (!canDiagnose) {
    return __("This document is currently unavailable.", "pdf-poster");
  }

  return `${__("The PDF file could not be found (404).", "pdf-poster")} ${__("The saved link may point at a file that was moved, renamed or deleted -- re-select the file on this poster to repair it.", "pdf-poster")}\n${url}`;
};

const describeWrongType = (contentType, __) => {
  const type = String(contentType || "").split(";")[0].trim().toLowerCase();

  if (type.startsWith("image/")) {
    return __("This address points at an image, not a PDF. The saved media item may have been replaced -- re-select the file on this poster.", "pdf-poster");
  }
  if (type === "text/html") {
    return __("The server returned a web page instead of the PDF. The file is usually blocked by a login requirement, a hotlink protection rule or a security plugin.", "pdf-poster");
  }
  return null;
};

const describeBadResponse = (url, __, canDiagnose, probe) => {
  if (!canDiagnose) {
    return __("This document is currently unavailable.", "pdf-poster");
  }

  const wrongType = probe && probe.contentType ? describeWrongType(probe.contentType, __) : null;
  if (wrongType) {
    return `${wrongType}\n${url}`;
  }

  const detail = probe && probe.status
    // translators: %d is an HTTP status code, e.g. 403. Substituted with replace() rather
    ? __("The server answered with HTTP %d.", "pdf-poster").replace("%d", probe.status)
    : __("The server did not return the file as expected.", "pdf-poster");

  return `${__("The PDF could not be loaded.", "pdf-poster")} ${detail} ${__("A 403 usually means a security plugin, hotlink protection or the server's permissions are blocking the file; a 5xx means the server itself failed.", "pdf-poster")}\n${url}`;
};

export const LOAD_AHEAD = "300px";

function PDFJSViewer({ __, attributes, source = pdfp?.placeholder || exampleFile(), className, isBackend = false, isSelected = false, onGViewError, forceLoad = false, deferUntilOpen = false }) {
  const { hrScroll, title, socialShare } = attributes;
  const { position } = (socialShare || {});
  const [isLoaded, setIsLoaded] = useState(false);
  const [pdfError, setPdfError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  /** The viewer is only pointed at its PDF once the poster can actually be seen. */
  const [isActive, setIsActive] = useState(() => isBackend || (!isLazyLoadEnabled() && !deferUntilOpen));
  const wrapperRef = useRef(null);
  const iframeRef = useRef(null);

  const [isReady, setIsReady] = useState(false);
  const readyFallbackRef = useRef(null);

  const isLoadedRef = useRef(false);
  isLoadedRef.current = isLoaded;
  const probeRef = useRef(null);

  const onGViewErrorRef = useRef(onGViewError);
  onGViewErrorRef.current = onGViewError;

  const canDiagnose = isBackend || (typeof pdfp !== "undefined" && !!pdfp?.canEdit);

  useEffect(() => {
    if (forceLoad) setIsActive(true);
  }, [forceLoad]);

  useEffect(() => {
    if (isActive) return;

    const target = wrapperRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      setIsActive(true);
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setIsActive(true);
        observer.disconnect();
      }
    }, { rootMargin: LOAD_AHEAD });

    observer.observe(target);
    return () => observer.disconnect();
  }, [isActive]);

  useEffect(() => {
    setPdfError(null);
    setIsLoaded(false);
    setIsReady(false);
    probeRef.current = null;

    if (!source || !isActive) return;

    /** HTTP HEAD check to pre-validate the URL */
    const validatePdfUrl = async (url) => {
      if (url.includes("google.com/gview")) return;

      const fileToValidate = extractFileParam(url);

      try {
        const response = await fetch(fileToValidate, { method: "HEAD" });

        probeRef.current = {
          status: response.status,
          contentType: response.headers.get("Content-Type"),
        };

        if (response.status === 404) {
          setPdfError(describeMissingFile(fileToValidate, __, canDiagnose));
          return;
        }
        if (!response.ok) {
          console.warn(`PDF pre-check returned HTTP ${response.status}. Continuing load attempt.`);
          return;
        }

        const wrongType = describeWrongType(response.headers.get("Content-Type"), __);
        if (wrongType) {
          setPdfError(canDiagnose ? `${wrongType}\n${fileToValidate}` : __("This document is currently unavailable.", "pdf-poster"));
          return;
        }

        const contentLength = response.headers.get("Content-Length");
        if (contentLength && parseInt(contentLength, 10) === 0) {
          if ((await isReallyEmpty(fileToValidate)) === true) {
            setPdfError(__("The PDF file is empty or corrupted (0 bytes).", "pdf-poster"));
            return;
          }
          console.warn(`PDF pre-check: the server reported 0 bytes${response.headers.get("Content-Encoding") ? ` (Content-Encoding: ${response.headers.get("Content-Encoding")})` : ""}. Continuing load attempt.`);
        }
      } catch (error) {
        console.warn("PDF pre-check failed (likely CORS). Continuing load attempt.", error);
      }
    };

    validatePdfUrl(source);

    let timeoutId;
    if (source.includes("google.com/gview")) {
      timeoutId = setTimeout(() => {
        if (!isLoadedRef.current && typeof onGViewErrorRef.current === "function") {
          console.warn("Google Docs Viewer took too long to load. Falling back to PDF.js.");
          onGViewErrorRef.current();
        }
      }, 10000);
    }

    /** Listen for messages from custom.js inside the iframe */
    const handleMessage = (event) => {
      if (!event.data || !["PDFP_ERROR", "PDFP_LOADED"].includes(event.data.type)) return;

      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;

      if (event.data.type === "PDFP_LOADED") {
        setIsReady(true);
        return;
      }

      const raw = event.data.message || "";
      if (/missing pdf/i.test(raw)) {
        setPdfError(describeMissingFile(extractFileParam(source), __, canDiagnose));
        return;
      }

      if (/unexpected server response/i.test(raw)) {
        setPdfError(describeBadResponse(extractFileParam(source), __, canDiagnose, probeRef.current));
        return;
      }

      setPdfError(raw || __("An error occurred while loading the PDF.", "pdf-poster"));
    };

    const messageTarget = wrapperRef.current?.ownerDocument?.defaultView || window;
    messageTarget.addEventListener("message", handleMessage);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      clearTimeout(readyFallbackRef.current);
      messageTarget.removeEventListener("message", handleMessage);
    };
  }, [source, __, attempt, canDiagnose, isActive]);

  /** Exit fullscreen on the button's own document. */
  const exitFullScreen = (e) => {
    const doc = e.currentTarget?.ownerDocument || document;
    if (doc.fullscreenElement) doc.exitFullscreen();
  };

  const handleLoad = () => {
    if (!isActive) return;
    setIsLoaded(true);

    clearTimeout(readyFallbackRef.current);
    if (source.includes("google.com/gview")) {
      setIsReady(true);
    } else {
      readyFallbackRef.current = setTimeout(() => setIsReady(true), 20000);
    }
  };

  const renderLoading = () => (
    <div className="pdfp_loading_overlay" role="status" aria-live="polite">
      <span className="pdfp_spinner" aria-hidden="true"></span>
      <p>{(typeof pdfp !== "undefined" && pdfp?.i18n?.loadingPdf) || __("Loading PDF...", "pdf-poster")}</p>
    </div>
  );

  const renderError = (message) => (
    <div className="pdfp_error_container">
      <div className="pdfp_error_box">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        {String(message).split("\n").map((line, i) => (
          <p key={i} className={i === 0 ? undefined : "pdfp_error_detail"}>{line}</p>
        ))}
        <button onClick={() => setAttempt((n) => n + 1)} className="pdfp_retry_btn">
          {__("Retry", "pdf-poster")}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {source.includes("dropbox.com") ? (
        <div className="dropbox-embed-sdfsdfsdf" style={{ border: "2px solid #ddd" }}>
          <p>{__("Preview is not available for dropbox", "pdf-poster")}</p>
        </div>
      ) : (
        <Fragment>
          <div ref={wrapperRef} className={`iframe_wrapper ${className} ${hrScroll ? "pdfp_horizontal_scroll" : ""}`}>
            {isBackend && !isSelected && <div className="pdfp-embed-overlay"></div>}
            {!(isBackend && isSelected) && <div className="pdfp_frame_overlay"></div>}
            {pdfError ? (
              renderError(pdfError)
            ) : (
              <iframe key={attempt} ref={iframeRef} className="pdfp_iframe" src={isActive ? source : undefined} sandbox={isGoogleViewerUrl(source) ? GOOGLE_VIEWER_SANDBOX : undefined} title={title} onLoad={handleLoad}></iframe>
            )}
            {!pdfError && !isReady && renderLoading()}
            <span className="close" onClick={exitFullScreen}>
              &times;
            </span>
          </div>
        </Fragment>
      )}
    </>
  );
}

export default PDFJSViewer;
