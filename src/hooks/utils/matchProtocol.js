/** Serve a URL over the same scheme as the page. */
export default function matchProtocol(source) {
  if (typeof source !== 'string') return source;
  return source.replace(/^https?:/i, window.location.protocol);
}
