import { useCallback, useEffect, useRef, useState } from 'react';
import apiFetch from '@wordpress/api-fetch';

import LockedHistory from './LockedHistory';
import './style.scss';

const RANGES = [
    { days: 1, label: 'Today' },
    { days: 7, label: '7 days' },
    { days: 30, label: '30 days' },
    { days: 90, label: '90 days' },
];

const fmt = (v) => Number(v || 0).toLocaleString();

/** Props for a link that leaves the report. */
const newTab = (label) => ({
    target: '_blank',
    rel: 'noopener noreferrer',
    'aria-label': `${label} (opens in a new tab)`,
});

/** The document filter. */
const DocPicker = ({ list, value, onChange }) => (
    <label className='pdfpDocPicker'>
        <span className='screen-reader-text'>Document</span>
        <select className='pdfpSelect' value={value} onChange={(e) => onChange(e.target.value)}>
            <option value=''>All documents</option>
            {list.posters?.length > 0 && (
                <optgroup label='PDF Posters'>
                    {list.posters.map((d) => (
                        <option key={d.doc} value={d.doc}>
                            {d.title}
                        </option>
                    ))}
                </optgroup>
            )}
            {list.embeds?.length > 0 && (
                <optgroup label='Embedded files'>
                    {list.embeds.map((d) => (
                        <option key={d.doc} value={d.doc}>
                            {d.title}
                        </option>
                    ))}
                </optgroup>
            )}
        </select>
    </label>
);

/**
 * The ranked documents table.
 *
 * ONE component for both tiers: free ranks today, Pro ranks the chosen range. They are
 * the same table answering the same question over a different window, so rendering it
 * twice would be two designs of one thing -- and the free one would quietly fall behind
 * every time the Pro one gained a column.
 *
 * The bars are scaled to the largest value IN THIS TABLE, not to a global maximum, so a
 * one-day view is as readable as a ninety-day one.
 */
const DocTable = ({ rows, loading, emptyText }) => {
    const maxViews = rows.reduce((m, d) => Math.max(m, d.views), 0);
    const maxDownloads = rows.reduce((m, d) => Math.max(m, d.downloads), 0);

    return rows.length ? (
            <div className='pdfpTableScroll'>
                <table className='pdfpTable'>
                    <thead>
                        <tr>
                            <th>Document</th>
                            <th>Views</th>
                            <th>Downloads</th>
                            <th>Rate</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((doc) => (
                            <tr key={doc.doc}>
                                <td>
                                    {doc.editUrl ? (
                                        <a href={doc.editUrl} {...newTab(doc.title)}>
                                            {doc.title}
                                        </a>
                                    ) : (
                                        <div className='pdfpDocCell'>
                                            {doc.origin?.id ? (
                                                <>
                                                    <a
                                                        href={doc.origin.editUrl || doc.origin.viewUrl}
                                                        {...newTab(doc.origin.title)}
                                                    >
                                                        {doc.origin.title}
                                                    </a>
                                                    <span className='pdfpDocMeta'>
                                                        <span className='pdfpMetaLabel'>Embed</span>
                                                        {` · ${doc.doc.slice(2, 8)}`}
                                                        {doc.origin.type ? ` · ${doc.origin.type}` : ''}
                                                    </span>
                                                </>
                                            ) : (
                                                <>
                                                    <span className='pdfpDocPlain'>{doc.title}</span>
                                                    <span className='pdfpDocMeta'>
                                                        <span className='pdfpMetaLabel'>Embed</span>
                                                        {' · not on any current page'}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </td>
                                <td>
                                    <span className='pdfpMetric'>
                                        {fmt(doc.views)}
                                        <span className='pdfpBar'>
                                            <i
                                                style={{
                                                    width: `${maxViews ? (doc.views / maxViews) * 100 : 0}%`,
                                                    background: '#146ef5',
                                                }}
                                            />
                                        </span>
                                    </span>
                                </td>
                                <td>
                                    <span className='pdfpMetric'>
                                        {fmt(doc.downloads)}
                                        <span className='pdfpBar'>
                                            <i
                                                style={{
                                                    width: `${maxDownloads ? (doc.downloads / maxDownloads) * 100 : 0}%`,
                                                    background: '#cc6200',
                                                }}
                                            />
                                        </span>
                                    </span>
                                </td>
                                <td className='pdfpNum'>
                                    {doc.views > 0 ? `${((doc.downloads / doc.views) * 100).toFixed(1)}%` : '—'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
    ) : (
        <p className='pdfpEmpty'>{loading ? 'Loading…' : emptyText}</p>
    );
};

/** The empty-state sentence for a documents table. */
const emptyFor = (window_, excludeEditors) =>
    `Nothing recorded ${window_} yet. Visit a page where a document is embedded${
        excludeEditors ? ' — your own visits are not counted while you are logged in as an editor' : ''
    }.`;

/** The padlock on a range the free build cannot read. */
const RangeLock = () => (
    <svg className='pdfpChipLock' viewBox='0 0 9 11' aria-hidden='true' focusable='false'>
        <path d='M2 4.5V3.2a2.5 2.5 0 0 1 5 0v1.3' fill='none' stroke='currentColor' strokeWidth='1.2' />
        <rect x='1' y='4.5' width='7' height='5.5' fill='currentColor' />
    </svg>
);

const FACTS = [
    {
        key: 'view',
        label: 'What counts as a view',
        body: 'The viewer has rendered the document and been on screen for a second — then not again for that visitor for 30 minutes.',
        icon: (
            <svg viewBox='0 0 14 14' fill='none' stroke='currentColor' strokeWidth='1.5' aria-hidden='true' focusable='false'>
                <path d='M1 7s2.4-4 6-4 6 4 6 4-2.4 4-6 4-6-4-6-4Z' strokeLinejoin='round' />
                <circle cx='7' cy='7' r='1.9' />
            </svg>
        ),
    },
    {
        key: 'cache',
        label: 'Works behind a cache',
        body: "Counting happens in the visitor's browser, not while the page is being built, so the numbers keep working behind a page cache.",
        icon: (
            <svg viewBox='0 0 14 14' fill='none' stroke='currentColor' strokeWidth='1.5' aria-hidden='true' focusable='false'>
                <path d='M7.8 1 3 7.6h3.1L6.2 13 11 6.4H7.7L7.8 1Z' strokeLinejoin='round' />
            </svg>
        ),
    },
    {
        key: 'private',
        label: 'Stays on your site',
        body: 'No IP address is stored and nothing is sent to a third party — the rows live in your own database.',
        icon: (
            <svg viewBox='0 0 14 14' fill='none' stroke='currentColor' strokeWidth='1.5' aria-hidden='true' focusable='false'>
                <path d='M7 1.2l4.6 1.7v3.6c0 2.8-1.9 4.9-4.6 5.6-2.7-.7-4.6-2.8-4.6-5.6V2.9L7 1.2Z' strokeLinejoin='round' />
                <path d='M4.9 7.1 6.4 8.6l2.8-2.9' strokeLinecap='round' strokeLinejoin='round' />
            </svg>
        ),
    },
];

const CountingFootnote = () => (
    <div className='pdfpLedger'>
        <p className='pdfpLedgerRule'>How counting works</p>

        <div className='pdfpLedgerGrid'>
            {FACTS.map((f) => (
                <div className='pdfpLedgerCell' key={f.key}>
                    <span className='pdfpLedgerLabel'>
                        {f.icon}
                        {f.label}
                    </span>
                    <span className='pdfpLedgerBody'>{f.body}</span>
                </div>
            ))}
        </div>
    </div>
);

/** The document filter comes from the page URL, not from state. */
const docFromUrl = () => {
    try {
        const value = new URLSearchParams(window.location.search).get('doc') || '';
        return /^(p:[1-9][0-9]{0,18}|u:[0-9a-f]{40})$/.test(value) ? value : '';
    } catch (e) {
        return '';
    }
};

const Analytics = ({ adminUrl }) => {
    const [doc, setDoc] = useState(docFromUrl);
    const [docList, setDocList] = useState({ posters: [], embeds: [] });

    const stageRef = useRef(null);
    const [pulsing, setPulsing] = useState(false);

    const askedForRange = useCallback(() => {
        stageRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        setPulsing(true);
    }, []);

    useEffect(() => {
        if (!pulsing) return undefined;

        const t = window.setTimeout(() => setPulsing(false), 1000);
        return () => window.clearTimeout(t);
    }, [pulsing]);

    /** Change the filter and keep the URL honest. */
    const selectDoc = useCallback((next) => {
        setDoc(next);

        try {
            const url = new URL(window.location.href);
            if (next) {
                url.searchParams.set('doc', next);
            } else {
                url.searchParams.delete('doc');
            }
            window.history.replaceState({}, '', url);
        } catch (e) {
        }
    }, []);

    useEffect(() => {
        let alive = true;

        apiFetch({
            path: '/pdfp/v1/ajax',
            method: 'POST',
            data: { model: 'Analytics', method: 'documents' },
        })
            .then((d) => {
                if (alive) setDocList({ posters: d?.posters || [], embeds: d?.embeds || [] });
            })
            .catch(() => {});

        return () => {
            alive = false;
        };
    }, []);

    const [today, setToday] = useState({ loading: true, data: null });

    useEffect(() => {

        let alive = true;

        apiFetch({
            path: '/pdfp/v1/ajax',
            method: 'POST',
            data: { model: 'Analytics', method: 'today', doc },
        })
            .then((data) => {
                if (alive) setToday({ loading: false, data });
            })
            .catch(() => {
                if (alive) setToday({ loading: false, data: null });
            });

        return () => {
            alive = false;
        };
    }, [doc]);

    const docTotal = (docList.posters?.length || 0) + (docList.embeds?.length || 0);
    const t = today.data?.totals || { views: 0, downloads: 0 };
    const topDocs = today.data?.docs || [];

    return (
        <div className='bPlDashboardContainer'>
            <div className='pdfpAnalytics'>
                <div className='pdfpAnalyticsHead'>
                    <div>
                        <h2 className='pdfpAnalyticsTitle'>
                            {doc && today.data?.docTitle ? today.data.docTitle : 'Analytics'}
                        </h2>
                        <p className='pdfpAnalyticsSub'>
                            {doc
                                ? "Today's views and downloads for this document."
                                : 'Find out which of your PDFs people actually read.'}
                        </p>
                    </div>

                    <div className='pdfpAnalyticsControls'>
                        <DocPicker list={docList} value={doc} onChange={selectDoc} />

                        <div className='pdfpChips' role='group' aria-label='Date range'>
                            <button type='button' className='pdfpChip on' aria-pressed='true'>
                                Today
                            </button>
                            {RANGES.filter((r) => r.days > 1).map((r) => (
                                <button
                                    key={r.days}
                                    type='button'
                                    className='pdfpChip locked'
                                    aria-label={`${r.label} — included in Pro`}
                                    onClick={askedForRange}
                                >
                                    <RangeLock />
                                    {r.label}
                                </button>
                            ))}
                        </div>

                        <button
                            type='button'
                            className='pdfpGhostBtn locked'
                            aria-label='Export CSV — included in Pro'
                            onClick={askedForRange}
                        >
                            <RangeLock />
                            Export CSV
                        </button>
                    </div>
                </div>

                {today.data?.tracking === false && (
                    <div className='pdfpNotice warn'>
                        Counting is switched off for this site, so nothing is being recorded. Turn it back on in
                        Settings › Analytics.
                    </div>
                )}

                <div className='pdfpTiles'>
                    <div className='pdfpTile views'>
                        <span className='pdfpTileLabel'>Views today</span>
                        <span className='pdfpTileValue'>{today.loading && !today.data ? '—' : fmt(t.views)}</span>
                        <span className='pdfpTileFoot'>
                            <span className='pdfpTileNote'>resets at midnight, site time</span>
                        </span>
                    </div>

                    <div className='pdfpTile downloads'>
                        <span className='pdfpTileLabel'>Downloads today</span>
                        <span className='pdfpTileValue'>{today.loading && !today.data ? '—' : fmt(t.downloads)}</span>
                        <span className='pdfpTileFoot'>
                            <span className='pdfpTileNote'>resets at midnight, site time</span>
                        </span>
                    </div>

                    {!doc && (
                        <div className='pdfpTile'>
                            <span className='pdfpTileLabel'>Documents counted today</span>
                            <span className='pdfpTileValue'>
                                {today.loading && !today.data ? '—' : fmt(today.data?.docCount)}
                            </span>
                            <span className='pdfpTileFoot'>
                                <span className='pdfpTileNote'>
                                    {docTotal ? `of ${fmt(docTotal)} documents` : 'with a view or download'}
                                </span>
                            </span>
                        </div>
                    )}
                </div>

                {today.data?.countingSince && (
                    <p className='pdfpTileNote pdfpSinceLine'>{today.data.countingSince}</p>
                )}

                <LockedHistory
                    ref={stageRef}
                    history={today.data?.history}
                    tracking={today.data?.tracking}
                    pulsing={pulsing}
                    pricingUrl={`${adminUrl}/edit.php?post_type=pdfposter&page=pdf-poster#/pricing`}
                />

                {!doc && (
                    <div className='bPlDashboardCard pdfpPanel'>
                        <div className='pdfpPanelHead'>
                            <span className='pdfpPanelTitle'>Top documents today</span>
                            <span className='pdfpPanelMeta'>by views · today</span>
                        </div>

                        <DocTable
                            rows={topDocs}
                            loading={today.loading}
                            emptyText={emptyFor('today', today.data?.excludeEditors)}
                        />
                    </div>
                )}

                <CountingFootnote />
            </div>
        </div>
    );
};

export default Analytics;
