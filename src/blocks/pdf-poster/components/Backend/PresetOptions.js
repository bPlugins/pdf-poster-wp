import { PanelRow } from "@wordpress/components";
import { FormToggle } from "@wordpress/components";
import { PanelBody } from "@wordpress/components";
import { NumberControl, SelectControl, TextControl, UnitControl } from "../../../../Components/HelpControls";
import { __ } from "@wordpress/i18n";
import BColor from "../../../../Components/BColor";
import BSpacer from "../../../../Components/BSpacer";

const PresetOptions = (props) => {
  const { attributes, setAttributes } = props;

  const {
    titleFontSize,
    height,
    width,
    showName,
    print,
    onlyPDF,
    defaultBrowser,
    adobeEmbedder,
    downloadButton,
    downloadButtonText,
    fullscreenButton,
    fullscreenButtonText,
    newWindow,
    protect,
    thumbMenu,
    sidebarOpen,
    initialPage,
    zoomLevel,
    alert,
    lastVersion,
    hrScroll,
    adobeOptions,
    popupBtnStyle,
    popupBtnText,
    flipbookSourceType = "pdf",
  } = attributes;

  const normalizedViewer = adobeEmbedder === true ? "adobe" : (adobeEmbedder === false ? "default" : (adobeEmbedder || "default"));
  const isFlipbookEngine = ["flipbook", "slider"].includes(normalizedViewer);
  const isImagesFlipbook = isFlipbookEngine && flipbookSourceType === "images";

  return (
    <>
      <PanelBody className="bPlPanelBody" title={__("Settings", "pdf-poster")} initialOpen={false}>
        <PanelRow className="mt10">
          <label htmlFor="adobeEmbedder" className="label">
            {__("use adobe PDF embedder", "pdf-poster")}
          </label>
          <FormToggle id="adobeEmbedder" checked={normalizedViewer === "adobe"} onChange={() => setAttributes({ adobeEmbedder: normalizedViewer === "adobe" ? "default" : "adobe" })} />
        </PanelRow>

        {normalizedViewer === "adobe" && (
          <>
            <PanelRow className="mt10">
              <label htmlFor="embedMode" className="label">
                {__("Embed Mode", "pdf-poster")}
              </label>
              <SelectControl
                options={[
                  { label: "Sized Container", value: "SIZED_CONTAINER" },
                  { label: "Full Window", value: "FULL_WINDOW" },
                  { label: "In-Line", value: "IN_LINE" },
                  { label: "Lightbox", value: "LIGHT_BOX" },
                ]}
                value={adobeOptions?.embedMode}
                onChange={(embedMode) => setAttributes({ adobeOptions: { ...adobeOptions, embedMode } })}
              />
            </PanelRow>

            {adobeOptions?.embedMode === "LIGHT_BOX" && (
              <PanelRow className="mt10">
                <TextControl label={__("Button Text", "pdf-poster")} value={popupBtnText} onChange={(popupBtnText) => setAttributes({ popupBtnText })} />
              </PanelRow>
            )}

            {["SIZED_CONTAINER", "IN_LINE", "LIGHT_BOX", "FULL_WINDOW"].includes(adobeOptions?.embedMode) && (
              <PanelRow className="mt10">
                <label htmlFor="showPrintPDF" className="label">
                  {__("Show Print Button", "pdf-poster")}
                </label>
                <FormToggle id="showPrintPDF" checked={adobeOptions?.showPrintPDF} onChange={() => setAttributes({ adobeOptions: { ...adobeOptions, showPrintPDF: !adobeOptions?.showPrintPDF } })} />
              </PanelRow>
            )}
            {["SIZED_CONTAINER", "IN_LINE", "LIGHT_BOX", "FULL_WINDOW"].includes(adobeOptions?.embedMode) && (
              <PanelRow className="mt10">
                <label htmlFor="showDownloadPDF" className="label">
                  {__("Show Download Button", "pdf-poster")}
                </label>
                <FormToggle id="showDownloadPDF" checked={adobeOptions?.showDownloadPDF} onChange={() => setAttributes({ adobeOptions: { ...adobeOptions, showDownloadPDF: !adobeOptions?.showDownloadPDF } })} />
              </PanelRow>
            )}
            {["SIZED_CONTAINER"].includes(adobeOptions.embedMode) && (
              <PanelRow className="mt10">
                <label htmlFor="showFullScreen" className="label">
                  {__("Show Fullscreen Button", "pdf-poster")}
                </label>
                <FormToggle id="showFullScreen" checked={adobeOptions?.showFullScreen} onChange={() => setAttributes({ adobeOptions: { ...adobeOptions, showFullScreen: !adobeOptions?.showFullScreen } })} />
              </PanelRow>
            )}
            {["FULL_WINDOW"].includes(adobeOptions?.embedMode) && (
              <>
                <PanelRow className="mt10">
                  <label htmlFor="showAnnotationTools" className="label">
                    {__("Show Annotation Tools", "pdf-poster")}
                  </label>
                  <FormToggle id="showAnnotationTools" checked={adobeOptions?.showAnnotationTools} onChange={() => setAttributes({ adobeOptions: { ...adobeOptions, showAnnotationTools: !adobeOptions?.showAnnotationTools } })} />
                </PanelRow>
              </>
            )}
          </>
        )}

        {normalizedViewer !== "adobe" && (
          <>
            <PanelRow className="mt10">
              <label htmlFor="protect" className="label">
                {__("Protect my content", "pdf-poster")}
              </label>
              <FormToggle id="protect" checked={protect} onChange={() => setAttributes({ protect: !protect })} />
            </PanelRow>
            {protect && (
              <PanelRow className="mt10">
                <label htmlFor="alert" className="label">
                  {__("Enable Alert", "pdf-poster")}
                </label>
                <FormToggle id="alert" checked={alert} onChange={() => setAttributes({ alert: !alert })} />
              </PanelRow>
            )}
            {!protect && (
              <PanelRow className="mt10">
                <label htmlFor="print" className="label">
                  {__("Allow print", "pdf-poster")}
                </label>
                <FormToggle id="print" checked={print} onChange={() => setAttributes({ print: !print })} />
              </PanelRow>
            )}
            <PanelRow className="mt10">
              <label htmlFor="showName" className="label">
                {__("Show title on top", "pdf-poster")}
              </label>
              <FormToggle id="showName" checked={showName} onChange={() => setAttributes({ showName: !showName })} />
            </PanelRow>
            <PanelRow className="mt10">
              <label htmlFor="onlyPDF" className="label">
                {__("Raw PDF", "pdf-poster")}
              </label>
              <FormToggle id="onlyPDF" checked={onlyPDF} onChange={() => setAttributes({ onlyPDF: !onlyPDF })} />
            </PanelRow>

            {!protect && (
              <>
                <PanelRow className="mt10">
                  <label htmlFor="defaultBrowser" className="label">
                    {__("Use browser pdf viewer", "pdf-poster")}
                  </label>
                  <FormToggle id="defaultBrowser" checked={defaultBrowser} onChange={() => setAttributes({ defaultBrowser: !defaultBrowser })} />
                </PanelRow>
                {!isImagesFlipbook && (
                  <>
                    <PanelRow className="mt10">
                      <label htmlFor="downloadButton" className="label">
                        {__("Show download button", "pdf-poster")}
                      </label>
                      <FormToggle id="downloadButton" checked={downloadButton} onChange={() => setAttributes({ downloadButton: !downloadButton })} />
                    </PanelRow>
                    {downloadButton && <TextControl label="" value={downloadButtonText} onChange={(downloadButtonText) => setAttributes({ downloadButtonText })} />}
                  </>
                )}
              </>
            )}
            {!protect && (
              <>
                <PanelRow className="mt10">
                  <label htmlFor="fullscreenButton" className="label">
                    {__("Show fullscreen button", "pdf-poster")}
                  </label>
                  <FormToggle id="fullscreenButton" checked={fullscreenButton} onChange={() => setAttributes({ fullscreenButton: !fullscreenButton })} />
                </PanelRow>
                {fullscreenButton && (
                  <>
                    <TextControl label="" value={fullscreenButtonText} onChange={(fullscreenButtonText) => setAttributes({ fullscreenButtonText })} />
                    <PanelRow className="mt10">
                      <label htmlFor="newWindow" className="label">
                        {__("Open in new window", "pdf-poster")}
                      </label>
                      <FormToggle id="newWindow" checked={newWindow} onChange={() => setAttributes({ newWindow: !newWindow })} />
                    </PanelRow>
                  </>
                )}
              </>
            )}

            <PanelRow className="mt10">
              <label htmlFor="thumbMenu" className="label">
                {__("Enable thumbnails toggle menu", "pdf-poster")}
              </label>
              <FormToggle id="thumbMenu" checked={thumbMenu} onChange={() => setAttributes({ thumbMenu: !thumbMenu })} />
            </PanelRow>
            {thumbMenu && (
              <PanelRow className="mt10">
                <label htmlFor="sidebarOpen" className="label">
                  {__("Show Thumb by Default", "pdf-poster")}
                </label>
                <FormToggle id="sidebarOpen" checked={sidebarOpen} onChange={() => setAttributes({ sidebarOpen: !sidebarOpen })} />
              </PanelRow>
            )}
            <PanelRow className="mt10">
              <label htmlFor="lastVersion" className="label">
                {__("Load the last version of the PDF", "pdf-poster")}
              </label>
              <FormToggle id="lastVersion" checked={lastVersion} onChange={() => setAttributes({ lastVersion: !lastVersion })} />
            </PanelRow>
            <PanelRow className="mt10">
              <label htmlFor="hrScroll" className="label">
                {__("Horizontal Scrollbar", "pdf-poster")}
              </label>
              <FormToggle id="hrScroll" checked={hrScroll} onChange={() => setAttributes({ hrScroll: !hrScroll })} />
            </PanelRow>
            <PanelRow className="mt10">
              <label className="label">{__("Initail page", "pdf-poster")}</label>
              <NumberControl isShiftStepEnabled={true} onChange={(initialPage) => setAttributes({ initialPage })} shiftStep={1} value={initialPage} />
            </PanelRow>
            <PanelRow className="mt10">
              <label className="label">{__("Zoom Level (%)", "pdf-poster")}</label>
              <NumberControl help={__("leave empty to set auto", "pdf-poster")} isShiftStepEnabled={true} onChange={(zoomLevel) => setAttributes({ zoomLevel })} shiftStep={1} value={zoomLevel} />
            </PanelRow>
          </>
        )}
      </PanelBody>
      <PanelBody className="bPlPanelBody" title={__("Style", "pdf-poster")} initialOpen={false}>
        <PanelRow className="mt10">
          <label htmlFor="Height" className="label">
            {__("Height", "pdf-poster")}
          </label>
          <UnitControl
            onChange={(height) => setAttributes({ height })}
            value={height.desktop || height}
            units={[
              { value: "px", label: "px", default: 500 },
              { value: "%", label: "%", default: 100 },
              { value: "vh", label: "vh", default: 100 },
            ]}
            isResetValueOnUnitChange={true}
          />
        </PanelRow>
        <PanelRow className="mt10">
          <label htmlFor="width" className="label">
            {__("Width", "pdf-poster")}
          </label>
          <UnitControl
            onChange={(width) => setAttributes({ width })}
            value={width.desktop || width}
            units={[
              { value: "px", label: "px", default: 500 },
              { value: "%", label: "%", default: 100 },
              { value: "vw", label: "vw", default: 100 },
            ]}
            isResetValueOnUnitChange={true}
          />
        </PanelRow>
        <PanelRow className="mt10">
          <label htmlFor="titleFontSize" className="label">
            {__("Title Font Size", "pdf-poster")}
          </label>
          <UnitControl
            onChange={(titleFontSize) => setAttributes({ titleFontSize })}
            value={titleFontSize}
            units={[
              { value: "px", label: "px", default: 16 },
              { value: "em", label: "em", default: 1 },
              { value: "rem", label: "rem", default: 1 },
            ]}
            isResetValueOnUnitChange={true}
          />
        </PanelRow>
      </PanelBody>
      {adobeOptions?.embedMode === "LIGHT_BOX" && normalizedViewer === "adobe" && (
        <PanelBody className="bPlPanelBody" title={__("Adobe Lightbox Button Style", "pdf-poster")}>
          <PanelRow className="mt10">
            <label>{__("Background", "pdf-poster")}</label>
            <BColor value={popupBtnStyle?.background} onChange={(background) => setAttributes({ popupBtnStyle: { ...popupBtnStyle, background } })} />
          </PanelRow>
          <PanelRow className="mt10">
            <label>{__("Text Color", "pdf-poster")}</label>
            <BColor value={popupBtnStyle?.color} onChange={(color) => setAttributes({ popupBtnStyle: { ...popupBtnStyle, color } })} />
          </PanelRow>
          <BSpacer title={__("Padding", "pdf-poster")} value={popupBtnStyle?.padding || {}} onChange={(padding) => setAttributes({ popupBtnStyle: { ...popupBtnStyle, padding } })} />
        </PanelBody>
      )}
    </>
  );
};

export default PresetOptions;
