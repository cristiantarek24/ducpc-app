import React, { useEffect, useState } from 'react';
import { api, getStoredUser } from '../api.js';

export default function Analysis() {
  const user = getStoredUser();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.handle) return;
    api(`/api/cf/analysis/${encodeURIComponent(user.handle)}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [user?.handle]);

  if (error) {
    return <div className="page"><div className="error-box">Could not load analysis: {error}</div></div>;
  }
  if (!data) return <div className="page"><div className="loading">Running submission diagnostics...</div></div>;

  const { stats } = data;

  return (
    <div className="page">
      <div className="page-kicker">ICPC Damanhour / Academic Evaluation / Submission Diagnostics</div>
      <h1 className="page-title">Performance Analysis</h1>
      <p className="page-sub">
        Automated diagnostics over your {stats.submissionsAnalyzed} most recent Codeforces submissions.
        Generated {new Date(data.generatedAt).toLocaleString('en-GB')}.
      </p>

      <div className="panel">
        <div className="panel-kicker">Executive Summary Report</div>
        <p style={{ marginTop: 8 }}>{data.summary}</p>
        <div className="grid-2" style={{ marginTop: 14 }}>
          <div className="stat-card">
            <div className="stat-label">First-Try AC Rate</div>
            <div className="stat-value" style={{ color: 'var(--green)' }}>{stats.firstTryAcRate}%</div>
            <div className="stat-note">Share of solved problems accepted on the first submission</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Acceptance Rate</div>
            <div className="stat-value" style={{ color: 'var(--gold)' }}>{stats.acSubmissionRate}%</div>
            <div className="stat-note">Accepted submissions out of all analyzed submissions</div>
          </div>
        </div>
      </div>

      <div className="spacer" />

      <div className="grid-2">
        <div className="panel">
          <div className="panel-kicker" style={{ color: 'var(--green)' }}>Demonstrated Strengths</div>
          {stats.strengths.length === 0 && (
            <p style={{ color: 'var(--muted)' }}>Not enough solved problems yet to identify strengths.</p>
          )}
          {stats.strengths.map((t) => (
            <div key={t.tag} style={{ borderBottom: '1px solid var(--border)', padding: '10px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong style={{ textTransform: 'capitalize' }}>{t.tag}</strong>
                <span className="badge green">{t.acRate}% solve rate</span>
              </div>
              <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 4 }}>
                {t.solved} solved out of {t.attempted} attempted problems tagged {t.tag}.
              </div>
            </div>
          ))}
        </div>

        <div className="panel">
          <div className="panel-kicker" style={{ color: 'var(--red)' }}>Identified Weaknesses</div>
          {stats.weaknesses.length === 0 && (
            <p style={{ color: 'var(--muted)' }}>Not enough attempts yet to identify weaknesses.</p>
          )}
          {stats.weaknesses.map((t) => (
            <div key={t.tag} style={{ borderBottom: '1px solid var(--border)', padding: '10px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong style={{ textTransform: 'capitalize' }}>{t.tag}</strong>
                <span className="badge red">{t.acRate}% solve rate</span>
              </div>
              <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 4 }}>
                Only {t.solved} solved out of {t.attempted} attempted problems tagged {t.tag}.
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="spacer" />

      <div className="panel">
        <div className="panel-kicker">Practical Recommendations</div>
        <div className="grid-2" style={{ marginTop: 10 }}>
          {data.recommendations.map((r) => (
            <div className="rec-card" key={r.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="rec-id">{r.id} / {r.title}</span>
                <span className="rec-id" style={{ color: 'var(--muted)' }}>{r.focus}</span>
              </div>
              <p>{r.body}</p>
              <div className="rec-meta">{r.meta}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 16, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button className="btn ghost small" onClick={() => window.print()}>Export Report (Print / PDF)</button>
        </div>
      </div>
    </div>
  );
}
