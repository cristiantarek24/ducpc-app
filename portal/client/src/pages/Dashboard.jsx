import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useI18n } from '../i18n.jsx';
import { useStoredUser } from '../useStoredUser.js';
import StartHere from '../components/StartHere.jsx';

function Verdict({ v, raw }) {
  const cls = raw === 'OK' ? 'ok' : raw === 'TESTING' ? 'warn' : 'bad';
  return <span className={`verdict ${cls}`}>{v}</span>;
}

export default function Dashboard() {
  const { t, locale, lang } = useI18n();
  const user = useStoredUser();
  const [profile, setProfile] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [activity, setActivity] = useState([]);
  const [coverage, setCoverage] = useState([]);
  const [upsolve, setUpsolve] = useState(null);
  const [board, setBoard] = useState(null);
  const [error, setError] = useState('');

  function fmtDateTime(sec) {
    const d = new Date(sec * 1000);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const time = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === today.toDateString()) return t('dash.today', { time });
    if (d.toDateString() === yesterday.toDateString()) return t('dash.yesterday', { time });
    return `${d.toLocaleDateString(locale, { month: 'short', day: 'numeric' })}, ${time}`;
  }

  function fmtDuration(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.round((sec % 3600) / 60);
    return `${h}h ${String(m).padStart(2, '0')}m`;
  }

  useEffect(() => {
    if (!user?.handle) return;
    const h = encodeURIComponent(user.handle);
    Promise.all([
      api(`/api/cf/profile/${h}`),
      api(`/api/cf/upcoming`),
      api(`/api/cf/activity/${h}?lang=${lang}`),
      api(`/api/cf/topic-coverage/${h}`),
      api(`/api/cf/upsolving/${h}?lang=${lang}`),
    ])
      .then(([p, u, a, c, up]) => {
        setProfile(p);
        setUpcoming(u.contests || []);
        setActivity(a.activity || []);
        setCoverage(c.coverage || []);
        setUpsolve(up);
      })
      .catch((e) => setError(e.message));
  }, [user?.handle, lang]);

  useEffect(() => {
    api('/api/leaderboard/me').then(setBoard).catch(() => {});
  }, []);

  if (error) {
    return (
      <div className="page">
        <div className="error-box">{t('common.errorPrefix')}: {error}</div>
      </div>
    );
  }
  if (!profile) return <div className="page"><div className="loading">{t('common.loading')}</div></div>;

  const info = profile.info;
  const upsolveRate = upsolve ? upsolve.upsolveRate : 0;

  return (
    <div className="page">
      <div className="page-kicker">{t('dash.kicker')}</div>
      <h1 className="page-title">{t('dash.title')}</h1>
      <p className="page-sub">{t('dash.sub', { handle: info.handle })}</p>

      {profile.stats && profile.stats.submissionsAnalyzed === 0 && (
        <>
          <StartHere
            handle={info.handle}
            title={t('dash.startTitle')}
            message={t('dash.startBody', { handle: info.handle })}
          />
          <div className="spacer" />
        </>
      )}

      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-label">{t('dash.solved')}</div>
          <div className="stat-value">{profile.solvedCount}</div>
          <div className="stat-note">{t('dash.solvedNote')}</div>
        </div>
        <div className="stat-card primary">
          <div className="stat-label">{t('dash.rating')}</div>
          <div className="stat-value">
            {info.rating ?? '—'}
            {info.rank && <span className="unit">{info.rank}</span>}
          </div>
          <div className="stat-note">
            {info.maxRating
              ? t('dash.ratingNote', { max: info.maxRating, rank: info.maxRank || '' })
              : t('dash.noRatedContests')}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t('dash.rank')}</div>
          <div className="stat-value">
            {board ? (board.rank ? <span className="num-ltr">#{board.rank}</span> : '—') : '…'}
            {board && board.rank && <span className="unit">{t('dash.rankOf', { total: board.total })}</span>}
          </div>
          <div className="stat-note">
            {board
              ? board.optedOut
                ? t('dash.rankHidden')
                : board.rank
                  ? <Link to="/leaderboard">{t('dash.rankView')}</Link>
                  : board.verified === false
                    ? <Link to="/verify">{t('dash.rankUnverified')}</Link>
                    : t('dash.rankNeedsContest')
              : t('common.loading')}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t('dash.upsolveRate')}</div>
          <div className="stat-value">{upsolveRate}%</div>
          <div className="stat-note">
            {upsolve ? t('dash.upsolveRateNote', { total: upsolve.total }) : t('common.loading')}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{t('dash.contests')}</div>
          <div className="stat-value">{profile.contestsCount}</div>
          <div className="stat-note">
            {profile.lastContest && (
              <span className={profile.lastContest.change >= 0 ? 'good' : ''}>
                {t('dash.lastChange', {
                  change: `${profile.lastContest.change >= 0 ? '+' : ''}${profile.lastContest.change}`,
                })}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="spacer" />

      <div className="grid-3-1">
        <div>
          <div className="panel">
            <div className="panel-kicker">{t('dash.schedule')}</div>
            <h3>{t('dash.upcoming')}</h3>
            {upcoming.length === 0 && <p className="muted-text">{t('dash.noUpcoming')}</p>}
            {upcoming.map((c) => (
              <div className="contest-row" key={c.id}>
                <div className="name">
                  <a href={c.url} target="_blank" rel="noreferrer">{c.name}</a>
                  <span className="badge gold">Codeforces &middot; Rated</span>
                </div>
                <div className="when">
                  {new Date(c.startTimeSeconds * 1000).toLocaleString(locale, {
                    weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                  {' '}&middot; {t('dash.duration', { d: fmtDuration(c.durationSeconds) })}
                </div>
              </div>
            ))}
          </div>

          <div className="spacer" />

          <div className="panel">
            <div className="panel-kicker">{t('dash.log')}</div>
            <h3>{t('dash.recent')}</h3>
            <table className="table cards">
              <thead>
                <tr>
                  <th>{t('dash.colWhen')}</th>
                  <th>{t('dash.colProblem')}</th>
                  <th>{t('dash.colVerdict')}</th>
                  <th>{t('dash.colExec')}</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((a) => (
                  <tr key={a.id}>
                    <td data-label={t('dash.colWhen')} className="cell-muted">
                      {fmtDateTime(a.timeSeconds)}
                    </td>
                    <td data-label={t('dash.colProblem')}>
                      <span className="problem-name">
                        <a href={a.url} target="_blank" rel="noreferrer">{a.problem}</a>
                      </span>
                    </td>
                    <td data-label={t('dash.colVerdict')}><Verdict v={a.verdict} raw={a.verdictRaw} /></td>
                    <td data-label={t('dash.colExec')} className="cell-mono">
                      {a.timeMs}ms &middot; {Math.round((a.memoryBytes / (1024 * 1024)) * 10) / 10}MB
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="panel">
            <div className="panel-kicker">{t('dash.weekly')}</div>
            <h3>{t('dash.coverage')}</h3>
            {coverage.length === 0 && <p className="muted-text">{t('dash.noCoverage')}</p>}
            {coverage.map((c) => (
              <div className="coverage-row" key={c.topic}>
                <div className="label">
                  <span>{lang === 'ar' && c.tag ? t(`topic.${c.tag}`) : c.topic}</span>
                  <span>{c.pct}%</span>
                </div>
                <div className="progress">
                  <div style={{ width: `${c.pct}%` }} />
                </div>
              </div>
            ))}
            <div className="link-row">
              <Link to="/roadmap">{t('dash.roadmapLink')}</Link>
            </div>
          </div>

          <div className="spacer" />

          <div className="panel">
            <div className="panel-kicker">{t('dash.deficit')}</div>
            <h3>{t('dash.queue')}</h3>
            <p className="muted-text small">
              {upsolve
                ? t('dash.queueBody', { pending: upsolve.pending, inProgress: upsolve.inProgress })
                : t('common.loading')}
            </p>
            <Link className="btn small" to="/upsolving">{t('dash.queueCta')}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
