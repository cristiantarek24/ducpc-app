import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Nav from './components/Nav.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Analysis from './pages/Analysis.jsx';
import Upsolving from './pages/Upsolving.jsx';
import Roadmap from './pages/Roadmap.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Profile from './pages/Profile.jsx';
import Verify from './pages/Verify.jsx';
import { getToken } from './api.js';
import { useI18n } from './i18n.jsx';

function RequireAuth({ children }) {
  const location = useLocation();
  if (!getToken()) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }
  return children;
}

function Footer() {
  const { t } = useI18n();
  return (
    <div className="footer">
      <div>
        <b>{t('common.appName')}</b> &middot; {t('common.footerLeft')}
      </div>
      <div>{t('common.footerSource')}</div>
    </div>
  );
}

export default function App() {
  const authed = !!getToken();
  return (
    <>
      {authed && <Nav />}
      <Routes>
        <Route path="/auth" element={<Auth />} />
        <Route path="/" element={<RequireAuth><Dashboard /></RequireAuth>} />
        <Route path="/analysis" element={<RequireAuth><Analysis /></RequireAuth>} />
        <Route path="/upsolving" element={<RequireAuth><Upsolving /></RequireAuth>} />
        <Route path="/roadmap" element={<RequireAuth><Roadmap /></RequireAuth>} />
        <Route path="/leaderboard" element={<RequireAuth><Leaderboard /></RequireAuth>} />
        <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="/verify" element={<RequireAuth><Verify /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
    </>
  );
}
