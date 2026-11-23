export default function isEdgeBrowser() {
  const userAgent = window.navigator.userAgent;

  return userAgent.includes("Edg");
}
