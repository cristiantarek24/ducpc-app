import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Leaderboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/leaderboard').then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) {
    return <div className="page"><div className="error-box">Could not load the leaderboard: {error}</div></div>;
  }
  if (!data) return <div className="page"><div className="loading">Loading leaderboard...</div></div>;

  return (
    <div className="page">
      <div className="page-kicker">Portal / Community</div>
      <h1 className="page-title">Community Leaderboard</h1>
      <p className="page-sub">
        Members of ICPC Damanhour ranked by live Codeforces rating.
        {data.me && data.me.rank && (
          <> You are <strong>#{data.me.rank}</strong> of {data.total}.</>
        )}
      </p>

      {data.optedOut && (
        <div className="error-box" style={{ marginBottom: 16 }}>
          You are hidden from the leaderboard. Turn it on from Profile to appear here.
        </div>
      )}

      <div className="panel">
        <div className="panel-kicker">{data.total} members &middot; {data.ratedCount} rated</div>
        <h3>Rankings</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Member</th>
              <th>Handle</th>
              <th>Rating</th>
              <th>Max</th>
            </tr>
          </thead>
          <tbody>
            {data.members.length === 0 && (
              <tr><td colSpan={5} style={{ color: 'var(--muted)' }}>No members yet.</td></tr>
            )}
            {data.members.map((m) => (
              <tr key={m.handle} style={m.isMe ? { background: 'var(--panel-2)' } : undefined}>
                <td style={{ fontFamily: 'var(--mono)' }}>{m.rank ? `#${m.rank}` : '-'}</td>
                <td>
                  {m.fullName}
                  {m.isMe && <span className="badge gold" style={{ marginLeft: 8 }}>You</span>}
                </td>
                <td>
                  <a href={`https://codeforces.com/profile/${encodeURIComponent(m.handle)}`} target="_blank" rel="noreferrer">
                    {m.handle}
                  </a>
                </td>
                <td style={{ fontFamily: 'var(--mono)' }}>
                  {m.rating ?? 'Unrated'}
                  {m.cfRank && <span style={{ color: 'var(--muted)', fontSize: 11, marginLeft: 6 }}>{m.cfRank}</span>}
                </td>
                <td style={{ fontFamily: 'var(--mono)', color: 'var(--muted)' }}>{m.maxRating ?? '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ color: 'var(--muted)', fontSize: 11, marginTop: 12 }}>
          Ratings come from the Codeforces API and refresh every 5 minutes. Members without a rated contest are listed last.
        </p>
      </div>
    </div>
  );
}
