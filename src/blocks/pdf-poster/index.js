import metadata from "./block.json";
import Edit from "./components/Backend/Edit";
import "./editor.scss";

import { registerBlockType } from "@wordpress/blocks";
registerBlockType(metadata, {
  edit: Edit,
  save: () => {
    return null;
  },
});

