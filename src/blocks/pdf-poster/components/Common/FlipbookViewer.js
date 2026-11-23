import { useRef, useEffect, useState } from "react";
import toSiteRelativeUrl from "../../../../hooks/utils/toSiteRelativeUrl";
import { LOAD_AHEAD } from "./PDFJSViewer";
import isLazyLoadEnabled from "../../../../hooks/utils/lazyLoad";

const FlipbookViewer = ({ attributes, source, viewerType = "flipbook", isRtl = false, theme = "light" }) => {
    const containerRef = useRef(null);
    const flipbookRef = useRef(null);

    const { initialPage, print, downloadButton, thumbMenu, height: attrHeight, onlyPDF, popupOptions, sidebarOpen, fullscreenButton, socialShare, actionsPosition, flipbookSound = true, progressiveLoading = true, keyboardNav = false } = attributes || {};

    const pdfUrl = toSiteRelativeUrl(source || attributes?.file?.url || attributes?.file);

    const flipbookImages = Array.isArray(attributes?.flipbookImages) ? attributes.flipbookImages.filter(Boolean).map(toSiteRelativeUrl) : [];
    const useImages = attributes?.flipbookSourceType === "images" && flipbookImages.length > 0;
    const dflipSource = useImages ? flipbookImages : pdfUrl;

    const isPopup = popupOptions?.enabled;
    const [isFullscreen, setIsFullscreen] = useState(false);

    /** Get the fullscreen element from the container's own document. */
    const ownerDoc = () => containerRef.current?.ownerDocument || document;

    /** Get the flipbook height for the current screen size. */
    const deviceFor = (win) => {
        if (!win || typeof win.matchMedia !== "function") return "desktop";
        if (win.matchMedia("(max-width: 640px)").matches) return "mobile";
        if (win.matchMedia("(max-width: 1024px)").matches) return "tablet";
        return "desktop";
    };
    const [device, setDevice] = useState(() => deviceFor(typeof window !== "undefined" ? window : null));
    useEffect(() => {
        const win = ownerDoc().defaultView;
        if (!win || typeof win.matchMedia !== "function") return;
        const update = () => setDevice(deviceFor(win));
        update();
        const queries = ["(max-width: 640px)", "(max-width: 1024px)"].map((q) => win.matchMedia(q));
        queries.forEach((mq) => mq.addEventListener?.("change", update));
        return () => queries.forEach((mq) => mq.removeEventListener?.("change", update));
    }, []);
    const heightFor = (h) => (h && typeof h === "object" ? h[device] || h.desktop : h);

    /** Toggle fullscreen on the wrapper so the close button stays visible. */
    const syncDflipCloseButton = () => {
        const container = containerRef.current;
        if (!container) return;

        const doc = ownerDoc();
        const fsEl = doc.fullscreenElement;
        const isOurs = fsEl && (fsEl === container || container.contains(fsEl));

        if (!isOurs) {
            container.querySelectorAll('.pdfp_dflip_close').forEach(el => el.remove());
            return;
        }

        if (fsEl.querySelector(':scope > .pdfp_dflip_close')) return;

        const closeBtn = doc.createElement('span');
        closeBtn.className = 'pdfp_dflip_close';
        closeBtn.setAttribute('role', 'button');
        closeBtn.setAttribute('tabindex', '0');
        closeBtn.setAttribute('aria-label', 'Close fullscreen');
        closeBtn.innerHTML = '&times;';
        closeBtn.addEventListener('click', () => {
            if (doc.fullscreenElement) doc.exitFullscreen();
        });
        fsEl.appendChild(closeBtn);
    };

    useEffect(() => {
        const handleFullscreenChange = () => {
            const currentFullscreen = !!ownerDoc().fullscreenElement;
            setIsFullscreen(currentFullscreen);
            syncDflipCloseButton();
            if (flipbookRef.current) {
                window.dispatchEvent(new Event('resize'));
            }
        };

        const initFlipbook = async () => {
            try {
                if (containerRef.current && window.jQuery && (pdfUrl || useImages)) {
                    if (containerRef.current.dataset.dflipInitialized === 'true') {
                        return;
                    }

                    const dflipViewerType = viewerType === "scroll" ? "reader" : (viewerType === "slider" ? "slider" : "flipbook");

                    const options = {
                        viewerType: dflipViewerType,
                        openPage: initialPage > 0 ? initialPage : 1,
                        showDownloadControl: useImages ? false : downloadButton,
                        showPrintControl: print,
                        autoOpenThumbnail: sidebarOpen,
                        backgroundColor: theme === "dark" ? "#2a2a2e" : "transparent",
                        controlsPosition: actionsPosition,
                        enableSound: flipbookSound !== false,
                        disableRange: progressiveLoading === false,
                        arrowKeysAction: keyboardNav ? "nav" : "none",
                        direction: isRtl ? 2 : 1,
                    };

                    const hiddenControls = [];
                    if (!thumbMenu) hiddenControls.push("thumbnail");
                    if (!fullscreenButton) hiddenControls.push("fullScreen");
                    if (socialShare && !socialShare.enabled) hiddenControls.push("share");

                    if (hiddenControls.length > 0) {
                        options.hideControls = hiddenControls.join(",");
                    }

                    if (onlyPDF) {
                        options.hideToolbar = true;
                        options.allControls = "";
                    }

                    const isNowFullscreen = !!ownerDoc().fullscreenElement;
                    if (isPopup || isNowFullscreen) {
                        options.height = '100%';
                    } else if (attrHeight) {
                        options.height = heightFor(attrHeight);
                    }

                    containerRef.current.dataset.dflipInitialized = 'true';
                    flipbookRef.current = window.jQuery(containerRef.current).flipBook(dflipSource, options);

                    try {
                        const inst = flipbookRef.current;
                        containerRef.current.__pdfpFlipbook = (inst && (inst[0] || inst)) || null;
                    } catch (e) {
                        console.warn('PDF Poster: could not publish flipbook geometry', e);
                    }
                }
            } catch (error) {
                console.error('Error loading dFlip:', error);
            }
        };

        const handleFlipbookFullscreen = (e) => {
            const wrapper = containerRef.current?.closest('.pdfp_wrapper');
            if (e.detail?.wrapper === wrapper && flipbookRef.current) {
                if (flipbookRef.current.switchFullscreen) {
                    flipbookRef.current.switchFullscreen();
                } else if (flipbookRef.current.toggleFullscreen) {
                    flipbookRef.current.toggleFullscreen();
                }
            }
        };

        const observerOptions = isLazyLoadEnabled() ? { rootMargin: LOAD_AHEAD } : { threshold: 0.1 };
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    initFlipbook();
                    window.dispatchEvent(new Event('resize'));
                }
            });
        }, observerOptions);

        if (containerRef.current) {
            observer.observe(containerRef.current);
        }

        const fsDoc = ownerDoc();
        fsDoc.addEventListener('fullscreenchange', handleFullscreenChange);
        window.addEventListener('PDFP_TOGGLE_FLIPBOOK_FULLSCREEN', handleFlipbookFullscreen);

        return () => {
            observer.disconnect();
            fsDoc.removeEventListener('fullscreenchange', handleFullscreenChange);
            window.removeEventListener('PDFP_TOGGLE_FLIPBOOK_FULLSCREEN', handleFlipbookFullscreen);
            if (flipbookRef.current && typeof flipbookRef.current.dispose === 'function') {
                try {
                    flipbookRef.current.dispose();
                } catch (err) {
                    console.warn('dFlip dispose error:', err);
                }
            }
            if (containerRef.current) {
                containerRef.current.dataset.dflipInitialized = 'false';
                try {
                    containerRef.current.innerHTML = '';
                } catch(e) {}
            }
        };
    }, [containerRef, attributes, pdfUrl, isPopup, viewerType, device]);

    const displayHeight = heightFor(attrHeight);
    const computedHeight = (isPopup || isFullscreen) ? '100%' : (displayHeight || 'auto');

    const exitFullScreen = () => {
        const doc = ownerDoc();
        if (doc.fullscreenElement) {
            doc.exitFullscreen();
        } else {
            const wrapper = containerRef.current?.closest('.pdfp_wrapper');
            if (wrapper) {
                wrapper.classList.remove('pdfp_fullscreen_opened');
            }
        }
    };

    return (
        <div 
          className={`dflipWrapper ${(isPopup || isFullscreen) ? 'pdfp_popup_wrapper' : ''}`} 
          style={{ height: computedHeight }}
        >
            <div className="iframe_wrapper">
                <div ref={containerRef} className="dflip-container" />
                <span className="close" onClick={exitFullScreen}>
                    &times;
                </span>
            </div>
        </div>
    );
};

export default FlipbookViewer;
