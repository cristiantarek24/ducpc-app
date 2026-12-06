import React, { useEffect, useRef, useState } from 'react';
import { api, getToken, updateStoredUser } from '../api.js';
import { useI18n } from '../i18n.jsx';
import { useStoredUser } from '../useStoredUser.js';
import VerifyHandle from '../components/VerifyHandle.jsx';
import Avatar, { userAvatarSrc } from '../components/Avatar.jsx';

const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const AVATAR_MAX = 2 * 1024 * 1024;

export default function Profile() {
  const { t, locale } = useI18n();
  const stored = useStoredUser();
  const [profile, setProfile] = useState(null);
  const [prefs, setPrefs] = useState(stored?.prefs || {});
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const [avatarMsg, setAvatarMsg] = useState(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const fileRef = useRef(null);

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
      setSaved(t('profile.prefsSaved'));
    } catch (e) {
      setSaved(t('profile.prefsFailed', { error: e.message }));
    }
  }

  async function onPickFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = ''; // picking the same file twice must still fire onChange
    if (!file) return;
    setAvatarMsg(null);
    if (!AVATAR_TYPES.includes(file.type)) {
      setAvatarMsg({ kind: 'err', text: t('avatar.badType') });
      return;
    }
    if (file.size > AVATAR_MAX) {
      setAvatarMsg({ kind: 'err', text: t('avatar.tooBig') });
      return;
    }
    setAvatarBusy(true);
    try {
      const res = await fetch('/api/me/avatar', {
        method: 'PUT',
        headers: { 'Content-Type': file.type, Authorization: `Bearer ${getToken()}` },
        body: file,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      updateStoredUser(data.user);
      setAvatarMsg({ kind: 'ok', text: t('avatar.saved') });
    } catch (err) {
      setAvatarMsg({ kind: 'err', text: t('avatar.failed', { error: err.message }) });
    } finally {
      setAvatarBusy(false);
    }
  }

  async function removeAvatar() {
    setAvatarMsg(null);
    setAvatarBusy(true);
    try {
      const data = await api('/api/me/avatar', { method: 'DELETE' });
      updateStoredUser(data.user);
      setAvatarMsg({ kind: 'ok', text: t('avatar.removed') });
    } catch (err) {
      setAvatarMsg({ kind: 'err', text: t('avatar.failed', { error: err.message }) });
    } finally {
      setAvatarBusy(false);
    }
  }

  if (error) {
    return <div className="page"><div className="error-box">{t('profile.loadError')}: {error}</div></div>;
  }
  if (!profile) return <div className="page"><div className="loading">{t('common.loading')}</div></div>;

  const info = profile.info;
  const verified = stored?.handleVerified;

  return (
    <div className="page">
      <div className="page-kicker">{t('profile.kicker')}</div>
      <h1 className="page-title">{t('profile.title')}</h1>
      <p className="page-sub">{t('profile.sub')}</p>

      <div className="grid-3-1">
        <div className="panel primary">
          <div className="panel-kicker">{t('profile.credential')}</div>
          <div className="profile-head">
            <Avatar src={userAvatarSrc(stored)} name={stored.fullName} size="lg" />
            <div>
              <div className="profile-name">{stored.fullName}</div>
              <div className="profile-email">{stored.email}</div>
              <div className="profile-badges">
                <span className="badge green">{t('profile.linked')}</span>
                <span className={`badge ${verified ? 'green' : 'gold'}`}>
                  {verified ? t('common.verified') : t('common.unverified')}
                </span>
              </div>
            </div>
          </div>

          <div className="panel-kicker section-gap">{t('avatar.title')}</div>
          <div className="avatar-controls">
            <p className="avatar-note">{t('avatar.sub')}</p>
            <div className="row">
              <button className="btn small" type="button" disabled={avatarBusy} onClick={() => fileRef.current && fileRef.current.click()}>
                {avatarBusy ? t('avatar.uploading') : stored.hasAvatar ? t('avatar.replace') : t('avatar.upload')}
              </button>
              {stored.hasAvatar && (
                <button className="btn ghost small" type="button" disabled={avatarBusy} onClick={removeAvatar}>
                  {t('avatar.remove')}
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={onPickFile} />
            </div>
            {avatarMsg && <p className={`avatar-msg ${avatarMsg.kind}`}>{avatarMsg.text}</p>}
          </div>

          <div className="panel-kicker section-gap">{t('profile.handleKicker')}</div>
          <div className="contest-row">
            <div className="name">
              <span>
                Codeforces <span className="badge gold">{t('profile.primaryPlatform')}</span>
              </span>
              <span className="badge green">{t('profile.connected')}</span>
            </div>
            <div className="muted-text small tight">
              <a href={`https://codeforces.com/profile/${info.handle}`} target="_blank" rel="noreferrer">
                {info.handle}
              </a>
              {' '}&middot; {t('profile.ratingLine', {
                rating: info.rating ?? '—',
                rank: info.rank ? ` (${info.rank})` : '',
                max: info.maxRating ?? '—',
                maxRank: info.maxRank ? ` (${info.maxRank})` : '',
              })}
            </div>
            <div className="muted-text small">
              {t('profile.solvedLine', { solved: profile.solvedCount, contests: profile.contestsCount })}
            </div>
          </div>

          <div className="panel-kicker section-gap">{t('profile.verification')}</div>
          <p className="muted-text small tight">{t('profile.verificationSub')}</p>
          <VerifyHandle compact />
        </div>

        <div>
          <div className="panel">
            <div className="panel-kicker">{t('profile.basic')}</div>
            <h3>{t('profile.account')}</h3>
            <div className="kv">
              <div>
                <div className="k">{t('profile.fullName')}</div>
                <div className="v">{stored.fullName}</div>
              </div>
              <div>
                <div className="k">{t('profile.email')}</div>
                <div className="v">{stored.email}</div>
              </div>
              <div>
                <div className="k">{t('profile.handle')}</div>
                <div className="v">{info.handle}</div>
              </div>
              <div>
                <div className="k">{t('profile.since')}</div>
                <div className="v">{new Date(stored.createdAt).toLocaleDateString(locale)}</div>
              </div>
              {info.organization && (
                <div>
                  <div className="k">{t('profile.org')}</div>
                  <div className="v">{info.organization}</div>
                </div>
              )}
              {profile.lastContest && (
                <div>
                  <div className="k">{t('profile.lastContest')}</div>
                  <div className="v small">
                    {profile.lastContest.contestName} (rank {profile.lastContest.rank},{' '}
                    {profile.lastContest.change >= 0 ? '+' : ''}{profile.lastContest.change})
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="spacer" />

          <div className="panel">
            <div className="panel-kicker">{t('profile.prefsKicker')}</div>
            <h3>{t('profile.prefs')}</h3>
            <div>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={!!prefs.contestReminders}
                  onChange={(e) => setPrefs({ ...prefs, contestReminders: e.target.checked })}
                />
                <span>
                  <span className="t">{t('profile.pref1')}</span>
                  <div className="d">{t('profile.pref1d')}</div>
                </span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={!!prefs.includeInLeaderboard}
                  onChange={(e) => setPrefs({ ...prefs, includeInLeaderboard: e.target.checked })}
                />
                <span>
                  <span className="t">{t('profile.pref2')}</span>
                  <div className="d">{t('profile.pref2d')}</div>
                </span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={!!prefs.emailEditorials}
                  onChange={(e) => setPrefs({ ...prefs, emailEditorials: e.target.checked })}
                />
                <span>
                  <span className="t">{t('profile.pref3')}</span>
                  <div className="d">{t('profile.pref3d')}</div>
                </span>
              </label>
            </div>
            <div className="form-actions">
              {saved && <span className="form-notice">{saved}</span>}
              <button className="btn small" onClick={savePrefs}>{t('common.save')}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
