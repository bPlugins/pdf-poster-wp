const resolve = (url) => {
  try {
    return new URL(url, window.location.href);
  } catch (e) {
    return null;
  }
};

/** blob: and data: URLs are same-origin by construction and have nothing to strip. */
const isOpaque = (url) => /^(blob:|data:)/i.test(url);

/**
 * The host WordPress builds its URLs from, read back off the localised plugin URL.
 * Falls back to the current host so a missing `pdfp` global cannot break rendering.
 */
export function getWpHost() {
  const dir = typeof pdfp !== 'undefined' ? pdfp?.dir : null;
  const resolved = dir ? resolve(dir) : null;
  return resolved ? resolved.host : window.location.host;
}

/** Check whether `url` is served by this WordPress install. */
export function isSiteLocalUrl(url) {
  if (typeof url !== 'string' || !url) return false;
  if (isOpaque(url)) return true;

  const target = resolve(url);
  if (!target) return false;

  return target.host === getWpHost() || target.host === window.location.host;
}

/** Strip the scheme and host from a URL this site serves, leaving a root-relative path. */
export default function toSiteRelativeUrl(url) {
  if (typeof url !== 'string' || !url || isOpaque(url)) return url;

  const target = resolve(url);
  if (!target || !isSiteLocalUrl(url)) return url;

  return `${target.pathname}${target.search}${target.hash}`;
}
