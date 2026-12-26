import { useEffect, useRef } from "react";

const ALLOWED = ["view", "download", "print", "fullscreen", "share"];

const VISIBLE_MS = 1000;

const VISIBLE_RATIO = 0.5;
const LARGE_VISIBLE_RATIO = 0.3;

const LARGE_ELEMENT = 0.6;

const THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20);

const isSeen = (entry) => {
  const own = entry.boundingClientRect?.height || 0;
  const viewport = (typeof window !== "undefined" && window.innerHeight) || 0;

  if (!own || !viewport) return entry.intersectionRatio >= VISIBLE_RATIO;

  const visibleRatio = (entry.intersectionRect?.height || 0) / own;
  const isLarge = own / viewport >= LARGE_ELEMENT;

  return visibleRatio >= (isLarge ? LARGE_VISIBLE_RATIO : VISIBLE_RATIO);
};

let queue = [];
let flushTimer = null;

const IDLE_FLUSH_MS = 5000;

const config = () => (typeof window !== "undefined" && window.pdfp) || {};

/** Would a request be pointless or unwanted? */
const canTrack = () => {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  if (navigator.webdriver) return false;
  const { trackUrl, track } = config();
  const off = track === false || track === "" || track === "0" || track === 0 || track === undefined;
  return !!trackUrl && !off;
};

const send = (events) => {
  const { trackUrl } = config();
  if (!trackUrl || !events.length) return;

  const body = JSON.stringify({ events });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon(trackUrl, blob)) return;
    }
  } catch (e) {
  }

  try {
    fetch(trackUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
      credentials: "same-origin",
    }).catch(() => {});
  } catch (e) {
  }
};

const flush = () => {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!queue.length) return;
  const batch = queue;
  queue = [];
  send(batch);
};

/** Add an event to the queue. */
const enqueue = (doc, type, immediate = false, origin = 0, sig = "") => {
  if (!canTrack() || !doc || ALLOWED.indexOf(type) === -1) return;

  const event = { doc, type };
  if (sig) event.sig = sig;
  if (origin > 0) event.origin = origin;
  queue.push(event);

  if (immediate) {
    flush();
    return;
  }

  if (!flushTimer) {
    flushTimer = setTimeout(flush, IDLE_FLUSH_MS);
  }
};

if (typeof window !== "undefined" && !window.__pdfpTrackBound) {
  window.__pdfpTrackBound = true;

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
  window.addEventListener("pagehide", flush);
}

/** Attach counting to one viewer. */
const useTracking = ({ enabled = true, targetRef, ready = true }) => {
  const docRef = useRef("");
  const originRef = useRef(0);
  const sigRef = useRef("");
  const viewSent = useRef(false);

  useEffect(() => {
    if (!enabled || !targetRef?.current) return;
    const holder = targetRef.current.closest("[data-pdfp-doc]");
    docRef.current = holder?.getAttribute("data-pdfp-doc") || "";
    originRef.current = parseInt(holder?.getAttribute("data-pdfp-origin") || "0", 10) || 0;
    sigRef.current = holder?.getAttribute("data-pdfp-sig") || "";
  }, [enabled, ready, targetRef]);

  useEffect(() => {
    if (!enabled || !ready || !canTrack()) return;

    const el = targetRef?.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      if (!viewSent.current && docRef.current) {
        viewSent.current = true;
        enqueue(docRef.current, "view", false, originRef.current, sigRef.current);
      }
      return;
    }

    let timer = null;

    const clear = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (viewSent.current) return;

          if (entry.isIntersecting && isSeen(entry)) {
            if (!timer) {
              timer = setTimeout(() => {
                timer = null;
                if (viewSent.current || !docRef.current) return;
                viewSent.current = true;
                enqueue(docRef.current, "view", false, originRef.current, sigRef.current);
                observer.disconnect();
              }, VISIBLE_MS);
            }
          } else {
            clear();
          }
        });
      },
      { threshold: THRESHOLDS }
    );

    observer.observe(el);

    return () => {
      clear();
      observer.disconnect();
    };
  }, [enabled, ready, targetRef]);

  useEffect(() => {
    if (!enabled || !canTrack()) return;

    const onMessage = (event) => {
      const data = event?.data;
      if (!data || data.type !== "PDFP_TRACK") return;
      if (ALLOWED.indexOf(data.event) === -1) return;

      const iframe = targetRef?.current?.querySelector("iframe");
      if (!iframe || event.source !== iframe.contentWindow) return;

      enqueue(docRef.current, data.event, data.event === "download", originRef.current, sigRef.current);
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [enabled, targetRef]);

  return (type) => {
    if (!enabled) return;
    enqueue(docRef.current, type, type === "download", originRef.current, sigRef.current);
  };
};

export default useTracking;
