import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { useI18n } from '../i18n.jsx';
import { useStoredUser } from '../useStoredUser.js';
import StartHere from '../components/StartHere.jsx';

const PAGE_SIZE = 6;

export default function Upsolving() {
  const { t, lang } = useI18n();
  const user = useStoredUser();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('all');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!user?.handle) return;
    api(`/api/cf/upsolving/${encodeURIComponent(user.handle)}?lang=${lang}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [user?.handle, lang]);

  const allTags = useMemo(() => {
    if (!data) return [];
    const s = new Set();
    data.queue.forEach((q) => q.tags.forEach((x) => s.add(x)));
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
    return <div className="page"><div className="error-box">{t('ups.loadError')}: {error}</div></div>;
  }
  if (!data) return <div className="page"><div className="loading">{t('common.loading')}</div></div>;

  return (
    <div className="page">
      <div className="page-kicker">{t('ups.kicker')}</div>
      <div className="page-head">
        <div>
          <h1 className="page-title">{t('ups.title')}</h1>
          <p className="page-sub">{t('ups.sub')}</p>
        </div>
        <div className="page-head-badge">
          <span className="badge gold">{t('ups.deficit', { total: data.total })}</span>
        </div>
      </div>

      {data.submissionsAnalyzed === 0 && (
        <>
          <StartHere
            handle={user?.handle}
            title={t('ups.startTitle')}
            message={t('ups.startBody', { handle: user?.handle || '' })}
          />
          <div className="spacer" />
        </>
      )}

      <div className="panel primary">
        <div className="filters">
          <input
            placeholder={t('ups.searchPh')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label={t('common.search')}
          />
          <select value={tag} onChange={(e) => { setTag(e.target.value); setPage(1); }} aria-label={t('ups.colTags')}>
            <option value="all">{t('ups.allTags')}</option>
            {allTags.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <div className="chip-row">
            <button className={`chip ${status === 'ALL' ? 'active' : ''}`} onClick={() => { setStatus('ALL'); setPage(1); }}>
              {t('ups.all', { n: data.total })}
            </button>
            <button className={`chip ${status === 'PENDING' ? 'active' : ''}`} onClick={() => { setStatus('PENDING'); setPage(1); }}>
              {t('ups.pending', { n: data.pending })}
            </button>
            <button className={`chip ${status === 'IN_PROGRESS' ? 'active' : ''}`} onClick={() => { setStatus('IN_PROGRESS'); setPage(1); }}>
              {t('ups.inProgress', { n: data.inProgress })}
            </button>
          </div>
        </div>

        <table className="table cards">
          <thead>
            <tr>
              <th className="col-index">#</th>
              <th>{t('ups.colProblem')}</th>
              <th>{t('ups.colContest')}</th>
              <th>{t('ups.colRating')}</th>
              <th>{t('ups.colTags')}</th>
              <th>{t('ups.colVerdict')}</th>
              <th>{t('ups.colAction')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item, i) => (
              <tr key={item.key}>
                <td data-label="#" className="cell-index">
                  {String((current - 1) * PAGE_SIZE + i + 1).padStart(2, '0')}
                </td>
                <td data-label={t('ups.colProblem')}>
                  <div className="problem-name">
                    <a href={item.url} target="_blank" rel="noreferrer">{item.name}</a>
                  </div>
                  {item.timeLimitMs && (
                    <div className="problem-limit">
                      {t('ups.limit', {
                        time: item.timeLimitMs / 1000,
                        mem: Math.round(item.memoryLimitBytes / (1024 * 1024)),
                      })}
                      {' '}&middot; {item.attempts === 1 ? t('ups.attempt', { n: item.attempts }) : t('ups.attempts', { n: item.attempts })}
                    </div>
                  )}
                </td>
                <td data-label={t('ups.colContest')} className="cell-muted">{item.contestName}</td>
                <td data-label={t('ups.colRating')} className="cell-mono">{item.rating ?? '—'}</td>
                <td data-label={t('ups.colTags')}>
                  {item.tags.slice(0, 2).map((x) => <span className="tag" key={x}>{x}</span>)}
                </td>
                <td data-label={t('ups.colVerdict')}>
                  <span className={`verdict ${item.lastVerdictRaw === 'OK' ? 'ok' : 'bad'}`}>
                    {item.lastVerdict}
                    {typeof item.passedTests === 'number' ? ` ${t('ups.testsPassed', { n: item.passedTests })}` : ''}
                  </span>
                </td>
                <td data-label={t('ups.colAction')}>
                  <a className="btn small" href={item.url} target="_blank" rel="noreferrer">{t('ups.cta')}</a>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr className="empty-row">
                <td colSpan={7}>
                  {data.total === 0
                    ? data.submissionsAnalyzed === 0
                      ? t('ups.emptyNoSubs')
                      : t('ups.emptyNoUnsolved')
                    : t('ups.emptyFiltered')}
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
