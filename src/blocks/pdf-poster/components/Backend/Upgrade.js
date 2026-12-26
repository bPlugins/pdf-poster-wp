import { PanelBody, Flex, FlexItem } from "@wordpress/components";
import { __ } from "@wordpress/i18n";
import { PRICING_URL } from "../../utils";

const Upgrade = () => {
    return (
        <PanelBody>
            <Flex flex>
                <FlexItem className="pdfp-upgrade-panel">
                    <h2>{__("PDF Poster Pro", "pdf-poster")}</h2>
                    <p>{__("PDF Poster Pro adds more viewers, reading controls, cover design, content protection and analytics history.", "pdf-poster")}</p>
                    <a className="button button-primary" href={PRICING_URL} style={{ background: '#e47b00' }} target="_blank" rel="noopener noreferrer">{__("See what PDF Poster Pro adds", "pdf-poster")}</a>
                </FlexItem>
            </Flex>
        </PanelBody>
    );
};

export default Upgrade;