/**
 * Checks for values that are written into a <style> element. Each returns the clean value, or "" for
 * anything else, so a value can never close its rule. Same rules as pdfp_css_size(), pdfp_css_color()
 * and pdfp_css_padding() in includes/helper/class-pdfp-functions.php: change both together.
 */

const UNIT = "(px|%|vh|vw|em|rem|vmin|vmax|svh|lvh|dvh|ch|ex|pt|pc|cm|mm|in)";
const SIZE = new RegExp(`^\\d+(\\.\\d+)?${UNIT}$`);
const NUMBER = /^\d+(\.\d+)?$/;
const MATH = /^(calc|min|max|clamp)\([0-9a-z.%+\-*/, ()]+\)$/;
const COLOR = /^(#[0-9a-f]{3,8}|[a-z]+|(rgb|hsl)a?\([0-9a-z.%, /+-]+\)|var\(--[\w-]+\))$/i;

const text = (value) => (typeof value === "string" || typeof value === "number" ? String(value).trim() : "");
const count = (value, char) => value.split(char).length;

export const cssSize = (value) => {
  const size = text(value).toLowerCase();
  if (SIZE.test(size) || size === "auto") return size;
  if (NUMBER.test(size)) return `${size}px`;
  if (MATH.test(size) && count(size, "(") === count(size, ")")) return size;
  return "";
};

export const cssColor = (value) => {
  const color = text(value);
  return COLOR.test(color) ? color : "";
};

/** Four numbers (pixels), or one saved string of one to four sizes. */
export const cssPadding = (value) => {
  if (value && typeof value === "object") {
    const sides = [value.top, value.right, value.bottom, value.left].map(text);
    return sides.every((side) => NUMBER.test(side)) ? sides.map((side) => `${side}px`).join(" ") : "";
  }
  const sizes = text(value).toLowerCase().split(/\s+/);
  return sizes.length <= 4 && sizes.every((size) => SIZE.test(size) || size === "0") ? sizes.join(" ") : "";
};

export const cssAlign = (value) => (["left", "center", "right", "flex-start", "flex-end"].includes(value) ? value : "");

/** An element id or class that is safe inside a selector. */
export const cssIdent = (value) => (typeof value === "string" && /^[A-Za-z][\w-]*$/.test(value) ? value : "");
