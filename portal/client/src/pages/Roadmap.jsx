import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { useI18n } from '../i18n.jsx';
import { useStoredUser } from '../useStoredUser.js';

// Each entry was opened and answered HTTP 200 when v8 was built.
const RESOURCES = [
  ['Codeforces EDU courses', 'https://codeforces.com/edu/courses'],
  ['CP-Algorithms', 'https://cp-algorithms.com/'],
  ['CSES Problem Set', 'https://cses.fi/problemset/'],
  ['CP Handbook (Antti Laaksonen)', 'https://cses.fi/book/book.pdf'],
  ['USACO Guide', 'https://usaco.guide/'],
  ['Errichto (YouTube)', 'https://www.youtube.com/@Errichto'],
  ['Colin Galen (YouTube)', 'https://www.youtube.com/@colingalen'],
  ['Arabic Competitive Programming (YouTube)', 'https://www.youtube.com/@ArabicCompetitiveProgramming'],
];

export default function Roadmap() {
  const { t, lang } = useI18n();
  const user = useStoredUser();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [phase, setPhase] = useState('all');

  useEffect(() => {
    if (!user?.handle) return;
    api(`/api/roadmap/${encodeURIComponent(user.handle)}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [user?.handle]);

  const weeks = useMemo(() => {
    if (!data) return [];
    if (phase === 'all') return data.weeks;
    return data.weeks.filter((w) => w.phase === phase);
  }, [data, phase]);

  if (error) {
    return <div className="page"><div className="error-box">{t('common.errorPrefix')}: {error}</div></div>;
  }
  if (!data) return <div className="page"><div className="loading">{t('common.loading')}</div></div>;

  // The curriculum is bilingual on the server: every text field is { en, ar }.
  const pick = (obj) => (obj && (obj[lang] || obj.en)) || '';
  const statusLabel = (status) =>
    status === 'COMPLETED'
      ? t('road.completed')
      : status === 'IN_PROGRESS'
        ? t('road.inProgress')
        : status === 'SIMULATION'
          ? t('road.simulation')
          : t('road.upcoming');
  const statusClass = (status) =>
    status === 'COMPLETED' ? 'green' : status === 'IN_PROGRESS' ? 'gold' : '';

  const next = data.nextUp;
  const pct = data.percent ?? 0;

  return (
    <div className="page">
      <div className="page-kicker">{t('road.kicker')}</div>
      <h1 className="page-title">{t('road.title')}</h1>
      <p className="page-sub">
        {t('road.sub')}{' '}
        <strong className="strong-text">
          {t('road.progress', { solved: data.totalSolved, total: data.totalProblems, pct })}
        </strong>
      </p>

      <div className="overall-progress">
        <div className="progress"><div style={{ width: `${pct}%` }} /></div>
      </div>

      {next && (
        <div className="next-up">
          <div>
            <div className="next-up-kicker">
              {data.totalSolved === 0 ? t('road.startTitle') : t('road.nextKicker')}
            </div>
            {next.url ? (
              <>
                <h3>{t('road.nextTitle', { week: next.week, name: next.name })}</h3>
                <p>
                  {data.totalSolved === 0
                    ? t('road.startBody')
                    : t('road.nextBody', { rating: next.rating })}
                </p>
              </>
            ) : (
              <>
                <h3>{t('road.nextSim', { week: next.week })}</h3>
              </>
            )}
          </div>
          {next.url && (
            <a className="btn" href={next.url} target="_blank" rel="noreferrer">
              {t('road.nextCta')} &#8599;
            </a>
          )}
        </div>
      )}

      <div className="phase-tabs">
        <button className={phase === 'all' ? 'active' : ''} onClick={() => setPhase('all')}>
          {t('road.allWeeks')}
        </button>
        {data.phases.map((p) => (
          <button key={p.id} className={phase === p.id ? 'active' : ''} onClick={() => setPhase(p.id)}>
            {pick(p.label)} ({t('road.weeks', { from: p.weeks[0], to: p.weeks[1] })})
            {data.weeks.some((w) => w.phase === p.id && w.week === data.currentWeek) && (
              <span className="current-tag">{t('road.current')}</span>
            )}
          </button>
        ))}
      </div>

      <div className="grid-3-1">
        <div>
          {weeks.map((w) => (
            <div className={`week-card ${w.week === data.currentWeek ? 'current' : ''}`} key={w.week}>
              <div className="week-head">
                <span className="wnum">{t('road.week', { n: String(w.week).padStart(2, '0') })}</span>
                <span className={`badge ${statusClass(w.status)}`}>{statusLabel(w.status)}</span>
                {w.week === data.currentWeek && <span className="badge gold">{t('road.current')}</span>}
                <h3>{pick(w.title)}</h3>
                <span className="week-count">
                  {w.totalCount > 0
                    ? t('road.solvedCount', { solved: w.solvedCount, total: w.totalCount })
                    : t('road.simulation')}
                </span>
              </div>
              {w.level && w.totalCount > 0 && (
                <div className="week-level">{t('road.level', { level: w.level })}</div>
              )}
              <p className="week-desc">{pick(w.description)}</p>

              {w.totalCount > 0 && (
                <div className="progress week-progress">
                  <div style={{ width: `${Math.round((w.solvedCount / w.totalCount) * 100)}%` }} />
                </div>
              )}

              {w.videos && w.videos.length > 0 && (
                <>
                  <div className="week-sub">{t('road.videosLabel')}</div>
                  <ul className="week-list">
                    {w.videos.map((v) => (
                      <li key={v.url}>
                        <a href={v.url} target="_blank" rel="noreferrer">&#9654; {v.title}</a>
                        <span className="by">{t('road.videoBy', { channel: v.channel })}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {w.readings && w.readings.length > 0 && (
                <>
                  <div className="week-sub">{t('road.readingLabel')}</div>
                  <ul className="week-list">
                    {w.readings.map((r) => (
                      <li key={r.url + r.label}>
                        <a href={r.url} target="_blank" rel="noreferrer">{r.label} &#8599;</a>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {w.problems.length > 0 && (
                <>
                  <div className="week-sub">{t('road.problemsLabel')}</div>
                  <div className="week-problems ordered">
                    {w.problems.map((p) => (
                      <a
                        key={p.key}
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`problem-chip ${p.solved ? 'solved' : ''} ${
                          w.nextProblem && w.nextProblem.key === p.key && w.week === data.currentWeek ? 'next' : ''
                        }`}
                      >
                        <span className="pn">{p.solved ? '\u2713 ' : ''}{p.name}</span>
                        <span className="pm">
                          <span className="num-ltr">{p.contestId}{p.index}</span> &middot; {p.rating}
                        </span>
                      </a>
                    ))}
                  </div>
                </>
              )}

              {w.goal && (
                <p className="week-goal">
                  <b>{t('road.goal')}:</b> {pick(w.goal)}
                </p>
              )}
            </div>
          ))}
        </div>

        <div>
          <div className="panel">
            <div className="panel-kicker">{t('road.resources')}</div>
            <h3>{t('road.references')}</h3>
            {RESOURCES.map(([label, url]) => (
              <div className="contest-row" key={url}>
                <div className="name">
                  <a href={url} target="_blank" rel="noreferrer">{label}</a>
                  <span>&#8599;</span>
                </div>
              </div>
            ))}
          </div>

          <div className="spacer" />

          <div className="panel">
            <div className="panel-kicker">{t('road.rules')}</div>
            <ol className="rules-list">
              <li>{t('road.rule1')}</li>
              <li>{t('road.rule2')}</li>
              <li>{t('road.rule3')}</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
