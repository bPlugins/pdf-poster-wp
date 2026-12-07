export const STRENGTH = { faint: 8, subtle: 15, medium: 25, strong: 40, solid: 70 };

export const SIZE = { small: 0.25, medium: 0.42, large: 0.62, fit: 0.95 };

export const DENSITY = { sparse: 1.9, normal: 1.4, dense: 1.08 };

export const ANGLE = { diagonal: -45, steep: -65, flat: 0, upright: -90 };

const AVG_ADVANCE = 0.62;

/** Work out the mark's un-rotated box, its rotated bounding box, and the tile that has to contain it. */
export const measureMark = (r, text, pageW, pageH) => {
  const frac = SIZE[r.size] || SIZE.medium;
  const diag = Math.sqrt(pageW * pageW + pageH * pageH);

  const nearFlat = Math.abs(r.deg) < 20 || Math.abs(Math.abs(r.deg) - 180) < 20;
  let targetW = r.size === "fit" ? (nearFlat ? pageW * 0.95 : diag * 0.95) : pageW * frac;

  const tracking = r.tracking != null ? r.tracking : 2;
  const chars = Math.max(1, String(text || "").length);

  let fontSize = Math.max(6, (targetW - (chars - 1) * tracking) / (chars * AVG_ADVANCE));
  let markW = targetW;
  let markH = fontSize * 1.2;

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
export const watermarkBlend = (r) => (watermarkNeedsContrast(r) ? "normal" : "multiply");

export const THEMES = {
  confidential: {
    coverage: "normal", angle: "diagonal",
    strength: "subtle", size: "medium", color: "#808080",
    weight: 700, tracking: 2, position: "center",
  },
  draft: {
    coverage: "off", angle: "diagonal",
    strength: "strong", size: "large", color: "#AF4A3D",
    weight: 700, tracking: 3, position: "center", outline: true,
  },
  wash: {
    coverage: "dense", angle: "diagonal",
    strength: "faint", size: "small", color: "#808080",
    weight: 700, tracking: 1, position: "center",
  },
};

const escapeXML = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/** Lift a colour's lightness so a grey mark stays visible on a dark page. */
export const lightenForDark = (hex) => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex || ""));
  if (!m) return hex;
  const lift = (v) => Math.round(parseInt(v, 16) + (255 - parseInt(v, 16)) * 0.62);
  return `#${[m[1], m[2], m[3]].map((v) => lift(v).toString(16).padStart(2, "0")).join("")}`;
};

/** Tokens in, values out. */
export const resolveWatermark = (cfg = {}, opts = {}) => {
  const r = { ...(THEMES[cfg.theme] || THEMES.confidential) };

  r.opacity = (STRENGTH[r.strength] || STRENGTH.subtle) / 100;
  r.deg = ANGLE[r.angle] !== undefined ? ANGLE[r.angle] : ANGLE.diagonal;

  if (r.size === "fit") r.coverage = "off";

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

  const text = resolveWatermarkText(cfg.text, opts);
  if (String(text).trim() === "") return null;

  const m = measureMark(r, text, pageW, pageH);
  const { tileW: tw, tileH: th, tiled, fontSize } = m;

  const stroke =
    r.contrast
      ? ` stroke="#ffffff" stroke-width="${Math.max(1, fontSize * 0.03).toFixed(2)}" paint-order="stroke"`
      : "";
  const body =
    `<text x="${(tw / 2).toFixed(2)}" y="${(th / 2).toFixed(2)}" fill="${escapeXML(r.color || "#808080")}"` +
    ` font-family="Helvetica,Arial,sans-serif" font-size="${fontSize.toFixed(2)}"` +
    ` font-weight="${r.weight || 700}" letter-spacing="${r.tracking != null ? r.tracking : 2}"` +
    ` text-anchor="middle" dominant-baseline="middle"${stroke}>${escapeXML(String(text))}</text>`;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg"` +
    ` width="${tw.toFixed(2)}" height="${th.toFixed(2)}" overflow="visible">` +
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
      theme: cfg.theme,
      text: cfg.text,
      pages: cfg.pages,
      apply: cfg.apply,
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
