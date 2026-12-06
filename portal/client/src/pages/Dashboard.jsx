import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getStoredUser } from '../api.js';

function fmtDateTime(sec) {
  const d = new Date(sec * 1000);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === today.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' })}, ${time}`;
}

function fmtDuration(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function Verdict({ v, raw }) {
  const cls = raw === 'OK' ? 'ok' : raw === 'TESTING' ? 'warn' : 'bad';
  return <span className={`verdict ${cls}`}>{v}</span>;
}

export default function Dashboard() {
  const user = getStoredUser();
  const [profile, setProfile] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [activity, setActivity] = useState([]);
  const [coverage, setCoverage] = useState([]);
  const [upsolve, setUpsolve] = useState(null);
  const [board, setBoard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.handle) return;
    const h = encodeURIComponent(user.handle);
    Promise.all([
      api(`/api/cf/profile/${h}`),
      api(`/api/cf/upcoming`),
      api(`/api/cf/activity/${h}`),
      api(`/api/cf/topic-coverage/${h}`),
      api(`/api/cf/upsolving/${h}`),
    ])
      .then(([p, u, a, c, up]) => {
        setProfile(p);
        setUpcoming(u.contests || []);
        setActivity(a.activity || []);
        setCoverage(c.coverage || []);
        setUpsolve(up);
      })
      .catch((e) => setError(e.message));
  }, [user?.handle]);

  useEffect(() => {
    api('/api/leaderboard/me').then(setBoard).catch(() => {});
  }, []);

  if (error) {
    return (
      <div className="page">
        <div className="error-box">Could not load data from Codeforces: {error}</div>
      </div>
    );
  }
  if (!profile) return <div className="page"><div className="loading">Syncing with Codeforces...</div></div>;

  const info = profile.info;
  const upsolveRate = upsolve ? upsolve.upsolveRate : 0;

  return (
    <div className="page">
      <div className="page-kicker">Portal / Season Metrics Overview</div>
      <h1 className="page-title">Training Dashboard</h1>
      <p className="page-sub">ICPC Damanhour season preparation and metrics overview for {info.handle}.</p>

      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-label">Problems Solved</div>
          <div className="stat-value">{profile.solvedCount}</div>
          <div className="stat-note">Distinct problems accepted</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Contest Rating</div>
          <div className="stat-value">
            {info.rating ?? 'N/A'}
            {info.rank && <span className="unit">{info.rank.toUpperCase()}</span>}
          </div>
          <div className="stat-note">
            {info.maxRating ? `Max ${info.maxRating} (${info.maxRank || ''})` : 'No rated contests yet'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Community Rank</div>
          <div className="stat-value">
            {board ? (board.rank ? `#${board.rank}` : 'N/A') : '...'}
            {board && board.rank && <span className="unit">OF {board.total}</span>}
          </div>
          <div className="stat-note">
            {board
              ? board.optedOut
                ? 'Hidden from leaderboard'
                : board.rank
                  ? <Link to="/leaderboard">View leaderboard</Link>
                  : 'Needs a rated Codeforces contest'
              : 'Loading...'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Upsolve Rate</div>
          <div className="stat-value">{upsolveRate}%</div>
          <div className="stat-note">
            {upsolve ? `${upsolve.total} problems awaiting upsolve` : 'Computing...'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Rated Contests</div>
          <div className="stat-value">{profile.contestsCount}</div>
          <div className="stat-note">
            {profile.lastContest && (
              <span className={profile.lastContest.change >= 0 ? 'good' : ''}>
                Last: {profile.lastContest.change >= 0 ? '+' : ''}{profile.lastContest.change}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="spacer" />

      <div className="grid-3-1">
        <div>
          <div className="panel">
            <div className="panel-kicker">Schedule</div>
            <h3>Upcoming Codeforces Contests</h3>
            {upcoming.length === 0 && <p style={{ color: 'var(--muted)' }}>No upcoming contests announced.</p>}
            {upcoming.map((c) => (
              <div className="contest-row" key={c.id}>
                <div className="name">
                  <a href={c.url} target="_blank" rel="noreferrer">{c.name}</a>
                  <span className="badge gold">Codeforces &middot; Rated</span>
                </div>
                <div className="when">
                  {new Date(c.startTimeSeconds * 1000).toLocaleString('en-GB', {
                    weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                  {' '}&middot; Duration: {fmtDuration(c.durationSeconds)}
                </div>
              </div>
            ))}
          </div>

          <div className="spacer" />

          <div className="panel">
            <div className="panel-kicker">Log</div>
            <h3>Recent Practice Activity</h3>
            <table className="table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Problem</th>
                  <th>Verdict</th>
                  <th>Exec / Mem</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((a) => (
                  <tr key={a.id}>
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--muted)', fontSize: 12 }}>
                      {fmtDateTime(a.timeSeconds)}
                    </td>
                    <td>
                      <span className="problem-name">
                        <a href={a.url} target="_blank" rel="noreferrer">{a.problem}</a>
                      </span>
                    </td>
                    <td><Verdict v={a.verdict} raw={a.verdictRaw} /></td>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)' }}>
                      {a.timeMs}ms &middot; {Math.round(a.memoryBytes / (1024 * 1024) * 10) / 10}MB
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="panel">
            <div className="panel-kicker">Weekly Goal</div>
            <h3>Topic Coverage</h3>
            {coverage.length === 0 && <p style={{ color: 'var(--muted)' }}>Not enough submissions yet.</p>}
            {coverage.map((c) => (
              <div className="coverage-row" key={c.topic}>
                <div className="label">
                  <span>{c.topic}</span>
                  <span>{c.pct}%</span>
                </div>
                <div className="progress"><div style={{ width: `${c.pct}%` }} /></div>
              </div>
            ))}
            <div style={{ marginTop: 14 }}>
              <Link to="/roadmap">View roadmap matrix &rarr;</Link>
            </div>
          </div>

          <div className="spacer" />

          <div className="panel">
            <div className="panel-kicker">Deficit Tracker</div>
            <h3>Upsolving Queue</h3>
            <p style={{ color: 'var(--muted)', fontSize: 12 }}>
              {upsolve ? (
                <>
                  <strong style={{ color: 'var(--text)' }}>{upsolve.pending}</strong> pending and{' '}
                  <strong style={{ color: 'var(--text)' }}>{upsolve.inProgress}</strong> in-progress problems
                  from your past attempts.
                </>
              ) : 'Computing...'}
            </p>
            <Link className="btn small" to="/upsolving">Open Upsolving Queue</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
