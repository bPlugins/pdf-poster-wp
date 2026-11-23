let pending = null;

const fetchVisitor = () => {
  if (pending) return pending;
  const url = typeof window !== "undefined" && window.pdfp && window.pdfp.visitorUrl;
  if (!url || typeof fetch !== "function") return (pending = Promise.resolve(null));
  pending = fetch(url, { credentials: "same-origin", cache: "no-store" })
    .then((res) => (res.ok ? res.json() : {}))
    .then((data) => ({
      userName: (data && data.userName) || "",
      userEmail: (data && data.userEmail) || "",
      userIp: (data && data.userIp) || "",
    }))
    .catch(() => ({}));
  return pending;
};

export default fetchVisitor;
