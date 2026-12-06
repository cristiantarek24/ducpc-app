import React, { useEffect, useMemo, useState } from 'react';
import { api, getStoredUser } from '../api.js';

const PAGE_SIZE = 6;

export default function Upsolving() {
  const user = getStoredUser();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('all');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!user?.handle) return;
    api(`/api/cf/upsolving/${encodeURIComponent(user.handle)}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [user?.handle]);

  const allTags = useMemo(() => {
    if (!data) return [];
    const s = new Set();
    data.queue.forEach((q) => q.tags.forEach((t) => s.add(t)));
    return [...s].sort();
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.queue.filter((item) => {
      if (status !== 'ALL' && item.status !== status) return false;
      if (tag !== 'all' && !item.tags.includes(tag)) return false;
      if (q && !`${item.name} ${item.contest} ${item.tags.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data, search, tag, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  if (error) {
    return <div className="page"><div className="error-box">Could not load the queue: {error}</div></div>;
  }
  if (!data) return <div className="page"><div className="loading">Building deficit tracker...</div></div>;

  return (
    <div className="page">
      <div className="page-kicker">Algorithmic Deficit Tracker</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 className="page-title">Upsolving Queue</h1>
          <p className="page-sub">
            Problems you attempted on Codeforces but never accepted. Clearing these is the fastest way to gain rating.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <span className="badge gold">Deficit: {data.total} unsolved</span>
        </div>
      </div>

      <div className="panel">
        <div className="filters">
          <input
            placeholder="Search problem, contest, or tags..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          <select value={tag} onChange={(e) => { setTag(e.target.value); setPage(1); }}>
            <option value="all">All Tags</option>
            {allTags.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <div className="chip-row">
            <button className={`chip ${status === 'ALL' ? 'active' : ''}`} onClick={() => { setStatus('ALL'); setPage(1); }}>
              All ({data.total})
            </button>
            <button className={`chip ${status === 'PENDING' ? 'active' : ''}`} onClick={() => { setStatus('PENDING'); setPage(1); }}>
              Pending ({data.pending})
            </button>
            <button className={`chip ${status === 'IN_PROGRESS' ? 'active' : ''}`} onClick={() => { setStatus('IN_PROGRESS'); setPage(1); }}>
              In Progress ({data.inProgress})
            </button>
          </div>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Problem Name</th>
              <th>Contest</th>
              <th>Rating</th>
              <th>Tags</th>
              <th>Last Verdict</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item, i) => (
              <tr key={item.key}>
                <td style={{ color: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 11 }}>
                  {String((current - 1) * PAGE_SIZE + i + 1).padStart(2, '0')}
                </td>
                <td>
                  <div className="problem-name">
                    <a href={item.url} target="_blank" rel="noreferrer">{item.name}</a>
                  </div>
                  {item.timeLimitMs && (
                    <div className="problem-limit">
                      LIMIT: {item.timeLimitMs / 1000}s / {Math.round(item.memoryLimitBytes / (1024 * 1024))}MB
                      {' '}&middot; {item.attempts} attempt{item.attempts === 1 ? '' : 's'}
                    </div>
                  )}
                </td>
                <td style={{ color: 'var(--muted)', fontSize: 12 }}>{item.contestName}</td>
                <td style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{item.rating ?? '-'}</td>
                <td>
                  {item.tags.slice(0, 2).map((t) => <span className="tag" key={t}>{t}</span>)}
                </td>
                <td>
                  <span className={`verdict ${item.lastVerdictRaw === 'OK' ? 'ok' : 'bad'}`}>
                    {item.lastVerdict}{typeof item.passedTests === 'number' ? ` (${item.passedTests} tests passed)` : ''}
                  </span>
                </td>
                <td>
                  <a className="btn small" href={item.url} target="_blank" rel="noreferrer">Upsolve</a>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 30 }}>
                  {data.total === 0
                    ? 'No unsolved attempted problems found in your recent submissions. Impressive.'
                    : 'No problems match these filters.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {pages > 1 && (
          <div className="pager">
            {Array.from({ length: pages }, (_, i) => (
              <button key={i} className={current === i + 1 ? 'active' : ''} onClick={() => setPage(i + 1)}>
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
