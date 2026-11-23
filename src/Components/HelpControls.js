import {
    ToggleControl as WPToggleControl,
    SelectControl as WPSelectControl,
    TextControl as WPTextControl,
    TextareaControl as WPTextareaControl,
    __experimentalNumberControl as WPNumberControl,
    __experimentalUnitControl as WPUnitControl,
    RangeControl as WPRangeControl,
    CheckboxControl as WPCheckboxControl,
} from "@wordpress/components";
import { createPortal, useEffect, useLayoutEffect, useRef, useState } from "@wordpress/element";

const GAP = 8;
const EDGE = 8;

const HelpTip = ({ anchor, text }) => {
    const ref = useRef(null);
    const [pos, setPos] = useState(null);

    useLayoutEffect(() => {
        if (!anchor || !ref.current) return;
        const a = anchor.getBoundingClientRect();
        const t = ref.current.getBoundingClientRect();
        const vw = document.documentElement.clientWidth;
        let left = a.left + a.width / 2 - t.width / 2;
        left = Math.max(EDGE, Math.min(left, vw - t.width - EDGE));
        let top = a.top - t.height - GAP;
        let below = false;
        if (top < EDGE) { top = a.bottom + GAP; below = true; }
        const arrow = Math.max(10, Math.min(a.left + a.width / 2 - left, t.width - 10));
        setPos({ top, left, below, arrow });
    }, [anchor, text]);

    return createPortal(
        <div
            ref={ref}
            role="tooltip"
            className={`pdfp-help-tip${pos?.below ? " is-below" : ""}`}
            style={pos
                ? { top: pos.top, left: pos.left, "--pdfp-tip-arrow": `${pos.arrow}px` }
                : { top: 0, left: 0, visibility: "hidden" }}
        >
            {text}
        </div>,
        document.body
    );
};

const HelpIcon = ({ text }) => {
    const iconRef = useRef(null);
    const [open, setOpen] = useState(false);
    const show = () => setOpen(true);
    const hide = () => setOpen(false);

    useEffect(() => {
        if (!open) return undefined;
        window.addEventListener("scroll", hide, true);
        return () => window.removeEventListener("scroll", hide, true);
    }, [open]);

    return (
        <span
            ref={iconRef}
            className="pdfp-help-icon"
            tabIndex={0}
            role="button"
            aria-label={typeof text === "string" ? text : undefined}
            onMouseEnter={show}
            onMouseLeave={hide}
            onFocus={show}
            onBlur={hide}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
            onKeyDown={(e) => { if (e.key === "Escape") hide(); }}
        >
            <span aria-hidden="true">?</span>
            {open && <HelpTip anchor={iconRef.current} text={text} />}
        </span>
    );
};

/** A label followed by the help icon. */
export const HelpLabel = ({ label, help }) => (
    <span className="pdfp-help-label">
        {label}
        {help ? <HelpIcon text={help} /> : null}
    </span>
);

/** Every field in the block's inspector carries `mt10` for one consistent rhythm. */
export const withMt10 = (className) => {
    const classes = String(className || "")
        .split(/\s+/)
        .filter((c) => c && c !== "undefined" && !/^mt\d+$/.test(c));
    return ["mt10", ...classes].join(" ");
};

export const withHelpIcon = (Component) => {
    const Wrapped = ({ label, help, className, ...rest }) => (
        <Component
            className={withMt10(className)}
            label={help ? <HelpLabel label={label} help={help} /> : label}
            {...rest}
        />
    );
    Wrapped.displayName = `WithHelpIcon(${Component.displayName || Component.name || "Control"})`;
    return Wrapped;
};

export const ToggleControl = withHelpIcon(WPToggleControl);
export const SelectControl = withHelpIcon(WPSelectControl);
export const TextControl = withHelpIcon(WPTextControl);
export const TextareaControl = withHelpIcon(WPTextareaControl);
export const NumberControl = withHelpIcon(WPNumberControl);
export const UnitControl = withHelpIcon(WPUnitControl);
export const RangeControl = withHelpIcon(WPRangeControl);
export const CheckboxControl = withHelpIcon(WPCheckboxControl);
