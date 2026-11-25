import { PanelBody } from "@wordpress/components";
import { ToggleControl, TextControl } from "../../../../../Components/HelpControls";
import { Notice } from "../../../../../../../bpl-tools/Components";
import { __ } from "@wordpress/i18n";
import { PDFIcon } from "../../../../../icons/PDF";

const Actions = ({ setAttributes, attributes }) => {
    const { protect, downloadButton, print, fullscreenButtonText, fullscreenButton, adobeEmbedder } = attributes;

    const normalizedViewer = adobeEmbedder === true ? "adobe" : (adobeEmbedder === false ? "default" : adobeEmbedder);

    const fbImages = Array.isArray(attributes.flipbookImages) ? attributes.flipbookImages.filter(Boolean) : [];
    const useImagesFlipbook = ["flipbook", "slider", "scroll"].includes(normalizedViewer)
        && attributes.flipbookSourceType === "images"
        && fbImages.length > 0;

    return (
        <PanelBody className="bPlPanelBody" title={<div className="pdfp-panel-icon">{PDFIcon} {__("Actions", "pdf-poster")}</div>} initialOpen={false}>
            {!protect && (
                <>
                    <ToggleControl className="mt10" label={__("Allow Printing", "pdf-poster")} id="print" checked={print} onChange={() => setAttributes({ print: !print })} help={__("Allow visitors to print the PDF document.", "pdf-poster")} />

                    {!useImagesFlipbook && (
                        <ToggleControl className="mt10" label={__("Download Button", "pdf-poster")} id="downloadButton" checked={downloadButton} onChange={() => setAttributes({ downloadButton: !downloadButton })} help={__("Display a download button at the top of the viewer.", "pdf-poster")} />
                    )}
                </>
            )}

            {!protect && (
                <>
                    <ToggleControl className="mt10" label={__("Fullscreen Button", "pdf-poster")} id="fullscreenButton" checked={fullscreenButton} onChange={() => setAttributes({ fullscreenButton: !fullscreenButton })} help={__("Display a fullscreen toggle button at the top of the viewer.", "pdf-poster")} />

                    {fullscreenButton && (
                        <TextControl className="mt10" label={__("Fullscreen Label", "pdf-poster")} help={__("Customize the text for the fullscreen button.", "pdf-poster")} value={fullscreenButtonText} onChange={(fullscreenButtonText) => setAttributes({ fullscreenButtonText })} />
                    )}
                </>
            )}

            <Notice status='premium' isIcon={true}>
                {__('Unlock a custom Download Button label, a Print button in the action bar, opening the fullscreen view in a new tab, and moving the action buttons to the bottom of the viewer—available exclusively in Premium.', "pdf-poster")}
            </Notice>
        </PanelBody>
    )
}

export default Actions
