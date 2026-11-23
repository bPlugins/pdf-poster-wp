import Header from '../../../../bpl-tools/Admin/Header';
import Analytics from './Analytics';
import PluginNav from './PluginNav';

/** The dashboard screen, which is where the header's hash routes actually resolve. */
const dashboardUrl = (adminUrl = '') =>
    `${adminUrl}/edit.php?post_type=pdfposter&page=pdf-poster`;

const HASH_ROUTES = ['#our-plugins', '#pricing'];

const AnalyticsPage = (props) => {
    /** Handle header clicks delegated from the dashboard root. */
    const routeHeaderLinks = (e) => {
        const link = e.target?.closest?.('.bPlDashboardHeader .navButtons a[href^="#"]');
        const hash = link?.getAttribute('href');
        if (!hash || !HASH_ROUTES.includes(hash)) return;

        e.preventDefault();
        window.location.href = `${dashboardUrl(props.adminUrl)}${hash}`;
    };

    return (
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
        <div className='bPlDashboard' onClick={routeHeaderLinks}>
            <Header {...props}>
                <PluginNav adminUrl={props.adminUrl} current='analytics' />
            </Header>

            <main className='bPlDashboardMain'>
                <Analytics {...props} />
            </main>
        </div>
    );
};

export default AnalyticsPage;
