import { cssAlign, cssColor, cssIdent, cssPadding, cssSize } from "../../../../hooks/utils/safeCss";

/** "name: value;" for every property whose value passed its check; the others are left out. */
const declare = (props, suffix = "") =>
  Object.entries(props)
    .filter(([, value]) => value)
    .map(([name, value]) => `${name}: ${value}${suffix};`)
    .join(" ");

const buildCSS = ({ height, width, alignment, popupBtnStyle, popupOptions, btnStyles }, id) => {
  const popup = popupOptions || {};
  const button = btnStyles || popup.btnStyle || {};
  const size = (device) => ({
    height: cssSize(height?.[device] || height),
    width: cssSize(width?.[device] || width),
  });
  const buttonLook = (style) => ({
    padding: cssPadding(style?.padding),
    color: cssColor(style?.color),
    background: cssColor(style?.background),
  });

  // The size skips .pdfp_fullscreen_opened: with !important on mobile it would beat the CSS fullscreen.
  const viewer = `#${id} .pdfp_wrapper:not(.pdfp_fullscreen_opened) .iframe_wrapper`;

  const rules = [
    `.${id} .cta_wrapper a, .${id} .cta_wrapper button, .${id} .popup-btn { ${declare({ ...buttonLook(button), "font-size": cssSize(button.fontSize) })} border-radius: 3px; border: 0; cursor: pointer; min-height: 0px; line-height: 1.35em; text-transform: initial; }`,
    `#${id} { display: flex; ${declare({ "justify-content": cssAlign(alignment) })} }`,
    `#${id} .pdfp_wrapper { width: 100%; }`,
    `${viewer} { ${declare(size("desktop"))} }`,
    `#${id} .pdfp_wrapper iframe { height: 100%; width: 100%; }`,
    `.${id} .popup-trigger { display: flex; ${declare({ "justify-content": cssAlign(popup.triggerAlignment) })} }`,
    `.${id} .popup-trigger img, .${id} .popup-trigger-text { ${declare({ height: cssSize(popup.imageHeight), width: cssSize(popup.imageWidth) })} }`,
    `.${id}btn { ${declare(buttonLook(popupBtnStyle))} }`,
  ];

  if (height && typeof height === "object") {
    rules.push(
      `@media only screen and (max-width: 1024px) { ${viewer} { ${declare(size("tablet"))} } }`,
      `@media only screen and (max-width: 640px) { ${viewer} { ${declare(size("mobile"), " !important")} } }`
    );
  }

  return rules.join(" ");
};

export default function Style({ attributes, id = "pdfp" }) {
  // On the front end the attributes and the id come from the page's markup, which any author can type.
  const safeId = cssIdent(id);

  return safeId ? <style>{buildCSS(attributes, safeId)}</style> : null;
}
