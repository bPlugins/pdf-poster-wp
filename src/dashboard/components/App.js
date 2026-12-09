import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import Welcome from './Welcome';
import Pricing from '../../../../bpl-tools/Admin/Pricing';
import FeatureCompare from '../../../../bpl-tools/Admin/FeatureCompare';
import OurPlugins from '../../../../bpl-tools/Admin/OurPlugins';

import Analytics from './Analytics';

import Layout from './Layout';
import { pricingInfo, welcomeInfo } from '../utils/data';

const App = (props) => {
    const { adminUrl } = props;

    return <Router>
        <Routes>
            <Route path='/' element={<Layout {...props} />}>
                <Route index element={<Welcome {...props} {...welcomeInfo(adminUrl)} />} />

                <Route path='welcome' element={<Welcome {...props} {...welcomeInfo(adminUrl)} />} />

                <Route path='analytics' element={<Analytics {...props} />} />

                <Route path='pricing' element={<Pricing pricingInfo={pricingInfo} options={{}} {...props} />} />

                <Route path='feature-comparison' element={<FeatureCompare
                    plans={['free', 'pro']}
                    hero={{
                        eyebrow: 'Compare',
                        title: 'Free vs Pro at a glance',
                        description: 'Everything in the free plugin, and what PDF Poster Pro adds.',
                    }}
                    ctaBanner={{
                        title: 'See what PDF Poster Pro adds',
                        description: 'Every free feature stays. Pro adds more viewers, reading controls, cover design, content protection and analytics history, with priority support and a 14-day money-back guarantee.',
                        ctaLabel: 'See Pro pricing →',
                    }}
                    {...props}
                />} />

                <Route path='our-plugins' element={<OurPlugins {...props} />} />

                <Route path='*' element={<Navigate to='/welcome' replace />} />
            </Route>
        </Routes>
    </Router>
}
export default App;