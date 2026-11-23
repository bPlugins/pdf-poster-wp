/** Settings > Performance > Lazy Loading, as localized into `pdfp.lazyLoad`. */
export default function isLazyLoadEnabled() {
  if (typeof pdfp === "undefined") return true;
  return ![false, "", "0", 0].includes(pdfp?.lazyLoad);
}
