import { __, sprintf } from '@wordpress/i18n';

import { facebookIcon } from '../../../../bpl-tools/Admin/utils/icons';

const slug = 'pdf-poster';

const featureRequestUrl = 'https://bplugins.com/products/pdf-poster/roadmap-and-ideas/';

const pluginUrl = (typeof window !== 'undefined' && window.pdfpDashboard?.dir) || '';

const overviewImage = `${pluginUrl}assets/images/pdf-poster-overview.png`;

export const gutenbergTabIcon = (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth={2} strokeLinecap='round' strokeLinejoin='round'>
        <rect x='3' y='3' width='7' height='7' rx='1' />
        <rect x='14' y='3' width='7' height='7' rx='1' />
        <rect x='3' y='14' width='7' height='7' rx='1' />
        <rect x='14' y='14' width='7' height='7' rx='1' />
    </svg>
);

export const shortcodeTabIcon = (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth={2} strokeLinecap='round' strokeLinejoin='round'>
        <polyline points='16 18 22 12 16 6' />
        <polyline points='8 6 2 12 8 18' />
    </svg>
);

export const quickEmbedTabIcon = (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth={2} strokeLinecap='round' strokeLinejoin='round'>
        <path d='M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71' />
        <path d='M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71' />
    </svg>
);

export const dashboardInfo = (info) => {
    const { version, adminUrl = '' } = info;

    return {
        name: 'PDF Poster',
        displayName: 'PDF Poster - Display PDF Files with Custom Viewer',
        description: `PDF Poster lets you embed PDF files in WordPress using a responsive viewer and block support, including full-screen, download, and print options.`,
        slug,
        version,
        adminUrl,
        displayOurPlugins: true,
        media: {
            logo: `https://ps.w.org/${slug}/assets/icon-128x128.png`,
            banner: `https://ps.w.org/${slug}/assets/banner-772x250.png`,
            thumbnail: overviewImage,
        },
        pages: {
            org: `https://wordpress.org/plugins/${slug}/`,
            landing: 'https://pdfposter.com/demos/#ppd-gallery',
            docs: `https://bplugins.com/docs/${slug}/`,
            pricing: `https://bplugins.com/products/${slug}/pricing`,
        },
        freemius: {
            product_id: 14261,
            plan_id: 23852,
            public_key: 'pk_6e833032174d131283193892a44a2'
        },
        startButton: {
            label: 'Start Now',
            url: `${adminUrl}/post-new.php?post_type=pdfposter`
        }
    }
}

// Sale page (the "Black Friday" submenu). Dates, discount and coupon come from PHP (PDFPro\Admin\Deal).
export const dealPageInfo = (info) => {
    const { version, endTime = 0, discount = 0, upTo = 0, coupon = '', dashboardUrl = '' } = info;
    const { media, freemius } = dashboardInfo({ version });
    const utm = 'utm_source=admin&utm_medium=deal-page&utm_campaign=bfcm2026';

    const endDate = new Date(endTime).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

    return {
        name: 'PDF Poster',
        version,
        media,
        freemius,
        deal: {
            endTime,
            discount,
            upTo,
            coupon,
            label: __('Black Friday · Cyber Monday', 'pdf-poster'),
            licenses: [1, 3, null],
            featured: 'unlimited',
            hero: {
                description: __('You are on the free version. Upgrade at our lowest price of the year and unlock logo watermarking, content protection, your full analytics history, two more viewers and all 212 templates.', 'pdf-poster')
            },
            // Ordered by what people buy Pro for. Taken from readme.txt "PDF Poster Pro Features", which is newer than the pricing page.
            spotlight: {
                licenses: 1,
                cycle: 'lifetime',
                items: [
                    { title: __('Logo Watermark & Anti-Leak', 'pdf-poster'), description: __('Stamp your logo on every page and trace who leaked a screenshot', 'pdf-poster') },
                    { title: __('PDF Content Protection', 'pdf-poster'), description: __('Block right-click, copying and text selection on your documents', 'pdf-poster') },
                    { title: __('Full PDF Analytics', 'pdf-poster'), description: __('All-time views and downloads, 7, 30 and 90 day charts, and CSV export', 'pdf-poster') },
                    { title: __('Adobe & Continuous Scroll Viewers', 'pdf-poster'), description: __('Two more viewers, including Adobe\'s own PDF Embed API', 'pdf-poster') },
                    { title: __('All 212 Templates', 'pdf-poster'), description: __('Import the 99 Pro designs, ready to drop into any page', 'pdf-poster') },
                    { title: __('Advanced Reading Controls', 'pdf-poster'), description: __('Reader Mode, a thumbnail sidebar, and a set start page and zoom', 'pdf-poster') }
                ]
            },
            secondaryBtn: { label: __('View Demos', 'pdf-poster'), link: 'https://pdfposter.com/demos/' },
            pricingUrl: `https://bplugins.com/products/pdf-poster/pricing/?${utm}`,
            supportUrl: 'https://bplugins.com/support/',
            dashboardUrl,
            terms: sprintf(
                /* translators: %s: Last day of the sale. */
                __('Sale ends %s. Prices are in USD.', 'pdf-poster'),
                endDate
            )
        }
    };
};

export const welcomeInfo = (adminUrl) => ({
    keywords: ['PDF Embedder', 'FlipBook', 'Gutenberg Block', 'Shortcode', 'Adobe Viewer'],
    keywordsLabel: 'Features',
    gettingStarted: {
        tabs: [
            {
                key: 'gutenberg',
                label: 'Gutenberg',
                icon: gutenbergTabIcon,
                steps: [
                    {
                        num: 1,
                        title: 'Insert the Block',
                        body: 'Click <strong>+</strong> in the Gutenberg editor and search for <strong>PDF Poster</strong>.',
                        link: { url: `${adminUrl}/post-new.php`, label: 'Open Editor' }
                    },
                    {
                        num: 2,
                        title: 'Select PDF',
                        body: 'Choose an existing PDF from your Media Library or upload a new one inside the block.'
                    },
                    {
                        num: 3,
                        title: 'Publish & Preview',
                        body: 'Customize height, width, and options in the block sidebar, then hit <strong>Publish</strong>.'
                    }
                ]
            },
            {
                key: 'shortcode',
                label: 'Shortcode',
                icon: shortcodeTabIcon,
                steps: [
                    {
                        num: 1,
                        title: 'Create Poster',
                        body: 'Go to <strong>PDF Poster › Add New</strong> to create a new PDF Poster post.',
                        link: { url: `${adminUrl}/post-new.php?post_type=pdfposter`, label: 'Add New' }
                    },
                    {
                        num: 2,
                        title: 'Upload & Save',
                        body: 'Upload your PDF, name it, configure layout/viewer settings, and click <strong>Publish</strong>.'
                    },
                    {
                        num: 3,
                        title: 'Copy Shortcode',
                        body: 'Copy the shortcode like <code>[pdf id="POST_ID"]</code> from the list or the metabox.'
                    },
                    {
                        num: 4,
                        title: 'Paste Anywhere',
                        body: 'Paste the copied shortcode into any page, post, widget, or template.'
                    }
                ]
            },
            {
                key: 'quick',
                label: 'Quick Embedder',
                icon: quickEmbedTabIcon,
                steps: [
                    {
                        num: 1,
                        title: 'Set Default Options',
                        body: 'Go to <strong>PDF Poster › Settings</strong> to set your global default width and height.',
                        link: { url: `${adminUrl}/edit.php?post_type=pdfposter&page=fpdf-settings`, label: 'Go to Settings' }
                    },
                    {
                        num: 2,
                        title: 'Use Embed Shortcode',
                        body: 'Embed any PDF directly using: <code>[pdf_embed url="YOUR_PDF_URL"]</code>.'
                    },
                    {
                        num: 3,
                        title: 'Customize Attributes',
                        body: 'Override defaults by adding attributes like <code>width</code>, <code>height</code>, <code>print</code>, or <code>download_btn</code>.'
                    }
                ]
            }
        ]
    },
    helpItems: [
        {
            title: 'Need any Assistance?',
            description: 'Our Expert Support Team is always ready to help you out promptly.',
            link: 'https://bplugins.com/support',
            linkText: 'Contact Support'
        },
        {
            titleIcon: facebookIcon,
            title: 'Join Our Community',
            description: 'Get tutorials, plugin updates, feature announcements, and support from other WordPress users.',
            link: 'https://facebook.com/groups/1828495198556137',
            linkText: 'Join Now →'
        },
        {
            title: 'Request a Feature',
            description: 'Have an idea that would make this plugin even better? Let us know — we love hearing from you.',
            link: featureRequestUrl,
            linkText: 'Submit Request →'
        },
        {
            title: 'Loving This Plugin? ⭐',
            description: "We're a small team pouring our heart into this plugin — your honest review keeps us going and helps others discover it. It only takes 30 seconds.",
            link: `https://wordpress.org/support/plugin/${slug}/reviews/#new-post`,
            linkText: 'Leave a Review'
        }
    ],
    changelogs: [
        {
            version: '2.7.2 - 5 Dec 2026',
            type: 'fixed',
            list: [
                '<strong>Fix:</strong> The popup (lightbox) viewer opens again.'
            ]
        },
        {
            version: '2.7.1 - 2 Dec 2026',
            type: 'new',
            list: [
                '<strong>New:</strong> Black Friday Special Submenu: 45% off every PDF Poster Pro plan until 7 December.'
            ]
        },
        {
            version: '2.7.0 - 30 Nov 2026',
            type: 'new',
            list: [
                '<strong>New:</strong> Fresh admin design for the PDF list, editor and Settings.',
                '<strong>New:</strong> PDF Templates: start from 212 ready-made designs.',
                '<strong>New:</strong> PDFs from other websites now open without the “CROSS ORIGIN” error.',
                '<strong>New:</strong> Print button in the action bar (Pro).',
                '<strong>New:</strong> Quick Embedder now has its own submenu.',
                '<strong>Fix:</strong> Valid PDFs no longer show a false “0 bytes” error on some servers.'
            ]
        },
        {
            version: '2.6.6 - 18 Nov 2026',
            type: 'fixed',
            list: [
                '<strong>Security:</strong> Strengthened REST API access control and request validation.'
            ]
        },
        {
            version: '2.6.5 - 16 Nov 2026',
            type: 'fixed',
            list: [
                '<strong>Fix:</strong> Remove extra space for the Default Viewer.',
                '<strong>Update:</strong> Remove #2a2a2a fixed background for the Default Viewer.'
            ]
        },
        {
            version: '2.6.4 - 15 Nov 2026',
            type: 'new',
            list: [
                '<strong>New:</strong> Auto Thumbnail — every PDF gets a cover image from its first page, automatically. Existing PDFs too, in one click. No server setup needed.',
                '<strong>New:</strong> Dedicated Elementor widget — embed a saved PDF Poster document, a PDF file or URL, or a shortcode, without leaving Elementor.',
                '<strong>New:</strong> Cover first — show the PDF\'s cover and load the viewer only on click, for faster pages. Cover design in Pro.',
                '<strong>New:</strong> Live Preview — see your PDF on Desktop, Tablet and Mobile in the classic editor before you publish.'
            ]
        },
        {
            version: '2.6.3 - 1 Nov 2026',
            type: 'fixed',
            list: [
                '<strong>Fix:</strong> Watermark placeholders {user_name}, {user_email} and {user_ip} now show each reader\'s details, and stay correct behind page caching.',
                '<strong>Fix:</strong> The PDF Poster Selector block preview no longer sticks on “Loading…”.',
                '<strong>Fix:</strong> The PDF Poster element can now be added in WPBakery\'s frontend editor.',
                '<strong>Fix:</strong> The Download Button switch now appears on PDF Poster documents.',
                '<strong>Fix:</strong> FlipBook and Slider now use the Tablet and Mobile heights, and their popups have a solid background.',
                '<strong>Update:</strong> The default mobile height is now 500px, so a full page fits on phones.',
                '<strong>Fix:</strong> Social share buttons now share the full page address, and each has an accessible name for screen readers.'
            ]
        },
        {
            version: '2.6.2 - 29 Oct 2026',
            type: 'fixed',
            list: [
                '<strong>Security:</strong> Fixed a stored cross-site scripting (XSS) issue in the PDF Poster block. A user with Contributor access could set the document URL to a javascript: link that ran when the poster was viewed. Document URLs must now be http(s), Google Docs/Drive embeds are matched by exact host, and they load in a sandboxed frame. Thanks to mroccon and Patchstack for the responsible disclosure.',
                '<strong>Fix:</strong> When several posters share a page, a broken file no longer shows its error on the others, and each viewer now loads only when it comes into view or its popup is opened.',
                '<strong>New:</strong> Adding a Word, Excel, PowerPoint or other non-PDF document now shows a clear “PDF Poster supports PDF files only” message instead of a broken viewer.',
                '<strong>Update:</strong> A loading spinner now shows while a document opens — on the page and inside popups — instead of an empty frame or a blank toolbar.',
                '<strong>New:</strong> Settings > Performance > Lazy Loading — on by default; switch it off to load every viewer on the page as soon as it opens.'
            ]
        },
        {
            version: '2.6.1 - 19 Sep 2026',
            type: 'fixed',
            list: [
                '<strong>Fix:</strong> Posters could fail to load after a site was moved, imported or cloned — showing a 404, an image instead of the document, or “Unexpected server response.” — most often when the PDF filename was not written in English; the saved address is now repaired against the media library.'
            ]
        },
        {
            version: '2.6.0 - 10 Sep 2026',
            type: 'new',
            list: [
                '<strong>New:</strong> Document Insights — see how many times every PDF was viewed and downloaded today, free, without adding a third-party analytics service. The figures stay in your own site.',
                '<strong>New:</strong> Analytics screen — a new Analytics item under PDF Poster showing today\'s figures, and with Pro a 7, 30 or 90 day view: views and downloads over time, change against the previous period, download rate, busiest day, your best-performing documents ranked, and CSV export.',
                '<strong>New:</strong> Per-document reports — open any single document\'s own trend and totals from the editor, as a link you can bookmark or share with your team.',
                '<strong>New:</strong> Analytics panel on every document — today\'s views and downloads in the block editor sidebar and beside the Save button in the classic editor, with all-time totals and a 14-day trend in Pro.',
                '<strong>New:</strong> Views and Downloads columns on the PDF Posters list — today\'s figures for everyone, all-time and sortable in Pro.',
                '<strong>New:</strong> Settings > Analytics — turn counting on or off site-wide, keep your own visits out of the numbers, and optionally respect the browser\'s Do Not Track setting.',
                '<strong>New:</strong> Counting keeps working behind a page cache, so sites on WP Rocket, LiteSpeed or Cloudflare get real figures instead of one view per cached copy.',
                '<strong>New:</strong> Every embed is counted, not only saved PDF Posters. A block placed directly on a page and `[pdf_embed url="..."]` each get their own figures, and the report links through to the page they sit on.',
                '<strong>New:</strong> A view is recorded once the viewer has genuinely been on screen — not on every page load — and once per visitor per 30 minutes. Downloads and prints are counted however the reader triggers them.',
                '<strong>New:</strong> Private by default. No IP address is stored, no cookie is set, and this release keeps daily totals only — in your own database, never sent anywhere.',
                '<strong>New:</strong> Nothing to import if you upgrade later — every day is recorded from the start, so Pro reads back the history your site has already built.',
                '<strong>New:</strong> Popup (lightbox) viewer, a text watermark with three ready-made themes, per-block Class and CSS, a site-wide Custom CSS box and the Preset defaults screen are all free in this release.',
                '<strong>New:</strong> WPBakery Page Builder — *PDF Poster* and *PDF Embed (by URL)* are now native builder elements, and both draw live in the frontend editor instead of sitting on “Loading Viewer…”. Any builder that previews over AJAX now loads the viewer first time, with no refresh.',
                '<strong>Update:</strong> The shortcode columns on the PDF Posters list now show the shortcode itself in a click-to-copy chip, instead of a button whose label hid the value it copied.',
                '<strong>Update:</strong> Links out of a report open in a new tab, so your date range and filters stay where you left them.',
                '<strong>Fix:</strong> Content protection no longer shows a developer-tools warning while a page is open in Elementor, Divi, Bricks, Beaver Builder, Oxygen or Breakdance. Editing behaves normally again, including Ctrl+S to save and right-click.',
                '<strong>Fix:</strong> The plugin dashboard requested a stylesheet that is never generated, producing a 404 on every load.',
                '<strong>Fix:</strong> “Missing PDF file.” after a site move — saved links are repaired against the current media library, so posters survive a domain, HTTPS or staging change. Filenames holding a percent sign or an encoded space load too.',
                '<strong>Fix:</strong> Retry reloads the document rather than the whole page, and a file that really is gone now names the address that failed.',
                '<strong>Fix:</strong> PDF Poster no longer takes over blocks belonging to other plugins that tag their markup the same way.'
            ]
        },
        {
            version: '2.5.6 - 31 Aug 2026',
            type: 'new',
            list: [
                'New: Watermark & Branding — stamp a text or logo mark over any viewer, with six ready-made themes that set the angle, repeat, weight and blend for you.',
                'New: Watermark mark types — Text, Image (your logo) or both stacked together.',
                'New: Watermark Coverage — a single positioned mark, or tiled Sparse/Normal/Dense so it cannot be cropped out of a screenshot.',
                'New: Watermark Image Style — Original, Grayscale, White (for dark pages) or Black.',
                'New: Watermark Strength and Size as named steps rather than numbers, so the mark stays readable at every zoom level and on mobile.',
                'New: Watermark page scope (all pages, first page only, or all except the cover) and audience rules (everyone, everyone except admins, or logged-out visitors only).',
                'New: Watermark "Restore If Removed" option, which puts the mark back if a visitor deletes it with browser dev tools.',
                'New: Added a Watermark & Branding section to the Gutenberg block sidebar and the classic editor metabox, so the free build shows what the Pro watermarking tools cover.',
                'Update: Rewrote the Free and Pro feature lists so each one matches what that version actually ships — FlipBook, Slider, the [pdf_embed] shortcode, the classic editor metabox, the second Gutenberg block and Google Doc Viewer were all listed as Pro despite being free.',
                'Update: Documented every setting added since 2.5.2 (Viewer Theme, RTL Layout, Keyboard Navigation, Annotation Mode, Page Flip Sound, Fast Loading, Image Gallery flipbooks, social sharing) in the free feature list.',
                'Fixed: Blocks saved with PDF Poster Pro no longer lose their watermark configuration when the post is edited on a free install.',
                'Note: Watermarking is a deterrent, not DRM — an on-screen mark can be removed with browser dev tools, and no browser can prevent a screenshot. Marks in printouts and downloaded copies arrive in a following release.',
            ]
        },
        {
            version: '2.5.5 - 03 Aug 2026',
            type: 'new',
            list: [
                'New: Added Image Gallery source for the Flipbook viewer — build a page-flip book from an ordered set of images without a PDF.',
                'New: Added Viewer Theme option (Light/Dark/Auto) that themes the viewer toolbar and background without altering the PDF page content.',
                'New: Added RTL Layout option (Off/On/Auto) for right-to-left languages, applied across all viewers and the PDF toolbar.',
                'New: Added Keyboard Navigation option (Left/Right arrow keys to change pages) for all viewers.',
                'New: Added a Page Flip Sound toggle for Flipbook and Slider viewers (on by default; can now be turned off).',
                'New: Added Fast Loading (Progressive Rendering) option for all viewers (Default, Adobe, Flipbook, Scroll, Slider) to stream large PDFs so the first page appears sooner.',
                'Fixed: Full screen option smooth behaviour.'
            ]
        },
        {
            version: '2.5.4 - 15 June 2026',
            type: 'new',
            list: [
                'New: Added interactive PDF Chatbot assistant.',
                'New: Added Slider and Scroll Viewer options.',
                'New: Added Annotation Mode configuration for default viewer.',
                'New: Added Open PDF links in new tab configuration for default viewer.'
            ]
        },
        {
            version: '2.5.3 - 10 Jun 2026',
            type: 'update',
            list: [
                'Update: Admin Dashboard aligned with the latest standard and bpl-tools layout.',
                'Security: Enhanced request validation and sanitized AJAX inputs.',
                'Security: Secured public REST API endpoints with authentication checks.',
                'Compliance: Added full uninstall cleanup routine for custom options and database tables.',
                'Compliance: Standardized translation text domains to match the plugin slug.',
                'Fixed: Corrected general typos, updated GPL license headers, and added distribution ignore rules.'
            ]
        },
        {
            version: '2.5.2 - 19 May 2026',
            type: 'new',
            list: [
                'New: Added FlipBook Viewer support for a more interactive and realistic PDF reading experience.',
                'New: Introduced fully responsive Height & Width controls for Desktop, Tablet, and Mobile devices.',
                'New: Added a Device Preview Switcher in the plugin metabox for easier responsive configuration.',
                'Improved: Enhanced PDF viewer dimension handling across different screen sizes for better responsiveness.',
                'Improved: Refactored the entire plugin codebase for better maintainability and cleaner architecture.',
                'Improved: Removed unused and redundant code to reduce plugin bloat and improve performance.',
                'Improved: Optimized core functionality for faster loading and smoother user experience.',
                'Fixed: Resolved existing bugs and minor compatibility issues.',
                'Security: Strengthened overall plugin security and improved code quality following best practices.',
                'Update: Unlocked all previously gated Premium settings, making them fully functional in the Free version.',
                'Security: Enhanced request validation for API and AJAX endpoints.',
                'Security: Improved database query sanitization and hardening.',
                'Improved: Replaced PHP 8.0 specific functions to restore PHP 7.1+ support.',
                'Improved: Conducted a comprehensive i18n sweep for proper translation support.',
                'Compliance: Added explicit Terms of Service and Privacy Policy links to the readme.'
            ]
        },
        {
            version: '2.5.1 - 26 April 2026',
            type: 'fixed',
            list: [
                'Fixed: PDFs hosted on external domains or CDNs were not loading at all',
                'Fixed: Google Docs Viewer was sending the same request twice and canceling both',
                'Fixed: When Google Docs Viewer failed there was nothing to fall back on',
                'Fixed: PDF.js errors were invisible — users just saw a white empty box',
                'Fixed: No message was shown when a PDF file was missing or completely empty',
                'Fixed: PDF viewer was not opening on iPhone and iPad running iOS 16 and 17',
                'Fixed: Tapping the fullscreen button on iPhone did absolutely nothing',
                'Fixed: PDFs were not loading on Android Chrome and Samsung Internet browser',
                'Fixed: Chinese, Japanese and Korean characters were showing as random broken symbols',
                'Fixed: PDFs made with LaTeX or older Adobe tools were showing wrong or unreadable text',
                'Fixed: Changes made to an existing PDF entry were lost after hitting update',
                'Fixed: Shortcode was pasting fine but showing nothing at all on the live page',
                'Fixed: PDFs with spaces or special characters in the filename were crashing the viewer',
                'Fixed: An unexpected heading was appearing above the viewer on some themes',
                'Fixed: Embedding a PDF by URL was showing raw code instead of the actual document',
                'Fixed: PDF viewer was not displaying properly inside Elementor\'s preview panel',
                'Update: Removed unexpected or unnecessary conten & code from the whole plugin.'
            ]
        },
        {
            version: '2.5.0 - 4 March 2026',
            type: 'update',
            list: [
                'Update: Help & Demo Page',
                'Update: Added Info text with all the controls.',
                'Update: Remove affiliate and contact Submenu.',
                'Update: Move shortcode area to the right side (Classic Shortcode Generator).'
            ]
        }
    ],
    changelogsLimit: 2,
    changelogsReadMoreLabel: 'View More Changelogs',
    proFeatures: [
        "Analytics history — all-time totals and 7, 30 or 90 day trends",
        "Top documents ranked, download rate and busiest day",
        "CSV export, plus sortable Views and Downloads columns",
        "Adobe PDF viewer — embed modes including lightbox",
        "Continuous Scroll viewer — built for long reports",
        "Watermark your logo — any colour, size, angle and coverage",
        "Watermark rules — who sees it, and restore it if removed",
        "Protect Content — block right-click, copying and text selection",
        "Reader Mode — no toolbar, no distractions",
        "Thumbnail sidebar for quick page jumps",
        "Start at any page and zoom level",
        "Cover design — style every PDF cover and its Open button",
        "Rename the Download and Fullscreen buttons",
        "Open fullscreen in a new tab, buttons above or below the viewer",
        "Import PDFs straight from Dropbox and Google Drive",
        "Save block presets and reuse them everywhere",
        "Always load the latest uploaded file",
        "Priority one-on-one support"
    ],
})

export const pricingInfo = {
    logo: `https://ps.w.org/${slug}/assets/icon-128x128.png`,
    pluginId: 14261,
    planId: 23852,
    licenses: [
        1,
        3,
        null
    ],
    button: {
        label: 'Buy Now ➜'
    },
    featured: {
        selected: 3,
    }
}