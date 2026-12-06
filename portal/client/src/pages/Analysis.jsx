import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useI18n } from '../i18n.jsx';
import { useStoredUser } from '../useStoredUser.js';
import StartHere from '../components/StartHere.jsx';

export default function Analysis() {
  const { t, locale, lang } = useI18n();
  const user = useStoredUser();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // The summary and the recommendations are written on the server (they are
  // sentences built from the numbers), so the language travels with the call.
  useEffect(() => {
    if (!user?.handle) return;
    setData(null);
    api(`/api/cf/analysis/${encodeURIComponent(user.handle)}?lang=${lang}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [user?.handle, lang]);

  if (error) {
    return <div className="page"><div className="error-box">{t('common.errorPrefix')}: {error}</div></div>;
  }
  if (!data) return <div className="page"><div className="loading">{t('common.loading')}</div></div>;

  const { stats } = data;

  return (
    <div className="page">
      <div className="page-kicker">{t('analysis.kicker')}</div>
      <h1 className="page-title">{t('analysis.title')}</h1>
      <p className="page-sub">
        {t('analysis.sub', {
          count: stats.submissionsAnalyzed,
          when: new Date(data.generatedAt).toLocaleString(locale),
        })}
      </p>

      {stats.submissionsAnalyzed === 0 && (
        <>
          <StartHere
            handle={user?.handle}
            title={t('analysis.startTitle')}
            message={t('analysis.startBody', { handle: user?.handle || '' })}
          />
          <div className="spacer" />
        </>
      )}

      <div className="panel primary">
        <div className="panel-kicker">{t('analysis.summaryKicker')}</div>
        <p className="summary-text">{data.summary}</p>
        <div className="grid-2">
          <div className="stat-card">
            <div className="stat-label">{t('analysis.firstTry')}</div>
            <div className="stat-value value-green">{stats.firstTryAcRate}%</div>
            <div className="stat-note">{t('analysis.firstTryNote')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">{t('analysis.acRate')}</div>
            <div className="stat-value value-gold">{stats.acSubmissionRate}%</div>
            <div className="stat-note">{t('analysis.acRateNote')}</div>
          </div>
        </div>
      </div>

      <div className="spacer" />

      <div className="grid-2">
        <div className="panel">
          <div className="panel-kicker kicker-green">{t('analysis.strengths')}</div>
          {stats.strengths.length === 0 && <p className="muted-text">{t('analysis.noStrengths')}</p>}
          {stats.strengths.map((tag) => (
            <div key={tag.tag} className="tag-row">
              <div className="tag-row-head">
                <strong className="tag-name">{tag.tag}</strong>
                <span className="badge green">{t('analysis.solveRate', { pct: tag.acRate })}</span>
              </div>
              <div className="muted-text small">
                {t('analysis.strengthLine', { solved: tag.solved, attempted: tag.attempted, tag: tag.tag })}
              </div>
            </div>
          ))}
        </div>

        <div className="panel">
          <div className="panel-kicker kicker-red">{t('analysis.weaknesses')}</div>
          {stats.weaknesses.length === 0 && <p className="muted-text">{t('analysis.noWeaknesses')}</p>}
          {stats.weaknesses.map((tag) => (
            <div key={tag.tag} className="tag-row">
              <div className="tag-row-head">
                <strong className="tag-name">{tag.tag}</strong>
                <span className="badge red">{t('analysis.solveRate', { pct: tag.acRate })}</span>
              </div>
              <div className="muted-text small">
                {t('analysis.weaknessLine', { solved: tag.solved, attempted: tag.attempted, tag: tag.tag })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="spacer" />

      {stats.submissionsAnalyzed > 0 && (
        <div className="panel">
          <div className="panel-kicker">{t('analysis.recs')}</div>
          <div className="grid-2">
            {data.recommendations.map((r) => (
              <div className="rec-card" key={r.id}>
                <div className="rec-head">
                  <span className="rec-id">{r.id} / {r.title}</span>
                  <span className="rec-id rec-focus">{r.focus}</span>
                </div>
                <p>{r.body}</p>
                <div className="rec-meta">{r.meta}</div>
              </div>
            ))}
          </div>
          <div className="print-row">
            <button className="btn ghost small" onClick={() => window.print()}>
              {t('analysis.export')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
