import { useEffect } from "react";

export default function Header({ attributes, source, RichText, setAttributes, __, wrapper, previewSrc, showActions = true, showTitle = true, isImagesFlipbook = false, onTrack }) {
  const { downloadButton, protect, downloadButtonText, fullscreenButton, fullscreenButtonText, showName, titleFontSize, title, adobeEmbedder, newWindow, actionsPosition } = attributes;

  useEffect(() => { }, []);

  const normalizedViewer = adobeEmbedder === true ? "adobe" : (adobeEmbedder === false ? "default" : adobeEmbedder || "default"); 
  

  const manageDownload = (e) => {
    onTrack?.("fullscreen");

    if (e.currentTarget.target !== "_self") {
      return;
    }

    e.preventDefault();

    if (["flipbook", "slider"].includes(normalizedViewer)) {
      window.dispatchEvent(new CustomEvent("PDFP_TOGGLE_FLIPBOOK_FULLSCREEN", { detail: { wrapper } }));
      return;
    }

    const iframeWrapper = wrapper?.querySelector(".iframe_wrapper");

    if (typeof iframeWrapper?.requestFullscreen === "function") {
      Promise.resolve(iframeWrapper.requestFullscreen()).catch(() => {
        wrapper?.classList.add("pdfp_fullscreen_opened");
      });
    } else {
      wrapper?.classList.add("pdfp_fullscreen_opened");
    }
  };

  return (
    <>
      {normalizedViewer !== "adobe" && (
        <div className={`pdfp_header pdfp_header_${actionsPosition}`}>
          {showName && showTitle && <RichText tagName="p" value={title} allowedFormats={[]} style={{ fontSize: titleFontSize, margin: "20px" }} onChange={(title) => setAttributes({ title })} placeholder={__("Title", "pdf-poster")} />}
          {((downloadButton && !isImagesFlipbook) || fullscreenButton) && !protect && showActions && (
            <div className="cta_wrapper">

              {downloadButton && !protect && !isImagesFlipbook && (
                <a
                  className="pdfp_download pdfp_download_btn button"
                  download
                  target="blank"
                  href={source}
                  rel="noreferrer"
                  onClick={() => onTrack?.("download")}
                >
                  {(() => {
                    let label = "Download File"; 
                    label = downloadButtonText; 
                    return label;
                  })()}
                </a>
              )}

              {fullscreenButton && !protect && (
                <a 
                  className="button" 
                  href={isImagesFlipbook ? "#" : (normalizedViewer === "flipbook" ? source : previewSrc)}
                  rel="noreferrer" 
                  onClick={manageDownload} 
                  target={(() => {
                    let target = "_self";
                    target = newWindow ? "blank" : "_self";
                    return target;
                  })()}
                >
                  {(() => {
                    let label = "View Fullscreen";
                    label = fullscreenButtonText; 
                    return label;
                  })()}
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
