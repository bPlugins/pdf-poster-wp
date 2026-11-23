import toSiteRelativeUrl from "../../../../hooks/utils/toSiteRelativeUrl";

export const STRENGTH = { faint: 8, subtle: 15, medium: 25, strong: 40, solid: 70 };

export const SIZE = { small: 0.25, medium: 0.42, large: 0.62, fit: 0.95 };

export const DENSITY = { sparse: 1.9, normal: 1.4, dense: 1.08 };

export const ANGLE = { diagonal: -45, steep: -65, flat: 0, upright: -90 };

const AVG_ADVANCE = 0.62;

const IMAGE_RATIO = 0.32;

/** Work out the mark's un-rotated box, its rotated bounding box, and the tile that has to contain it. */
export const measureMark = (r, text, pageW, pageH) => {
  const frac = SIZE[r.size] || SIZE.medium;
  const diag = Math.sqrt(pageW * pageW + pageH * pageH);

  const nearFlat = Math.abs(r.deg) < 20 || Math.abs(Math.abs(r.deg) - 180) < 20;
  let targetW = r.size === "fit" ? (nearFlat ? pageW * 0.95 : diag * 0.95) : pageW * frac;

  const tracking = r.tracking != null ? r.tracking : 2;
  const chars = Math.max(1, String(text || "").length);

  let fontSize = 0;
  let markW = 0;
  let markH = 0;

  if (r.markType !== "image") {
    fontSize = Math.max(6, (targetW - (chars - 1) * tracking) / (chars * AVG_ADVANCE));
    markW = targetW;
    markH = fontSize * 1.2;
  }

  if (r.markType !== "text") {
    const imgW = r.markType === "both" ? targetW * 0.55 : targetW;
    const imgH = imgW * IMAGE_RATIO;
    if (r.markType === "both") {
      markW = Math.max(markW, imgW);
      markH = imgH + fontSize * 0.55 + markH;
    } else {
      markW = imgW;
      markH = imgH;
    }
  }

  const rad = (Math.abs(r.deg) * Math.PI) / 180;
  let bw = Math.abs(markW * Math.cos(rad)) + Math.abs(markH * Math.sin(rad));
  let bh = Math.abs(markW * Math.sin(rad)) + Math.abs(markH * Math.cos(rad));

  const gutter = Math.min(pageW, pageH) * 0.02;
  const shrink = Math.min(1, (pageW - gutter * 2) / bw, (pageH - gutter * 2) / bh);
  if (shrink < 1 && isFinite(shrink) && shrink > 0) {
    fontSize *= shrink;
    markW *= shrink;
    markH *= shrink;
    bw *= shrink;
    bh *= shrink;
  }

  const tiled = r.coverage !== "off";
  let tileW = pageW;
  let tileH = pageH;

  if (tiled) {
    const d = DENSITY[r.coverage] || DENSITY.normal;
    const cols = Math.max(1, Math.round(pageW / (bw * d)));
    const rows = Math.max(1, Math.round(pageH / (bh * d)));
    tileW = pageW / cols;
    tileH = pageH / rows;
  } else {
    const pad = Math.max(Math.min(pageW, pageH) * 0.03, markH * 0.25);
    tileW = Math.min(pageW, bw + pad * 2);
    tileH = Math.min(pageH, bh + pad * 2);
  }

  return { fontSize, markW, markH, boundW: bw, boundH: bh, tileW, tileH, tiled };
};

/** Check whether the mark should get a white contrast outline. */
export const watermarkNeedsContrast = (r) => !!r.outline || r.opacity > 0.35;

/** Blend rule for the watermark, shared by every viewer engine. */
export const watermarkBlend = (r) =>
  r.imageStyle === "white" || watermarkNeedsContrast(r) ? "normal" : "multiply";

export const THEMES = {
  confidential: {
    types: ["text"], markType: "text", coverage: "normal", angle: "diagonal",
    strength: "subtle", size: "medium", color: "#808080",
    weight: 700, tracking: 2, position: "center",
  },
  draft: {
    types: ["text"], markType: "text", coverage: "off", angle: "diagonal",
    strength: "strong", size: "large", color: "#AF4A3D",
    weight: 700, tracking: 3, position: "center", outline: true,
  },
  wash: {
    types: ["text"], markType: "text", coverage: "dense", angle: "diagonal",
    strength: "faint", size: "small", color: "#808080",
    weight: 700, tracking: 1, position: "center",
  },
  "brand-corner": {
    types: ["image"], markType: "image", coverage: "off", angle: "flat",
    strength: "solid", size: "small", imageStyle: "original", position: "bottom right",
  },
  "logo-wash": {
    types: ["image"], markType: "image", coverage: "normal", angle: "diagonal",
    strength: "faint", size: "medium", imageStyle: "grayscale", position: "center",
  },
  "logo-caption": {
    types: ["both"], markType: "both", coverage: "off", angle: "diagonal",
    strength: "subtle", size: "large", imageStyle: "original", color: "#808080",
    weight: 600, tracking: 2, position: "center",
  },
  custom: {
    types: ["text", "image", "both"], coverage: "normal", angle: "diagonal",
    strength: "subtle", size: "medium", color: "#808080", imageStyle: "grayscale",
    weight: 700, tracking: 2, position: "center",
  },
};

const IMAGE_FILTERS = {
  original: null,
  grayscale: '<filter id="f"><feColorMatrix type="saturate" values="0"/></filter>',
  white: '<filter id="f"><feFlood flood-color="#ffffff" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in"/></filter>',
  black: '<filter id="f"><feFlood flood-color="#16181F" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in"/></filter>',
};

const escapeXML = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/** Only let http(s), protocol-relative, site-relative or data:image URLs into the SVG's href. */
const safeImageUrl = (url) => {
  const u = toSiteRelativeUrl(String(url == null ? "" : url).trim());
  if (!u) return "";
  if (/^(https?:)?\/\//i.test(u)) return u;
  if (/^\//.test(u)) return u;
  if (/^data:image\//i.test(u)) return u;
  return "";
};

const MAX_INLINE_BYTES = 300 * 1024;
const imageCache = new Map();
const imagePending = new Map();
const SS_KEY = "pdfp_wm_logo_";

const ssGet = (url) => {
  try { return window.sessionStorage.getItem(SS_KEY + url) || null; } catch (e) { return null; }
};
const ssSet = (url, val) => {
  try { window.sessionStorage.setItem(SS_KEY + url, val); } catch (e) { }
};

/** The inlined data URI for this logo, or null if it isn't ready (or can't be used). */
export const getInlinedImage = (url) => {
  const clean = safeImageUrl(url);
  if (!clean) return null;
  if (clean.startsWith("data:")) return clean;
  if (imageCache.has(clean)) return imageCache.get(clean);
  const cached = ssGet(clean);
  if (cached) { imageCache.set(clean, cached); return cached; }
  return null;
};

/** Fetch + encode the logo, then run `onReady`. */
export const ensureInlinedImage = (url, onReady) => {
  const clean = safeImageUrl(url);
  if (!clean || clean.startsWith("data:")) return;
  if (imageCache.has(clean)) return;

  if (imagePending.has(clean)) {
    if (onReady) imagePending.get(clean).push(onReady);
    return;
  }
  imagePending.set(clean, onReady ? [onReady] : []);

  const finish = (value) => {
    imageCache.set(clean, value);
    if (value) ssSet(clean, value);
    const waiting = imagePending.get(clean) || [];
    imagePending.delete(clean);
    if (value) waiting.forEach((fn) => { try { fn(value); } catch (e) { } });
  };

  fetch(clean, { credentials: "same-origin" })
    .then((res) => {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.blob();
    })
    .then((blob) => {
      if (blob.size > MAX_INLINE_BYTES) {
        // eslint-disable-next-line no-console
        console.warn(
          "PDF Poster: watermark logo is " + Math.round(blob.size / 1024) + " KB. " +
          "Logos above " + Math.round(MAX_INLINE_BYTES / 1024) + " KB are not embedded; " +
          "use a smaller PNG or SVG."
        );
        throw new Error("too large");
      }
      return new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result));
        fr.onerror = () => reject(new Error("read failed"));
        fr.readAsDataURL(blob);
      });
    })
    .then((dataUri) => finish(dataUri))
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.warn("PDF Poster: could not embed the watermark logo (" + err.message + "). " +
        "Cross-origin logos need CORS headers; prefer a logo from this site's media library.");
      finish(false);
    });
};

/** Lift a colour's lightness so a grey mark stays visible on a dark page. */
export const lightenForDark = (hex) => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex || ""));
  if (!m) return hex;
  const lift = (v) => Math.round(parseInt(v, 16) + (255 - parseInt(v, 16)) * 0.62);
  return `#${[m[1], m[2], m[3]].map((v) => lift(v).toString(16).padStart(2, "0")).join("")}`;
};

export const THEME_OWNED = [
  "coverage", "angle", "strength", "size", "color", "imageStyle", "position", "outline",
];

/** Tokens in, values out. */
export const resolveWatermark = (cfg = {}, opts = {}) => {
  const theme = THEMES[cfg.theme] || THEMES.confidential;
  const r = { ...theme };

  if (cfg.markType !== undefined && cfg.markType !== "" && cfg.markType !== null) {
    r.markType = cfg.markType;
  }

  if (cfg.theme === "custom") {
    THEME_OWNED.forEach((k) => {
      if (cfg[k] !== undefined && cfg[k] !== "" && cfg[k] !== null) r[k] = cfg[k];
    });
  }

  if (!(theme.types || []).includes(r.markType)) {
    r.markType = theme.markType || "text";
  }

  r.opacity = (STRENGTH[r.strength] || STRENGTH.subtle) / 100;
  r.deg = ANGLE[r.angle] !== undefined ? ANGLE[r.angle] : ANGLE.diagonal;

  if (r.size === "fit") r.coverage = "off";

  if (r.markType !== "text" && !getInlinedImage(cfg.image)) r.markType = r.markType === "both" ? "text" : "none";

  if (opts.theme === "dark" && r.color) r.color = lightenForDark(r.color);

  r.contrast = watermarkNeedsContrast(r);
  r.blend = watermarkBlend(r);

  return r;
};

/** Substitute the tokens that depend on the page being drawn. */
export const resolveWatermarkText = (text, ctx = {}) => {
  let out = String(text == null ? "" : text);
  const map = {
    "{page}": ctx.page != null ? ctx.page : "",
    "{pages}": ctx.pages != null ? ctx.pages : "",
  };
  Object.keys(map).forEach((k) => {
    if (map[k] !== "") out = out.split(k).join(map[k]);
  });
  if (ctx.visitor) {
    const v = ctx.visitor;
    out = out.split("{user_name}").join(v.userName || "")
      .split("{user_email}").join(v.userEmail || "")
      .split("{user_ip}").join(v.userIp || "");
    out = out.replace(/\s{2,}/g, " ").replace(/^[\s·|,\-–—]+|[\s·|,\-–—]+$/g, "");
  }
  return out;
};

/** Should page N carry a mark? */
export const watermarkInScope = (pages, pageNumber, __total) => {
  if (!pages || pages === "all") return true;
  if (pages === "first") return pageNumber === 1;
  if (pages === "except-first") return pageNumber !== 1;
  return true;
};

/** Build the CSS background value for one page box. */
export const buildWatermarkSVG = (cfg, pageW, pageH, opts = {}) => {
  if (!cfg || !cfg.enabled || !pageW || !pageH) return null;

  const r = resolveWatermark(cfg, opts);
  if (r.markType === "none") return null;

  const text = resolveWatermarkText(cfg.text, opts);
  const hasText = r.markType !== "image" && String(text).trim() !== "";
  const imageUrl = r.markType !== "text" ? getInlinedImage(cfg.image) : null;
  const hasImage = !!imageUrl;

  if (!hasText && !hasImage) return null;

  const m = measureMark(r, hasText ? text : "", pageW, pageH);
  const { tileW: tw, tileH: th, tiled, fontSize } = m;

  let body = "";
  let defs = "";

  const imgH = hasImage ? (r.markType === "both" ? m.markW * 0.55 : m.markW) * IMAGE_RATIO : 0;

  if (hasImage) {
    const w = r.markType === "both" ? m.markW * 0.55 : m.markW;
    const cy = r.markType === "both" ? th / 2 - (m.markH / 2 - imgH / 2) : th / 2;
    const flt = IMAGE_FILTERS[r.imageStyle];
    if (flt) defs += flt;
    body +=
      `<image x="${(tw / 2 - w / 2).toFixed(2)}" y="${(cy - imgH / 2).toFixed(2)}"` +
      ` width="${w.toFixed(2)}" height="${imgH.toFixed(2)}"` +
      (flt ? ' filter="url(#f)"' : "") +
      ` preserveAspectRatio="xMidYMid meet" href="${escapeXML(imageUrl)}"/>`;
  }

  if (hasText) {
    const ty = r.markType === "both" ? th / 2 + (m.markH / 2 - fontSize * 0.6) : th / 2;
    const value = String(text);
    const stroke =
      r.contrast
        ? ` stroke="#ffffff" stroke-width="${Math.max(1, fontSize * 0.03).toFixed(2)}" paint-order="stroke"`
        : "";
    body +=
      `<text x="${(tw / 2).toFixed(2)}" y="${ty.toFixed(2)}" fill="${escapeXML(r.color || "#808080")}"` +
      ` font-family="Helvetica,Arial,sans-serif" font-size="${fontSize.toFixed(2)}"` +
      ` font-weight="${r.weight || 700}" letter-spacing="${r.tracking != null ? r.tracking : 2}"` +
      ` text-anchor="middle" dominant-baseline="middle"${stroke}>${escapeXML(value)}</text>`;
  }

  if (!body) return null;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"` +
    ` width="${tw.toFixed(2)}" height="${th.toFixed(2)}" overflow="visible">` +
    (defs ? `<defs>${defs}</defs>` : "") +
    `<g transform="rotate(${r.deg} ${(tw / 2).toFixed(2)} ${(th / 2).toFixed(2)})">${body}</g></svg>`;

  return {
    url: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
    tiled,
    tileW: tw,
    tileH: th,
    fontSize,
    opacity: r.opacity,
    blend: r.blend,
    position: r.position || "center",
    resolved: r,
  };
};

/** Paint (or repaint) one overlay node. */
export const applyWatermark = (pageEl, cfg, opts = {}) => {
  if (!pageEl) return null;

  let layer = pageEl.querySelector(":scope > .pdfp-wm");

  if (!pageEl.clientWidth || !pageEl.clientHeight) {
    if (layer) layer.remove();
    return null;
  }

  if (cfg && cfg.enabled && cfg.image && (cfg.markType || "text") !== "text" && !getInlinedImage(cfg.image)) {
    ensureInlinedImage(cfg.image, () => applyWatermark(pageEl, cfg, opts));
  }

  const out = buildWatermarkSVG(cfg, pageEl.clientWidth, pageEl.clientHeight, opts);

  if (!out) {
    if (layer) layer.remove();
    return null;
  }

  if (!layer) {
    layer = pageEl.ownerDocument.createElement("div");
    layer.className = "pdfp-wm";
    layer.setAttribute("aria-hidden", "true");
    pageEl.appendChild(layer);
  }

  layer.style.backgroundImage = out.url;
  layer.style.backgroundRepeat = out.tiled ? "repeat" : "no-repeat";
  layer.style.backgroundPosition = out.tiled ? "0 0" : out.position;
  layer.style.backgroundSize = out.tiled ? `${out.tileW}px ${out.tileH}px` : "auto";
  layer.style.opacity = String(out.opacity);
  layer.style.mixBlendMode = out.blend;

  return layer;
};

/** Encode the config for the PDF.js iframe URL. */
export const encodeWatermarkParam = (cfg) => {
  if (!cfg || !cfg.enabled) return "";
  try {
    const slim = {
      enabled: true,
      markType: cfg.markType,
      theme: cfg.theme,
      text: cfg.text,
      image: toSiteRelativeUrl(cfg.image),
      imageStyle: cfg.imageStyle,
      color: cfg.color,
      coverage: cfg.coverage,
      position: cfg.position,
      strength: cfg.strength,
      size: cfg.size,
      angle: cfg.angle,
      pages: cfg.pages,
      apply: cfg.apply,
      stamp: cfg.stamp,
      lock: cfg.lock,
      dynamic: cfg.dynamic,
    };
    const json = JSON.stringify(slim);
    const b64 = typeof btoa === "function" ? btoa(unescape(encodeURIComponent(json))) : "";
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  } catch (e) {
    return "";
  }
};

export const decodeWatermarkParam = (raw) => {
  if (!raw) return null;
  try {
    let b64 = String(raw).replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    return JSON.parse(decodeURIComponent(escape(atob(b64))));
  } catch (e) {
    return null;
  }
};

export default buildWatermarkSVG;
