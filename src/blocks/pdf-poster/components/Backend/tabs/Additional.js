import { PanelBody } from "@wordpress/components";
import { TextareaControl, TextControl } from "../../../../../Components/HelpControls";
import { __ } from "@wordpress/i18n";
import { PDFIcon } from "../../../../../icons/PDF";
import { PanelNewBadge } from "../../../../../Components/NewBadge";

/** Class + CSS for a single block. */
const Additional = ({ attributes, setAttributes }) => {
    const { additional } = attributes;

    return (
        <PanelBody className="bPlPanelBody" title={<div className="pdfp-panel-icon">{PDFIcon} {__("Additional", "pdf-poster")} <PanelNewBadge /></div>} initialOpen={false}>
            <TextControl
                label={__("Class", "pdf-poster")}
                help={__("Extra class name added to the viewer wrapper.", "pdf-poster")}
                value={additional?.Class}
                onChange={(Class) => setAttributes({ additional: { ...additional, Class } })}
            />
            <TextareaControl
                label={__("CSS", "pdf-poster")}
                help={
                    window.pdfp?.canCustomCss
                        ? __("Custom CSS for this block only. Loads on the front end as well as here in the editor.", "pdf-poster")
                        : __("Only Administrators and Editors can add or change custom CSS. Any CSS already set here keeps working.", "pdf-poster")
                }
                value={additional?.CSS}
                disabled={!window.pdfp?.canCustomCss}
                onChange={(CSS) => setAttributes({ additional: { ...additional, CSS } })}
            />
        </PanelBody>
    )
}

export default Additional;
