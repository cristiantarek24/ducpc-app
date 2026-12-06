import React from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n.jsx';

// Shown on the pages that need Codeforces history, for a member whose handle
// has no submissions yet. Without it every page just shows zeros and an empty
// queue, which reads like the app is broken.
export default function StartHere({ handle, title, message, showRoadmap = true }) {
  const { t } = useI18n();
  return (
    <div className="start-here">
      <div className="start-here-kicker">{t('starthere.kicker')}</div>
      <h3>{title || t('starthere.defaultTitle')}</h3>
      <p>
        {message ||
          t('starthere.defaultBody', { handle: handle ? `“${handle}”` : '' })}
      </p>
      <div className="start-here-actions">
        {showRoadmap && (
          <Link className="btn small" to="/roadmap">
            {t('starthere.roadmap')}
          </Link>
        )}
        <a
          className="btn ghost small"
          href="https://codeforces.com/problemset"
          target="_blank"
          rel="noreferrer"
        >
          {t('starthere.browse')}
        </a>
      </div>
    </div>
  );
}
