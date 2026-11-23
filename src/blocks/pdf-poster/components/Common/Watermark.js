import { useEffect, useState } from "react";
import { applyWatermark, watermarkInScope } from "./watermarkSVG";
import fetchVisitor from "../../../../hooks/utils/visitor";

/** Watermark overlay for the engines the plugin renders in-page. */
const Watermark = ({ watermark, mode = "container", targetRef, theme = "light", pageCount = 0 }) => {
  const enabled = !!(watermark && watermark.enabled && (watermark.apply || ["screen"]).includes("screen"));

  const needsVisitor = enabled && !!watermark.dynamic;
  const [visitor, setVisitor] = useState(undefined);
  useEffect(() => {
    if (!needsVisitor) return;
    let live = true;
    fetchVisitor().then((v) => live && setVisitor(v));
    return () => { live = false; };
  }, [needsVisitor]);

  useEffect(() => {
    const host = targetRef?.current;
    if (!host) return;

    if (!enabled) {
      host.querySelectorAll(".pdfp-wm").forEach((el) => el.remove());
      return;
    }

    if (needsVisitor && visitor === undefined) return;

    const opts = { theme, visitor: visitor || undefined };

    if (mode === "container") {
      /** Find the element that holds the pages for the watermark. */
      const pick = () =>
        host.querySelector(".df-viewer-container") || host.querySelector(".iframe_wrapper") || host;

      /** The book rect inside dFlip's 3D canvas. */
      const bookRect = () => {
        const c = host.querySelector(".dflip-container");
        const inst = c && c.__pdfpFlipbook;
        const v = inst && inst.viewer;
        if (!v) return null;

        const lw = Number(v.leftSheetWidth || 0);
        const rw = Number(v.rightSheetWidth || 0);
        const lh = Number(v.leftSheetHeight || 0);
        const rh = Number(v.rightSheetHeight || 0);

        const single = !!v.isSingle;
        const onLeft = single && typeof v.isLeftPage === "function" ? !!v.isLeftPage() : false;
        const sheet = single ? (onLeft ? lw : rw) : (lw || rw);
        const h = single ? (onLeft ? lh : rh) : (lh || rh);
        if (!(sheet > 8 && h > 8)) return null;

        const stage = pick();
        const sw = stage.clientWidth || 0;
        const sh = stage.clientHeight || 0;

        const seam = Number(v.seamPosition);
        const spread = !single && isFinite(seam) && Math.abs(seam - sw / 2) < 1 && lw > 8 && rw > 8;
        const w = spread ? lw + rw : sheet;

        if (!sw || !sh || w > sw + 2 || h > sh + 2) return null;

        const dims = inst.dimensions || {};
        const padTop = Number(dims.padding && dims.padding.top);
        const inner = Number(dims.stage && dims.stage.innerHeight);
        const controls = Number(dims.controlsHeight || 0);
        const centred = isFinite(padTop) && inner > 0
          ? padTop + (inner - h) / 2
          : (sh - controls - h) / 2;
        const top = isFinite(centred) && centred >= 0
          ? centred
          : Number(v.leftSheetTop != null ? v.leftSheetTop : v.rightSheetTop);
        if (!isFinite(top)) return null;

        const current = Number(inst.currentPageNumber) || 1;
        const leftPage = spread ? (current % 2 === 0 ? current : current - 1) : current;

        return {
          left: Math.max(0, (sw - w) / 2),
          top: Math.max(0, top),
          width: w,
          height: h,
          spread,
          leftPage,
          rightPage: spread ? leftPage + 1 : null,
          pageCount: Number(inst.pageCount) || 0,
        };
      };

      let box = pick();
      let frames = [];

      const paint = () => {
        const next = pick();
        if (next !== box) {
          box.querySelectorAll(":scope > .pdfp-wm, :scope > .pdfp-wm-frame").forEach((el) => el.remove());
          frames = [];
          box = next;
        }
        if (getComputedStyle(box).position === "static") box.style.position = "relative";

        const rect = bookRect();

        if (!rect) {
          while (frames.length) frames.pop().remove();
          applyWatermark(box, watermark, opts);
          return;
        }

        box.querySelectorAll(":scope > .pdfp-wm").forEach((el) => el.remove());

        const halves = rect.spread
          ? [
              { page: rect.leftPage, left: rect.left, width: rect.width / 2 },
              { page: rect.rightPage, left: rect.left + rect.width / 2, width: rect.width / 2 },
            ]
          : [{ page: rect.leftPage, left: rect.left, width: rect.width }];

        const wanted = halves.filter((half) =>
          watermarkInScope(watermark.pages, half.page, rect.pageCount)
        );

        while (frames.length > wanted.length) frames.pop().remove();
        wanted.forEach((half, i) => {
          let f = frames[i];
          if (!f || !f.isConnected) {
            f = box.ownerDocument.createElement("div");
            f.className = "pdfp-wm-frame";
            f.setAttribute("aria-hidden", "true");
            box.appendChild(f);
            frames[i] = f;
          }
          f.style.left = half.left + "px";
          f.style.top = rect.top + "px";
          f.style.width = half.width + "px";
          f.style.height = rect.height + "px";
          applyWatermark(f, watermark, opts);
        });
      };

      paint();
      const mo = new MutationObserver(paint);
      mo.observe(host, { childList: true, subtree: true });
      window.addEventListener("resize", paint);
      const tick = setInterval(paint, 700);

      return () => {
        mo.disconnect();
        clearInterval(tick);
        window.removeEventListener("resize", paint);
        host.querySelectorAll(".pdfp-wm, .pdfp-wm-frame").forEach((el) => el.remove());
      };
    }

    /** dFlip's own answer to "which page is this element?", when it has one. */
    const modelPageNumber = (pageEl) => {
      const container = host.querySelector(".dflip-container");
      const inst = container && container.__pdfpFlipbook;
      const pages = inst && inst.viewer && inst.viewer.pages;
      if (!pages || !pages.length) return 0;

      for (let i = 0; i < pages.length; i++) {
        const held = pages[i] && pages[i].element;
        const node = held && (held.nodeType ? held : held[0]);
        if (node !== pageEl) continue;
        const n = pages[i].pageNumber;
        if (typeof n !== "number" || !isFinite(n)) return 0;
        return n > 0 ? n : -1;
      }
      return 0;
    };

    /** Which page is this element? */
    const pageNumberOf = (pageEl) => {
      const fromModel = modelPageNumber(pageEl);
      if (fromModel) return fromModel;

      const attr =
        pageEl.getAttribute("number") ||
        pageEl.getAttribute("data-page-number") ||
        pageEl.dataset?.pageNumber;
      const fromAttr = parseInt(attr || "", 10);
      if (fromAttr) return fromAttr;

      const sheet = pageEl.closest?.(".df-sheet");
      if (sheet) {
        const sheets = Array.prototype.slice.call(host.querySelectorAll(".df-sheet"));
        const si = sheets.indexOf(sheet);
        if (si !== -1) return si * 2 + (pageEl.classList.contains("df-page-back") ? 2 : 1);
      }

      return Array.prototype.indexOf.call(host.querySelectorAll(".df-page"), pageEl) + 1;
    };

    const markPage = (pageEl) => {
      if (!pageEl) return;

      const num = pageNumberOf(pageEl);

      if (num < 0) {
        pageEl.querySelectorAll(":scope > .pdfp-wm").forEach((el) => el.remove());
        return;
      }

      if (!watermarkInScope(watermark.pages, num, pageCount)) {
        pageEl.querySelectorAll(":scope > .pdfp-wm").forEach((el) => el.remove());
        return;
      }

      if (getComputedStyle(pageEl).position === "static") pageEl.style.position = "relative";
      applyWatermark(pageEl, watermark, { ...opts, page: num, pages: pageCount });
    };

    const sweep = () => host.querySelectorAll(".df-page").forEach(markPage);

    sweep();

    const observer = new MutationObserver((records) => {
      records.forEach((rec) => {
        rec.addedNodes.forEach((node) => {
          if (node.nodeType !== 1) return;
          if (node.classList?.contains("df-page")) markPage(node);
          else node.querySelectorAll?.(".df-page").forEach(markPage);
        });

        if (watermark.lock) {
          rec.removedNodes.forEach((node) => {
            if (node.nodeType === 1 && node.classList?.contains("pdfp-wm")) sweep();
          });
        }
      });
    });

    observer.observe(host, { childList: true, subtree: true });

    const tick = setInterval(sweep, 900);
    const onResize = () => sweep();
    window.addEventListener("resize", onResize);
    host.addEventListener("scroll", onResize, true);

    let guard = null;
    if (watermark.lock) {
      guard = setInterval(() => {
        host.querySelectorAll(".df-page > .pdfp-wm").forEach((el) => {
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) el.remove();
        });
        sweep();
      }, 2000);
    }

    return () => {
      observer.disconnect();
      clearInterval(tick);
      if (guard) clearInterval(guard);
      window.removeEventListener("resize", onResize);
      host.removeEventListener("scroll", onResize, true);
      host.querySelectorAll(".pdfp-wm").forEach((el) => el.remove());
    };
  }, [enabled, mode, targetRef, theme, pageCount, needsVisitor, visitor, JSON.stringify(watermark || {})]);

  return null;
};

export default Watermark;
