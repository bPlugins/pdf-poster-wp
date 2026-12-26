import { select } from "@wordpress/data";
import { PanelBody, PanelRow, Flex, ClipboardButton } from "@wordpress/components";
import { useState } from "react";

const CopyShortcode = () => {
    const [hasCopied, setHasCopied] = useState(false);
    // The Widgets screen has no core/editor store: there is no post, so no shortcode to copy.
    const editor = select("core/editor");
    const postType = editor?.getCurrentPostType?.();
    const postId = editor?.getCurrentPostId?.();
    return (
        postType === "pdfposter" && (
            <PanelBody className="bPlPanelBody">
                <PanelRow>
                    <Flex justify="center">
                        <ClipboardButton
                            variant="primary"
                            text={`[pdf id=${postId}]`}
                            onCopy={() => setHasCopied(true)}
                            onFinishCopy={() => setHasCopied(false)}
                        >
                            {hasCopied ? 'Copied!' : 'Copy Shortcode'}
                        </ClipboardButton>
                    </Flex>
                </PanelRow>
            </PanelBody>
        )
    );
};

export default CopyShortcode;
