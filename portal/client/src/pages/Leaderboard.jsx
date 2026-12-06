import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useI18n } from '../i18n.jsx';
import Avatar from '../components/Avatar.jsx';

export default function Leaderboard() {
  const { t } = useI18n();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/leaderboard').then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) {
    return <div className="page"><div className="error-box">{t('board.loadError')}: {error}</div></div>;
  }
  if (!data) return <div className="page"><div className="loading">{t('common.loading')}</div></div>;

  const ranked = data.members.filter((m) => m.verified);
  const unverified = data.members.filter((m) => !m.verified);

  return (
    <div className="page">
      <div className="page-kicker">{t('board.kicker')}</div>
      <h1 className="page-title">{t('board.title')}</h1>
      <p className="page-sub">
        {t('board.sub')}
        {data.me && data.me.rank && (
          <> {t('board.youAre', { rank: data.me.rank, total: data.total })}</>
        )}
      </p>

      {data.optedOut && <div className="notice-box">{t('board.optedOut')}</div>}
      {!data.optedOut && data.me && data.me.verified === false && (
        <div className="notice-box">
          {t('board.needVerify')} <Link to="/verify">{t('nav.verify')}</Link>
        </div>
      )}

      <div className="panel primary">
        <div className="panel-kicker">
          {t('board.counts', { total: data.total, rated: data.ratedCount })}
        </div>
        <h3>{t('board.rankings')}</h3>
        <table className="table cards">
          <thead>
            <tr>
              <th className="col-index">{t('board.colRank')}</th>
              <th>{t('board.colMember')}</th>
              <th>{t('board.colHandle')}</th>
              <th>{t('board.colRating')}</th>
              <th>{t('board.colMax')}</th>
            </tr>
          </thead>
          <tbody>
            {ranked.length === 0 && (
              <tr className="empty-row">
                <td colSpan={5}>{t('board.empty')}</td>
              </tr>
            )}
            {ranked.map((m) => (
              <tr key={m.handle} className={m.isMe ? 'row-me' : undefined}>
                <td data-label={t('board.colRank')} className="cell-mono">
                  {m.rank ? <span className="num-ltr">#{m.rank}</span> : '—'}
                </td>
                <td data-label={t('board.colMember')}>
                  <span className="cell-member">
                    <Avatar src={m.avatarUrl} name={m.fullName} size="sm" />
                    <span>
                      {m.fullName}
                      {m.isMe && <span className="badge gold badge-inline">{t('common.you')}</span>}
                    </span>
                  </span>
                </td>
                <td data-label={t('board.colHandle')}>
                  <a href={`https://codeforces.com/profile/${encodeURIComponent(m.handle)}`} target="_blank" rel="noreferrer">
                    {m.handle}
                  </a>
                </td>
                <td data-label={t('board.colRating')} className="cell-mono">
                  {m.rating ?? '—'}
                  {m.cfRank && <span className="cell-rank">{m.cfRank}</span>}
                </td>
                <td data-label={t('board.colMax')} className="cell-mono cell-muted">{m.maxRating ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="table-foot">{t('board.foot')}</p>
      </div>

      {unverified.length > 0 && (
        <>
          <div className="spacer" />
          <div className="panel">
            <div className="panel-kicker">{t('board.unverifiedTitle')}</div>
            <p className="muted-text small tight">{t('board.unverifiedBody')}</p>
            <table className="table cards">
              <thead>
                <tr>
                  <th>{t('board.colMember')}</th>
                  <th>{t('board.colHandle')}</th>
                  <th>{t('board.colRating')}</th>
                  <th>{t('board.colStatus')}</th>
                </tr>
              </thead>
              <tbody>
                {unverified.map((m) => (
                  <tr key={m.handle} className={m.isMe ? 'row-me' : undefined}>
                    <td data-label={t('board.colMember')}>
                      <span className="cell-member">
                        <Avatar src={m.avatarUrl} name={m.fullName} size="sm" />
                        <span>
                          {m.fullName}
                          {m.isMe && <span className="badge gold badge-inline">{t('common.you')}</span>}
                        </span>
                      </span>
                    </td>
                    <td data-label={t('board.colHandle')}>
                      <a href={`https://codeforces.com/profile/${encodeURIComponent(m.handle)}`} target="_blank" rel="noreferrer">
                        {m.handle}
                      </a>
                    </td>
                    <td data-label={t('board.colRating')} className="cell-mono">{m.rating ?? '—'}</td>
                    <td data-label={t('board.colStatus')}>
                      <span className="badge">{t('board.unverifiedNote')}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
