import { forwardRef, useMemo } from 'react';

const W = 900;
const H = 260;
const PAD = { top: 18, right: 58, bottom: 30, left: 48 };
const RANGE = 30;

const fmt = (v) => Number(v || 0).toLocaleString();

const prettyDate = (day) => {
    const d = new Date(`${day}T00:00:00`);
    return isNaN(d) ? day : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

const Padlock = ({ className = 'pdfpLockGlyph' }) => (
    <svg className={className} viewBox='0 0 9 11' aria-hidden='true' focusable='false'>
        <path d='M2 4.5V3.2a2.5 2.5 0 0 1 5 0v1.3' fill='none' stroke='currentColor' strokeWidth='1.2' />
        <rect x='1' y='4.5' width='7' height='5.5' fill='currentColor' />
    </svg>
);

const FEATURES = [
    '7, 30 and 90-day chart',
    'Totals vs the previous period',
    'Top documents, ranked',
    'Download rate & busiest day',
    'Sortable columns on your posters list',
    'CSV export',
];

/** The frosted plot. */
const Silhouette = () => {
    const model = useMemo(() => {
        const iw = W - PAD.left - PAD.right;
        const ih = H - PAD.top - PAD.bottom;
        const x = (i) => PAD.left + (iw * i) / (RANGE - 1);
        const y = (t) => PAD.top + ih - ih * t;

        /** Generate sample chart data for the locked history preview. */
        const at = (i) => {
            const wave = 0.5 + 0.28 * Math.sin((i / (RANGE - 1)) * Math.PI * 1.4);
            const week = 0.08 * Math.sin((i / 7) * Math.PI * 2);
            return Math.max(0.08, Math.min(0.92, wave + week));
        };

        const upper = [];
        const lower = [];

        for (let i = 0; i < RANGE; i++) {
            upper.push(`${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(at(i)).toFixed(1)}`);
            lower.push(`${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(at(i) * 0.27).toFixed(1)}`);
        }

        const base = `L${x(RANGE - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const ticks = [];
        const step = Math.round((RANGE - 1) / 5);

        for (let i = 0; i < RANGE; i += step) {
            const d = new Date(today.getTime() - (RANGE - 1 - i) * 86400000);
            ticks.push({ i, label: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) });
        }

        return {
            x,
            y,
            upperLine: upper.join(' '),
            upperArea: `${upper.join(' ')} ${base}`,
            lowerLine: lower.join(' '),
            ticks,
            rows: [0, 0.25, 0.5, 0.75, 1],
        };
    }, []);

    return (
        <svg className='pdfpChart pdfpSilhouette' viewBox={`0 0 ${W} ${H}`} role='presentation'>
            {model.rows.map((t) => (
                <line
                    key={t}
                    className='pdfpChartGrid'
                    x1={PAD.left}
                    x2={W - PAD.right}
                    y1={model.y(t)}
                    y2={model.y(t)}
                />
            ))}

            {model.rows.map((t) => (
                <rect key={`s${t}`} className='pdfpSkelMark' x={PAD.left - 34} y={model.y(t) - 5} width='24' height='9' />
            ))}

            <g className='pdfpSilhouetteInk'>
                <path d={model.upperArea} fill='#146ef5' fillOpacity='0.16' />
                <path d={model.upperLine} fill='none' stroke='#146ef5' strokeWidth='2' strokeLinejoin='round' />
                <path d={model.lowerLine} fill='none' stroke='#cc6200' strokeWidth='2' strokeLinejoin='round' />
            </g>

            {model.ticks.map((t) => (
                <text key={t.i} className='pdfpChartAxis' x={model.x(t.i)} y={H - 10} textAnchor='middle'>
                    {t.label}
                </text>
            ))}
        </svg>
    );
};

const LockedHistory = forwardRef(({ history, tracking, pricingUrl, pulsing }, ref) => {
    const days = Math.max(0, Number(history?.days || 0));
    const rows = Math.max(0, Number(history?.rows || 0));
    const firstDay = history?.firstDay || '';

    const headline =
        days > 1
            ? `Your last ${fmt(days)} days are already recorded.`
            : days === 1
            ? 'Yesterday is already recorded.'
            : 'Your history starts building today.';

    const body =
        days > 0
            ? `PDF Poster started counting on ${prettyDate(firstDay)}${
                  rows > 0 ? ` and has kept ${fmt(rows)} daily records since` : ''
              }. Today's figures are above; Pro reads back everything before midnight — and there is nothing to import, because it is already in your own database.`
            : "Nothing before today has been recorded yet — the history builds from the day counting starts. Today's figures are above; Pro reads back every day after this one, straight from your own database.";

    const stopped = tracking === false && days > 0
        ? ' Counting is switched off at the moment, so no new days are being added.'
        : '';

    return (
        <div className={`pdfpStage${pulsing ? ' isPulsing' : ''}`} ref={ref}>
            <div className='pdfpStageVeil' aria-hidden='true'>
                <div className='bPlDashboardCard pdfpPanel'>
                    <div className='pdfpPanelHead'>
                        <span className='pdfpPanelTitle'>Views and downloads</span>
                        <span className='pdfpLegend'>
                            <span className='pdfpExampleTag'>Example shape</span>
                            <span>
                                <i style={{ background: '#146ef5' }} />
                                Views
                            </span>
                            <span>
                                <i style={{ background: '#cc6200' }} />
                                Downloads
                            </span>
                        </span>
                    </div>

                    <div className='pdfpChartWrap'>
                        <Silhouette />
                    </div>
                </div>
            </div>

            <div className='pdfpGlass'>
                <div className='pdfpLockCard'>
                    <p className='pdfpLockEyebrow'>
                        <Padlock />
                        {days > 0 ? 'Already recorded · not yet readable' : 'Recording now'}
                    </p>

                    <h3>{headline}</h3>
                    <p className='pdfpLockBody'>
                        {body}
                        {stopped}
                    </p>

                    <ul className='pdfpLockFeats'>
                        {FEATURES.map((f) => (
                            <li key={f}>{f}</li>
                        ))}
                    </ul>

                    <p className='pdfpLockCta'>
                        <a className='bPlButton' href={pricingUrl}>
                            {days > 0 ? `Unlock my ${fmt(days)} days — see Pro pricing` : 'See Pro pricing'}
                        </a>
                    </p>

                    <p className='pdfpLockMicro'>
                        Layout example. No view or download figure for a past day is sent to a free site, so nothing
                        behind this panel is a made-up number.
                    </p>
                </div>
            </div>
        </div>
    );
});

export default LockedHistory;
