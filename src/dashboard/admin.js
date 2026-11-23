import './admin.scss';
import { dashboardInfo } from './utils/data';


import App from './components/App';
import AnalyticsPage from './components/AnalyticsPage';

document.addEventListener('DOMContentLoaded', () => {
  const dashboardEl = document.getElementById('pdfpAdminDashboard');
  if (dashboardEl) {
    ReactDOM.createRoot(dashboardEl).render(<App {...dashboardInfo(JSON.parse(dashboardEl.dataset.info))} />);
  }

  const analyticsEl = document.getElementById('pdfpAnalyticsPage');
  if (analyticsEl) {
    ReactDOM.createRoot(analyticsEl).render(<AnalyticsPage {...dashboardInfo(JSON.parse(analyticsEl.dataset.info))} />);
  }
});