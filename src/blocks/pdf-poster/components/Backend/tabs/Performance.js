import { PanelBody } from "@wordpress/components";
import { ToggleControl } from "../../../../../Components/HelpControls";
import { Notice } from "../../../../../../../bpl-tools/Components";
import { __ } from "@wordpress/i18n";
import { PDFIcon } from "../../../../../icons/PDF";
import { PanelNewBadge } from "../../../../../Components/NewBadge";

/** Performance & Reliability settings panel. */
const Performance = ({ attributes, setAttributes }) => {
    const { protect, progressiveLoading, defaultBrowser } = attributes;

    return (
        <PanelBody className="bPlPanelBody" title={<div className="pdfp-panel-icon">{PDFIcon} {__("Performance & Reliability", "pdf-poster")} <PanelNewBadge /></div>} initialOpen={false}>

            <ToggleControl className="mt10" label={__("Fast Loading (Progressive Rendering)", "pdf-poster")} id="progressiveLoading" checked={progressiveLoading !== false} onChange={() => setAttributes({ progressiveLoading: progressiveLoading === false })} help={__("Stream large PDFs so the first page appears sooner. Turn off only if your host mishandles range requests.", "pdf-poster")} />

            {!protect && (
                <ToggleControl className="mt10" label={__("Google Doc Viewer", "pdf-poster")} id="defaultBrowser" checked={defaultBrowser} onChange={() => setAttributes({ defaultBrowser: !defaultBrowser })} help={__("Enable Google Doc Viewer as a fallback (Recommended for Edge).", "pdf-poster")} />
            )}

            <Notice status='premium' isIcon={true}>
                {__('Automatically load the latest version of a re-uploaded PDF, so visitors never see a cached copy—available exclusively in Premium.', "pdf-poster")}
            </Notice>
        </PanelBody>
    )
}

export default Performance
