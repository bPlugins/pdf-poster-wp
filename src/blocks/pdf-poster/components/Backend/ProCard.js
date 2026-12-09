import { __ } from "@wordpress/i18n";

import Button from "../../../../../../bpl-tools/Components/Button/Button";
import "../../../../../../bpl-tools/ProControls/AdvertiseCard/style.scss";

/** The sidebar's "PDF Poster Pro" card: the shared AdvertiseCard's look, with this plugin's own wording. */
const ProCard = ({ planLink }) => (
  <div className="bPlAdvertiseCard getPro">
    <h4>{__("PDF Poster Pro", "pdf-poster")}</h4>
    <p>{__("PDF Poster Pro adds more viewers, reading controls, cover design, content protection and analytics history.", "pdf-poster")}</p>

    <Button variant="primary" href={planLink} target="_blank" rel="noopener noreferrer">
      {__("See what PDF Poster Pro adds", "pdf-poster")}
    </Button>
  </div>
);

export default ProCard;
