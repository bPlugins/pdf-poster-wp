import { Outlet, Link, useLocation } from 'react-router-dom';

import Header from '../../../../bpl-tools/Admin/Header';

const navigation = [
    { name: 'Welcome', href: '/welcome' },
    { name: 'Demos', href: '/demos', external: 'https://pdfposter.com/demos/#ppd-gallery' },
    { name: 'Pricing', href: '/pricing' },
    { name: 'Feature Comparison', href: '/feature-comparison' },
    { name: 'Activation', href: '/activation' }
];

const Layout = (props) => {
    const { isPremium, hasPro } = props;

    const location = useLocation();

    return <div className='bPlDashboard'>
        <Header {...props}>
            <nav className='bPlDashboardNav'>
                {navigation
                    ?.filter(item => item.href !== '/activation' || hasPro)
                    ?.filter(item => !isPremium || !['/purchase', '/pricing', '/feature-comparison'].includes(item.href))
                    ?.map((item, index) => item.external ? <a
                        key={index}
                        href={item.external}
                        target='_blank'
                        rel='noopener noreferrer'
                        className='navLink'
                    >
                        {item.name}
                    </a> : <Link
                        key={index}
                        to={item.href}
                        className={`navLink ${location.pathname === item.href || (item.href === '/welcome' && location.pathname === '/') ? 'active' : ''}`}
                    >
                        {item.name}
                    </Link>)}
            </nav>
        </Header>

        <main className='bPlDashboardMain'>
            <Outlet />
        </main>
    </div>
}
export default Layout;