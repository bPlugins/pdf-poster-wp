/** What PDF Poster Pro adds to analytics. The free plugin keeps today's figures; see Settings › Analytics. */
const FEATURES = [
    '7, 30 and 90-day charts',
    'Totals vs the previous period',
    'Top documents over 7, 30 or 90 days',
    'Download rate over time & busiest day',
    'Sortable columns on your posters list',
    'CSV export',
];

const Check = () => (
    <svg viewBox='0 0 16 16' aria-hidden='true' focusable='false'>
        <circle cx='8' cy='8' r='8' fill='currentColor' opacity='0.12' />
        <path d='M4.6 8.3l2.2 2.2 4.6-4.9' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
);

const ProHistory = ({ keepHistory, settingsUrl, pricingUrl }) => (
    <section className='pdfpProCard' aria-labelledby='pdfpProCardTitle'>
        <div className='pdfpProMain'>
            <span className='pdfpProBadge'>PDF Poster Pro</span>
            <h3 id='pdfpProCardTitle'>See how every document performs over time</h3>
            <p className='pdfpProBody'>
                {keepHistory
                    ? 'Earlier days are being kept in your own database. PDF Poster Pro turns them into reports.'
                    : "This plugin keeps today's figures only. PDF Poster Pro adds history from the day you install it."}
            </p>

            <ul className='pdfpProFeats'>
                {FEATURES.map((f) => (
                    <li key={f}>
                        <Check />
                        {f}
                    </li>
                ))}
            </ul>
        </div>

        <aside className='pdfpProSide'>
            <div className={`pdfpProStatus${keepHistory ? ' isOn' : ''}`}>
                <span className='pdfpProDot' aria-hidden='true' />
                <div>
                    <strong>Keep earlier days</strong>
                    <span>{keepHistory ? 'On · earlier days are kept' : 'Off · today only'}</span>
                </div>
            </div>

            <a className='pdfpProCta' href={pricingUrl}>
                See what PDF Poster Pro adds <span aria-hidden='true'>→</span>
            </a>

            {settingsUrl && (
                <a className='pdfpProSettings' href={settingsUrl}>
                    {keepHistory ? 'Change in Analytics settings' : 'Keep earlier days in Analytics settings'}
                </a>
            )}
        </aside>
    </section>
);

export default ProHistory;
