import React, { useEffect, useState } from 'react';
import { api, getStoredUser, updateStoredUser } from '../api.js';

export default function Profile() {
  const stored = getStoredUser();
  const [profile, setProfile] = useState(null);
  const [prefs, setPrefs] = useState(stored?.prefs || {});
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!stored?.handle) return;
    api(`/api/cf/profile/${encodeURIComponent(stored.handle)}`)
      .then(setProfile)
      .catch((e) => setError(e.message));
  }, [stored?.handle]);

  async function savePrefs() {
    setSaved('');
    try {
      const r = await api('/api/me/prefs', { method: 'PUT', body: JSON.stringify(prefs) });
      updateStoredUser(r.user);
      setSaved('Preferences saved.');
    } catch (e) {
      setSaved(`Save failed: ${e.message}`);
    }
  }

  if (error) {
    return <div className="page"><div className="error-box">Could not load profile: {error}</div></div>;
  }
  if (!profile) return <div className="page"><div className="loading">Loading member profile...</div></div>;

  const info = profile.info;

  return (
    <div className="page">
      <div className="page-kicker">Academic Roster / Contestant Registry</div>
      <h1 className="page-title">Member Profile</h1>
      <p className="page-sub">Account details, competitive programming handles, and notification rules.</p>

      <div className="grid-3-1">
        <div className="panel" style={{ gridColumn: 'auto' }}>
          <div className="panel-kicker">Community Credential</div>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 16 }}>
            {info.avatar && <img className="avatar-lg" src={info.avatar} alt="Codeforces avatar" />}
            <div>
              <div style={{ fontSize: 17, fontWeight: 700 }}>{stored.fullName}</div>
              <div style={{ color: 'var(--muted)', fontSize: 12 }}>{stored.email}</div>
              <div style={{ marginTop: 6 }}>
                <span className="badge green">Roster: Verified Active</span>
              </div>
            </div>
          </div>

          <div className="panel-kicker" style={{ marginTop: 10 }}>Online Judge Handles</div>
          <div className="contest-row">
            <div className="name">
              <span>
                Codeforces <span className="badge gold">Primary Judge</span>
              </span>
              <span className="badge green">Connected</span>
            </div>
            <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 6 }}>
              <a href={`https://codeforces.com/profile/${info.handle}`} target="_blank" rel="noreferrer">
                {info.handle}
              </a>
              {' '}&middot; rating {info.rating ?? 'unrated'}{info.rank ? ` (${info.rank})` : ''}
              {' '}&middot; max {info.maxRating ?? '-'}{info.maxRank ? ` (${info.maxRank})` : ''}
            </div>
            <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 2 }}>
              {profile.solvedCount} problems solved &middot; {profile.contestsCount} rated contests
            </div>
          </div>
        </div>

        <div>
          <div className="panel">
            <div className="panel-kicker">Basic Information</div>
            <h3>Account</h3>
            <div className="kv" style={{ marginTop: 10 }}>
              <div>
                <div className="k">Full Legal Name</div>
                <div className="v">{stored.fullName}</div>
              </div>
              <div>
                <div className="k">Account Email</div>
                <div className="v">{stored.email}</div>
              </div>
              <div>
                <div className="k">Codeforces Handle</div>
                <div className="v">{info.handle}</div>
              </div>
              <div>
                <div className="k">Member Since</div>
                <div className="v">{new Date(stored.createdAt).toLocaleDateString('en-GB')}</div>
              </div>
              {info.organization && (
                <div>
                  <div className="k">Organization (Codeforces)</div>
                  <div className="v">{info.organization}</div>
                </div>
              )}
              {profile.lastContest && (
                <div>
                  <div className="k">Last Rated Contest</div>
                  <div className="v" style={{ fontSize: 12 }}>
                    {profile.lastContest.contestName} (rank {profile.lastContest.rank},{' '}
                    {profile.lastContest.change >= 0 ? '+' : ''}{profile.lastContest.change})
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="spacer" />

          <div className="panel">
            <div className="panel-kicker">Contest Notifications &amp; Standing Rules</div>
            <h3>Preferences</h3>
            <div style={{ marginTop: 10 }}>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={!!prefs.contestReminders}
                  onChange={(e) => setPrefs({ ...prefs, contestReminders: e.target.checked })}
                />
                <span>
                  <span className="t">Receive reminder notifications for weekly mock contests</span>
                  <div className="d">Contest room details are shared before the scheduled start.</div>
                </span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={!!prefs.includeInLeaderboard}
                  onChange={(e) => setPrefs({ ...prefs, includeInLeaderboard: e.target.checked })}
                />
                <span>
                  <span className="t">Include my submission statistics in the community leaderboard</span>
                  <div className="d">Displays rating changes and solved counts on the community scoreboard.</div>
                </span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={!!prefs.emailEditorials}
                  onChange={(e) => setPrefs({ ...prefs, emailEditorials: e.target.checked })}
                />
                <span>
                  <span className="t">Receive email editorials for unsolved practice problems</span>
                  <div className="d">Automated tutorial digest for problems marked for upsolving.</div>
                </span>
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, alignItems: 'center' }}>
              {saved && <span style={{ color: 'var(--muted)', fontSize: 12 }}>{saved}</span>}
              <button className="btn small" onClick={savePrefs}>Save Changes</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
