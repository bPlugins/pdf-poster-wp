/** The plugin's own admin navigation, for the header's nav slot. */
const PluginNav = ({ adminUrl = '', current = 'analytics' }) => {
    const base = `${adminUrl}/edit.php?post_type=pdfposter`;

    const items = [
        { key: 'list', name: 'All PDF Posters', href: base },
        { key: 'new', name: 'Add New', href: `${adminUrl}/post-new.php?post_type=pdfposter` },
        { key: 'settings', name: 'Settings', href: `${base}&page=fpdf-settings` },
        { key: 'analytics', name: 'Analytics', href: `${base}&page=pdf-poster-analytics` },
        { key: 'help', name: 'Demo and Help', href: `${base}&page=pdf-poster` },
    ];

    return (
        <nav className='bPlDashboardNav' aria-label='PDF Poster'>
            {items.map((item) => (
                <a
                    key={item.key}
                    href={item.href}
                    className={`navLink${current === item.key ? ' active' : ''}`}
                    aria-current={current === item.key ? 'page' : undefined}
                >
                    {item.name}
                </a>
            ))}
        </nav>
    );
};

export default PluginNav;
