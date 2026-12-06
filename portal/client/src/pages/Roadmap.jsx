import React, { useEffect, useMemo, useState } from 'react';
import { api, getStoredUser } from '../api.js';

const STATUS_BADGE = {
  COMPLETED: <span className="badge green">Completed</span>,
  IN_PROGRESS: <span className="badge gold">In Progress</span>,
  UPCOMING: <span className="badge">Upcoming</span>,
};

export default function Roadmap() {
  const user = getStoredUser();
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
    return <div className="page"><div className="error-box">Could not load the roadmap: {error}</div></div>;
  }
  if (!data) return <div className="page"><div className="loading">Loading curriculum...</div></div>;

  return (
    <div className="page">
      <div className="page-kicker">Curriculum Specification / Cycle 2024-2025</div>
      <h1 className="page-title">Training Roadmap</h1>
      <p className="page-sub">
        Structured 16-week curriculum. Progress is computed live from your Codeforces solved set:
        {' '}<strong style={{ color: 'var(--text)' }}>{data.totalSolved} / {data.totalProblems}</strong> roadmap problems solved.
      </p>

      <div className="phase-tabs">
        <button className={phase === 'all' ? 'active' : ''} onClick={() => setPhase('all')}>All Weeks</button>
        {data.phases.map((p) => (
          <button key={p.id} className={phase === p.id ? 'active' : ''} onClick={() => setPhase(p.id)}>
            {p.label} (Weeks {p.weeks[0]}-{p.weeks[1]})
            {data.weeks.some((w) => w.phase === p.id && w.week === data.currentWeek) && (
              <span className="current-tag">CURRENT</span>
            )}
          </button>
        ))}
      </div>

      <div className="grid-3-1">
        <div>
          {weeks.map((w) => (
            <div className={`week-card ${w.week === data.currentWeek ? 'current' : ''}`} key={w.week}>
              <div className="week-head">
                <span className="wnum">WEEK {String(w.week).padStart(2, '0')}</span>
                {STATUS_BADGE[w.status]}
                <h3>{w.title}</h3>
                <span style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 10, whiteSpace: 'nowrap' }}>
                  {w.totalCount > 0 ? `${w.solvedCount} / ${w.totalCount} Problems Solved` : 'Simulation week'}
                </span>
              </div>
              <p style={{ color: 'var(--muted)', fontSize: 12, margin: '4px 0 12px' }}>{w.description}</p>

              {w.totalCount > 0 && (
                <div className="progress" style={{ marginBottom: 12 }}>
                  <div style={{ width: `${Math.round((w.solvedCount / w.totalCount) * 100)}%` }} />
                </div>
              )}

              {w.problems.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {w.problems.map((p) => (
                    <a
                      key={p.key}
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`badge ${p.solved ? 'green' : ''}`}
                      title={`${p.name} (${p.rating})`}
                    >
                      {p.solved ? '\u2713 ' : ''}{p.contestId}{p.index} &middot; {p.rating}
                    </a>
                  ))}
                </div>
              )}

              <div className="week-meta">
                <span>Reading: {w.reading.join(' + ')}</span>
              </div>
            </div>
          ))}
        </div>

        <div>
          <div className="panel">
            <div className="panel-kicker">Resource Archive</div>
            <h3>Official References</h3>
            {[
              ['CP Handbook (Antti Laaksonen)', 'https://cses.fi/book/book.pdf'],
              ['CP-Algorithms', 'https://cp-algorithms.com/'],
              ['CSES Problem Set', 'https://cses.fi/problemset/'],
              ['Codeforces Catalog by Rating', 'https://codeforces.com/problemset'],
            ].map(([label, url]) => (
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
            <div className="panel-kicker">Weekly Protocol Rules</div>
            <ol style={{ color: 'var(--muted)', fontSize: 12, paddingLeft: 18 }}>
              <li style={{ marginBottom: 8 }}>Upsolving is required for every assigned sheet before advancing.</li>
              <li style={{ marginBottom: 8 }}>Submissions should compile cleanly with strict flags (-O2 -Wall).</li>
              <li>Join the weekly editorial discussion to review unsolved problems.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
