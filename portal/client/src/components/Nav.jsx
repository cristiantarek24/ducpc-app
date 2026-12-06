import React, { useEffect, useState } from 'react';
import Avatar, { userAvatarSrc } from './Avatar.jsx';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { clearSession } from '../api.js';
import { useI18n } from '../i18n.jsx';
import { useStoredUser } from '../useStoredUser.js';

export default function Nav() {
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useStoredUser();
  const [open, setOpen] = useState(false);

  // On a phone the links live in a panel under the bar; following one closes it.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  function logout() {
    clearSession();
    navigate('/auth');
    window.location.reload();
  }

  const links = [
    ['/', t('nav.dashboard'), true],
    ['/analysis', t('nav.analysis')],
    ['/upsolving', t('nav.upsolving')],
    ['/roadmap', t('nav.roadmap')],
    ['/leaderboard', t('nav.leaderboard')],
    ['/profile', t('nav.profile')],
  ];

  const unverified = user && user.handleVerified === false;

  return (
    <>
      <header className="topbar">
        <button
          className="nav-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="main-nav"
          aria-label={t('common.menu')}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="nav-toggle-bars" aria-hidden="true" />
        </button>

        <div className="brand">
          <span className="brand-badge">ICPC</span>
          <span className="brand-name">{t('common.appName')}</span>
        </div>

        <nav id="main-nav" className={`nav ${open ? 'open' : ''}`}>
          {links.map(([to, label, end]) => (
            <NavLink key={to} to={to} end={Boolean(end)} onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="topbar-right">
          <button
            type="button"
            className="lang-switch"
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            aria-label={t('common.language')}
            title={t('common.language')}
          >
            {lang === 'ar' ? 'English' : 'العربية'}
          </button>
          <div className="topbar-user">
            <Avatar src={userAvatarSrc(user)} name={user?.fullName || user?.handle} size="sm" />
            <NavLink to="/profile" className="topbar-handle">
              {user?.handle}
            </NavLink>
            <button type="button" onClick={logout}>
              {t('common.signOut')}
            </button>
          </div>
        </div>
      </header>

      {unverified && location.pathname !== '/verify' && (
        <div className="verify-banner">
          <span>{t('verify.navBanner')}</span>
          <NavLink to="/verify" className="verify-banner-cta">
            {t('verify.navBannerCta')}
          </NavLink>
        </div>
      )}
    </>
  );
}
