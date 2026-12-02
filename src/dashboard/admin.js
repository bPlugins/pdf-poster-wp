/* global ReactDOM */
import DealPage from '../../../bpl-tools/Admin/DealPage';


import './admin.scss';
import { dashboardInfo, dealPageInfo } from './utils/data';


import App from './components/App';
import AnalyticsPage from './components/AnalyticsPage';

// Reads the JSON printed on the container, renders into it, then removes the attribute
const mount = (id, render) => {
  const el = document.getElementById(id);

  // Freemius opt-in/licence screens render on these pages in place of the container
  if (!el) {
    return;
  }

  let info = {};
  try {
    const raw = el.dataset.info;
    if (raw && raw !== 'undefined' && raw !== '') {
      info = JSON.parse(raw);
    }
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('PDF Poster: Invalid data JSON', e);
  }

  ReactDOM.createRoot(el).render(render(info));

  el.removeAttribute('data-info');
};

document.addEventListener('DOMContentLoaded', () => {
  mount('pdfpAdminDashboard', info => <App {...dashboardInfo(info)} />);

  mount('pdfpAnalyticsPage', info => <AnalyticsPage {...dashboardInfo(info)} />);

  // The sale page, shown under its own submenu while a sale runs
  mount('pdfpDeal', info => <DealPage {...dealPageInfo(info)} />);
});
