const parse = (url) => {
  try {
    return new URL(url, window.location.href);
  } catch (e) {
    return null;
  }
};

const ALLOWED_PROTOCOLS = ["http:", "https:", "blob:"];

const GOOGLE_VIEWER_HOSTS = ["docs.google.com", "drive.google.com"];

/** The URL unchanged when it resolves to http(s) or blob:, otherwise "". */
export default function safeFileUrl(url) {
  if (typeof url !== "string" || !url.trim()) return "";

  const target = parse(url.trim());
  return target && ALLOWED_PROTOCOLS.includes(target.protocol) ? url : "";
}

/** True only for an http(s) URL whose host is exactly docs.google.com or drive.google.com. */
export function isGoogleViewerUrl(url) {
  if (typeof url !== "string" || !url) return false;

  const target = parse(url);
  return !!target && ["http:", "https:"].includes(target.protocol) && GOOGLE_VIEWER_HOSTS.includes(target.hostname);
}

export const GOOGLE_VIEWER_SANDBOX = "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms";
