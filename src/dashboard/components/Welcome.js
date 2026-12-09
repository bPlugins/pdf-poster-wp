import { sprintf } from '@wordpress/i18n';

import { Overview, GettingStarted, Changelog, Info } from '../../../../bpl-tools/Admin/Welcome';
import Button from '../../../../bpl-tools/Components/Button/Button';
import { checkIcon } from '../../../../bpl-tools/Admin/utils/icons';
import '../../../../bpl-tools/Admin/Welcome/style.scss';
import '../../../../bpl-tools/Admin/Welcome/ProAds/style.scss';

/** The shared ProAds card's look, with "PDF Poster Pro adds …" wording instead of "Unlock More". */
const ProCard = ({ name, media, proFeatures }) => {
    const { proThumbnail } = media || {};

    return <div className='bPlDashboardWelcomeProAds bPlDashboardCard'>
        <div className='content'>
            <h3>{sprintf('What %s Pro adds', name)}</h3>

            {proFeatures?.length > 0 && <ul>
                {proFeatures.map((f, i) => <li key={i}>
                    <span>{checkIcon}</span>
                    {f}
                </li>)}
            </ul>}

            <Button href='#pricing'>View Pricing Plan</Button>
        </div>

        {proThumbnail && <figure>
            <img src={proThumbnail} alt={sprintf('%s Pro features', name)} />
        </figure>}
    </div>;
};

/** bpl-tools' Welcome page, composed from its parts so the Pro card can use this plugin's wording. */
const Welcome = (props) => {
    const { isPremium, gettingStarted, pages, changelogsLimit, changelogsReadMoreLabel } = props;
    const hasTabs = gettingStarted?.tabs?.length > 0;

    return <div className='bPlDashboardWelcome'>
        <div className={`heroRow ${hasTabs ? '' : 'singleCol'}`}>
            <Overview {...props} />

            {hasTabs && <GettingStarted {...gettingStarted} pages={pages} />}
        </div>

        <div className='contentRow'>
            <Changelog {...props} limit={changelogsLimit} loadMoreLabel={changelogsReadMoreLabel} />

            {!isPremium ? <ProCard {...props} /> : <Info {...props} />}
        </div>

        {!isPremium && <Info {...props} />}
    </div>;
};

export default Welcome;
