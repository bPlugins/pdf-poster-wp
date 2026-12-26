const DOCUMENT_EXTENSIONS = [
  "doc", "docx", "docm", "dot", "dotx",
  "xls", "xlsx", "xlsm", "xlt", "xltx", "csv",
  "ppt", "pptx", "pptm", "pps", "ppsx", "pot", "potx",
  "odt", "ods", "odp", "rtf", "txt", "pages", "numbers", "key", "epub",
];

/** Is `url` a document PDF Poster cannot show? */
export function isUnsupportedFile(url) {
  if (typeof url !== "string" || !url) return false;

  let path;
  try {
    path = new URL(url, window.location.href).pathname;
  } catch (e) {
    return false;
  }

  const extension = (path.split("/").pop().match(/\.([a-z0-9]+)$/i) || [])[1];
  return !!extension && DOCUMENT_EXTENSIONS.includes(extension.toLowerCase());
}

/** The message for a file that is not a PDF. */
export function describeUnsupportedFile(__, canDiagnose, reason = "not_pdf") {
  if (reason === "unreachable") {
    return __("This document can't be loaded right now. Please try again later.", "pdf-poster");
  }

  const message = __("PDF Poster supports PDF files only.", "pdf-poster");

  if (!canDiagnose) {
    return message;
  }

  return `${message} ${__("Please add a PDF file.", "pdf-poster")}`;
}
