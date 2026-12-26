import attributes from "./attributes";
import Edit from "./Edit";

import { __ } from "@wordpress/i18n";
import { registerBlockType, parse } from "@wordpress/blocks";
import { subscribe, select, dispatch } from "@wordpress/data";

/** The name this block had before 2.7.3. Old blocks still found in the editor are swapped for the new one. */
const OLD_NAME = "meta-box/document-embedder";
const NEW_NAME = "pdfp/selector";

registerBlockType(NEW_NAME, {
  title: __("PDF Poster Selector", "pdf-poster"),
  icon: "pdf",
  category: "design",
  keywords: [__("PDF Poster", "pdf-poster"), __("PDF Viewer", "pdf-poster")],
  supports: {
    html: false,
  },
  attributes,
  getEditWrapperProps: () => {},
  edit: Edit,
  save: () => {
    return null;
  },
  example: {
    attributes: true,
  },
});

/** Old blocks the update couldn't convert (imported content, say) open as "unsupported": swap them in place. */
const findOld = (blocks, found = []) => {
  blocks.forEach((block) => {
    if (block.name === "core/missing" && block.attributes?.originalName === OLD_NAME) found.push(block);
    if (block.innerBlocks?.length) findOld(block.innerBlocks, found);
  });
  return found;
};

let lastBlocks = null;
subscribe(() => {
  const editor = select("core/block-editor");
  const blocks = editor?.getBlocks?.();
  if (!blocks || blocks === lastBlocks) return;
  lastBlocks = blocks;

  const old = findOld(blocks);
  if (!old.length) return;

  const store = dispatch("core/block-editor");
  old.forEach((block) => {
    const markup = String(block.attributes.originalContent || "").split(`wp:${OLD_NAME}`).join(`wp:${NEW_NAME}`);
    const replacement = parse(markup);
    if (replacement.length) store.replaceBlock(block.clientId, replacement);
  });
}, "core/block-editor");
