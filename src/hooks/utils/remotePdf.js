import toSiteRelativeUrl from "./toSiteRelativeUrl";

const resolve = (url) => {
  try {
    return new URL(url, window.location.href);
  } catch (e) {
    return null;
  }
};

/** An http(s) URL on a different host than the page. blob:/data: and local files are not. */
export function isCrossOriginPdf(url) {
  if (typeof url !== "string" || !url) return false;
  const parsed = resolve(url);
  if (!parsed || !/^https?:$/.test(parsed.protocol)) return false;
  return parsed.host !== window.location.host;
}

/** Will the other server let this page read the file? */
async function browserCanFetch(url) {
  try {
    await fetch(url, { method: "HEAD", mode: "cors", credentials: "omit", cache: "no-store" });
    return true;
  } catch (e) {
    return false;
  }
}

/** The editor never runs render.php, so it asks the site to sign the link. */
async function signInEditor(fileUrl) {
  const apiFetch = typeof window !== "undefined" ? window.wp?.apiFetch : null;
  if (typeof apiFetch !== "function") return "";
  try {
    const response = await apiFetch({ path: `/pdfp/v1/remote-sign?url=${encodeURIComponent(fileUrl)}` });
    if (response?.blocked) {
      const notices = window.wp?.data?.dispatch?.("core/notices");
      const message = `PDF Poster: ${response.host || "this website"} isn't on the list of sites PDF Poster may load PDFs from, so this PDF may not open. Ask an Administrator to add it in PDF Poster › Settings › Performance.`;
      if (notices?.createWarningNotice) {
        notices.createWarningNotice(message, { id: `pdfp-remote-blocked-${response.host || ""}`, isDismissible: true });
      } else {
        console.warn(message);
      }
    }
    return response?.url || "";
  } catch (e) {
    return "";
  }
}

const pending = new Map();

/**
 * Get the URL a viewer should load for `fileUrl`.
 * With `ownCopyOnly` the browser never contacts the other server: this site's copy, or "" when there is none.
 */
export function resolveRemotePdf(fileUrl, proxyUrl, ownCopyOnly = false) {
  if (!isCrossOriginPdf(fileUrl)) return Promise.resolve(fileUrl);

  const key = `${ownCopyOnly ? 1 : 0}|${fileUrl}`;
  if (!pending.has(key)) {
    const request = (async () => {
      if (!ownCopyOnly && (await browserCanFetch(fileUrl))) return fileUrl;

      const proxy = proxyUrl || (await signInEditor(fileUrl));
      if (!proxy) return ownCopyOnly ? "" : fileUrl;

      const response = await fetch(toSiteRelativeUrl(proxy), { method: "HEAD", credentials: "same-origin" });
      if (!response.ok) {
        const reason = response.headers.get("X-PDFP-Remote-Error") || "";
        console.warn(`PDF Poster: the PDF at ${fileUrl} could not be loaded through this site (HTTP ${response.status}${reason ? `, ${reason}` : ""}).`);
        return ownCopyOnly ? "" : fileUrl;
      }
      return response.url;
    })();

    request.catch(() => pending.delete(key));
    pending.set(key, request);
  }

  return pending.get(key);
}
