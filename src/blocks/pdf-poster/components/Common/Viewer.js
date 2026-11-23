import { useEffect, useRef, useState } from "react";
import Header from "./Header";
import PDFJSViewer from "./PDFJSViewer";
import FlipbookViewer from "./FlipbookViewer";
import Style from "./Style";
import SocialShare from "./SocialShare";
import PopupTrigger from "./PopupTrigger";
import matchProtocol from "../../../../hooks/utils/matchProtocol";
import toSiteRelativeUrl, { isSiteLocalUrl } from "../../../../hooks/utils/toSiteRelativeUrl";
import isEdgeBrowser from "../../../../hooks/utils/isEdgeBrowser";
import { hasFlipbookEngine } from "../../utils";
import useTracking from "../../../../hooks/useTracking";
import Watermark from "./Watermark";
import { encodeWatermarkParam } from "./watermarkSVG";
import { isUnsupportedFile, describeUnsupportedFile } from "../../../../hooks/utils/unsupportedFile";
import safeFileUrl, { isGoogleViewerUrl } from "../../../../hooks/utils/safeFileUrl";
import CoverPoster from "./CoverPoster";
import { isCrossOriginPdf, resolveRemotePdf } from "../../../../hooks/utils/remotePdf";

const Viewer = ({ attributes, RichText, setAttributes, __, isBackend = false, isSelected = false, id }) => {
  const { adobeEmbedder, file, protect, alert: enableAlert, additional, socialShare, align, print, onlyPDF, downloadButton, thumbMenu, hrScroll, isHideRightToolbar, initialPage, zoomLevel, sidebarOpen, defaultBrowser = false, popupOptions, actionsPosition, annotationMode, openLinksInNewTab, progressiveLoading = true, keyboardNav = false, rtlMode = "off", themeMode = "light", trackingEnabled = true, watermark } = attributes;
  const { enabled } = (popupOptions || {});
  const { position: socialPosition, enabled: socialEnabled } = (socialShare || {});

  const isRtl = rtlMode === "on" || (rtlMode === "auto" && !!(typeof pdfp !== "undefined" && pdfp?.is_rtl));

  const prefersDark = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const [systemDark, setSystemDark] = useState(prefersDark);
  useEffect(() => {
    if (themeMode !== "auto" || typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener ? mq.addEventListener("change", onChange) : mq.addListener(onChange);
    return () => { mq.removeEventListener ? mq.removeEventListener("change", onChange) : mq.removeListener(onChange); };
  }, [themeMode]);
  const effectiveTheme = themeMode === "auto" ? (systemDark ? "dark" : "light") : themeMode;

  const [source, setSource] = useState("");
  const [gviewError, setGviewError] = useState(false);
  const [preload, setPreload] = useState(false);
  const [fileError, setFileError] = useState(null);

  const { coverFirst = "default" } = attributes;
  const coverOn = !protect && !enabled && (coverFirst === true || coverFirst === "on" ||
    (isBackend && coverFirst === "default" && !!(typeof window !== "undefined" && window.pdfpCoverConfig?.coverFirstDefault)));
  const [coverOpened, setCoverOpened] = useState(false);
  const coverGated = coverOn && !coverOpened;
  const openCover = () => {
    setCoverOpened(true);
    setPreload(true);
  };

  const ref = useRef();
  const canDiagnose = isBackend || (typeof pdfp !== "undefined" && !!pdfp?.canEdit);

  useEffect(() => {
    if (coverGated) return undefined;
    /** Normalise the file URL to site-relative, then match the page's protocol. */
    const normalize = (url) => matchProtocol(toSiteRelativeUrl(url));
    let cancelled = false;

    const verifyProtectedContent = async () => {
      setFileError(null);
      if (isUnsupportedFile(file)) {
        setSource("");
        setFileError({ reason: "not_pdf" });
        return;
      }

      let isProtected = false;

      let url = file;
      if (isCrossOriginPdf(file)) {
        url = await resolveRemotePdf(file, attributes.remoteProxy || "");
        if (cancelled) return;
      }

      if (!isProtected) {
        setSource(normalize(safeFileUrl(url)));
      }
    };

    verifyProtectedContent();

    return () => {
      cancelled = true;
    };
  }, [file, attributes.remoteProxy, coverGated]);

  const [previewSrc, setPreviewSrc] = useState(null);

  const wmParam = encodeWatermarkParam(watermark);

  useEffect(() => {
    let iframeSrc = "";
    const showSidePanel = window.innerWidth >= 768 ? sidebarOpen : false;
    const getSafeEncodedUrl = (url) => encodeURIComponent(url ?? "");
    


    const encodedSource = getSafeEncodedUrl(source);
    const absoluteSource = (() => {
      try {
        return new URL(source, window.location.href).href;
      } catch (e) {
        return source;
      }
    })();
    const gviewSrc = `//docs.google.com/gview?embedded=true&url=${getSafeEncodedUrl(absoluteSource)}`;

    const viewerBase = toSiteRelativeUrl(pdfp?.dir ?? "");

    if (isSiteLocalUrl(source) || gviewError) {
      if (isEdgeBrowser() && defaultBrowser && !gviewError) {
        iframeSrc = gviewSrc;
      } else {
        let zoom = "&z=auto";
        let proParams = "";

        const freeParams = `&annotationMode=${annotationMode !== false ? "1" : "0"}&openLinksInNewTab=${openLinksInNewTab ? "1" : "0"}&progressive=${progressiveLoading !== false ? "1" : "0"}&keyboardnav=${keyboardNav ? "1" : "0"}&rtl=${isRtl ? "1" : "0"}&theme=${themeMode}&track=${!isBackend && trackingEnabled !== false ? "1" : "0"}${wmParam ? `&wm=${wmParam}` : ""}`;

        iframeSrc = `${viewerBase}assets/pdfjs-new/web/viewer.html?file=${encodedSource}${zoom}&nobaki=${!protect && downloadButton ? "vera" : "false"}&stdono=${print && !protect ? "vera" : "false"}&open=${showSidePanel}&onlypdf=${onlyPDF ? "vera" : "false"}${freeParams}${proParams}`;
      }
    } else if (isGoogleViewerUrl(source)) {
      iframeSrc = source;
    } else if (source) {
      iframeSrc = gviewSrc;
    }
    setPreviewSrc(iframeSrc);
  }, [onlyPDF, thumbMenu, initialPage, protect, hrScroll, source, zoomLevel, print, downloadButton, sidebarOpen, isHideRightToolbar, gviewError, annotationMode, openLinksInNewTab, progressiveLoading, keyboardNav, isRtl, themeMode, trackingEnabled, isBackend, wmParam]);

  const requestedViewer = adobeEmbedder === true ? "adobe" : (adobeEmbedder === false ? "default" : (adobeEmbedder || "default"));

  const currentViewer = ["flipbook", "slider"].includes(requestedViewer) && hasFlipbookEngine()
    ? requestedViewer
    : "default";

  const fbImages = Array.isArray(attributes.flipbookImages) ? attributes.flipbookImages.filter(Boolean) : [];
  const useImagesFlipbook = ["flipbook", "slider"].includes(currentViewer) && attributes.flipbookSourceType === "images" && fbImages.length > 0;
  const hasContent = !coverGated && (source || useImagesFlipbook);

  const track = useTracking({
    enabled: !isBackend && trackingEnabled !== false,
    targetRef: ref,
    ready: !!hasContent,
  });

  const isGview = typeof previewSrc === "string" && previewSrc.includes("google.com/gview");
  const isWatermarked = !!(watermark?.enabled && (watermark.apply || ["screen"]).includes("screen"));
  const wmMode = currentViewer === "slider"
    ? "dflip"
    : (currentViewer === "flipbook" || isGview) ? "container" : "iframe";

  const fullscreenPDF = () => {
    setPreload(true);

    if (["flipbook", "slider"].includes(currentViewer)) {
      ref.current?.classList.add("pdfp_fullscreen_opened");
      return;
    }

    const iframeWrapper = ref.current?.querySelector(".iframe_wrapper");
    if (typeof iframeWrapper?.requestFullscreen === "function") {
      Promise.resolve(iframeWrapper.requestFullscreen()).catch(() => {
        ref.current?.classList.add("pdfp_fullscreen_opened");
      });
    } else {
      ref.current?.classList.add("pdfp_fullscreen_opened");
    }
  };

  const closeFullscreen = () => {
    ref.current?.classList.remove("pdfp_fullscreen_opened");
  };

  return (
    <div ref={ref} dir={isRtl ? "rtl" : undefined} data-pdfp-theme={effectiveTheme} data-pdfp-wm={isWatermarked ? "1" : undefined} className={`pdfp_wrapper pdfp_viewer_${currentViewer} ${additional?.Class} ${id} align-${align} ${enabled ? "pdfp_popup_enabled" : ""} ${protect ? "pdfp_protected" : ""} ${isRtl ? "pdfp_rtl" : ""} ${isWatermarked ? "pdfp_watermarked" : ""}`.trim()}>
      <Style attributes={attributes} id={id} />
      <div className="pdfp_fullscreen_overlay"></div>
      <div className="pdfp_fullscreen_close" onClick={closeFullscreen}>
        &times;
      </div>
      {coverGated && <CoverPoster attributes={attributes} isBackend={isBackend} onOpen={openCover} __={__} />}
      {!coverGated && !hasContent && fileError && (
        <div className="pdfp_error_container" style={{ height: typeof attributes.height === "object" ? attributes.height?.desktop : attributes.height }}>
          <div className="pdfp_error_box">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <p>{describeUnsupportedFile(__, canDiagnose)}</p>
          </div>
        </div>
      )}
      {!coverGated && hasContent && (
        <>
          <PopupTrigger popupOptions={popupOptions} fullscreenPDF={fullscreenPDF} onPreload={() => setPreload(true)} />
          {socialEnabled && socialPosition === "top" && !enabled && <SocialShare attributes={attributes} />}
          {!enabled && <Header attributes={attributes} source={source} previewSrc={previewSrc} RichText={RichText} setAttributes={setAttributes} __={__} wrapper={ref.current} showTitle={true} showActions={actionsPosition === "top"} isImagesFlipbook={useImagesFlipbook} onTrack={track} />}

          {["flipbook", "slider"].includes(currentViewer) && <FlipbookViewer key={`${currentViewer}-${enabled ? 'popup' : 'normal'}-${isRtl ? 'rtl' : 'ltr'}-${effectiveTheme}-${useImagesFlipbook ? 'img' + fbImages.length : 'pdf'}`} attributes={attributes} source={source} viewerType={currentViewer} isRtl={isRtl} theme={effectiveTheme} />}

          {isWatermarked && wmMode !== "iframe" && <Watermark watermark={watermark} mode={wmMode} targetRef={ref} theme={effectiveTheme} />}

          {currentViewer === "default" && <PDFJSViewer source={previewSrc} attributes={attributes} setAttributes={setAttributes} __={__} wrapper={ref.current} isBackend={isBackend} isSelected={isSelected} onGViewError={() => setGviewError(true)} forceLoad={preload} deferUntilOpen={!!enabled} />}

          {!enabled && actionsPosition === "bottom" && <Header attributes={attributes} source={source} previewSrc={previewSrc} RichText={RichText} setAttributes={setAttributes} __={__} wrapper={ref.current} showTitle={false} showActions={true} isImagesFlipbook={useImagesFlipbook} onTrack={track} />}
          {socialEnabled && socialPosition === "bottom" && !enabled && <SocialShare attributes={attributes} />}
        </>
      )}
    </div>
  );
};

export default Viewer;
