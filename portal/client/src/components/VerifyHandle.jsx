import React, { useEffect, useState } from 'react';
import { api, updateStoredUser } from '../api.js';
import { useI18n } from '../i18n.jsx';
import { useStoredUser } from '../useStoredUser.js';

// The handle-ownership panel. It is the same component on the verification page
// (where a fresh account lands) and on the profile page (where it stays until
// the member gets round to it), so the steps are only written once.
//
// Four states, all reachable on purpose:
//   idle     nothing started, or the member gave up / the code expired
//   pending  a code is waiting to be found on Codeforces
//   verified the handle is proven
//   (the "not found yet" answer is a notice on top of pending, because the code
//    is still valid and the member just needs to save their profile)
export default function VerifyHandle({ compact = false }) {
  const { t, locale } = useI18n();
  const user = useStoredUser();
  const [state, setState] = useState(user?.handleVerified ? 'verified' : 'idle');
  const [token, setToken] = useState(null);
  const [expiresAt, setExpiresAt] = useState(null);
  const [notice, setNotice] = useState(null);
  const [seen, setSeen] = useState(null);
  const [busy, setBusy] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [keyBusy, setKeyBusy] = useState(false);

  // A code that was started earlier is still valid: show it again instead of
  // making the member fetch a new one after a reload.
  useEffect(() => {
    if (user?.handleVerified) {
      setState('verified');
      return;
    }
    if (user?.verifyToken) {
      setToken(user.verifyToken);
      setExpiresAt(user.verifyTokenExpires);
      setState('pending');
    }
  }, [user?.handleVerified, user?.verifyToken, user?.verifyTokenExpires]);

  async function start() {
    setBusy(true);
    setNotice(null);
    setSeen(null);
    try {
      const r = await api('/api/verify/start', { method: 'POST' });
      if (r.alreadyVerified) {
        updateStoredUser(r.user);
        setState('verified');
        return;
      }
      setToken(r.token);
      setExpiresAt(r.expiresAt);
      setState('pending');
      if (r.user) updateStoredUser(r.user);
    } catch (e) {
      setNotice({ kind: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function check() {
    setBusy(true);
    setNotice(null);
    try {
      const r = await api('/api/verify/check', { method: 'POST' });
      if (r.verified) {
        if (r.user) updateStoredUser(r.user);
        setState('verified');
        setSeen(null);
      } else {
        setSeen({ firstName: r.firstName, lastName: r.lastName, organization: r.organization });
        setNotice({ kind: 'info', text: t('verify.notFoundBody') });
      }
    } catch (e) {
      if (e.code === 'TOKEN_EXPIRED' || e.code === 'NO_TOKEN') {
        if (e.body?.user) updateStoredUser(e.body.user);
        setState('idle');
        setToken(null);
        setExpiresAt(null);
        setNotice({ kind: 'error', text: t('verify.expired') });
      } else {
        setNotice({ kind: 'error', text: e.message });
      }
    } finally {
      setBusy(false);
    }
  }

  // The key and the secret live in component state only until the request
  // returns; both are cleared whatever the answer was. The server does not
  // store them either.
  async function verifyWithKey() {
    setNotice(null);
    if (!apiKey.trim() || !apiSecret.trim()) {
      setNotice({ kind: 'error', text: t('verify.keyNeedBoth') });
      return;
    }
    setKeyBusy(true);
    try {
      const r = await api('/api/verify/api-key', {
        method: 'POST',
        body: JSON.stringify({ key: apiKey.trim(), secret: apiSecret.trim() }),
      });
      if (r.user) updateStoredUser(r.user);
      setState('verified');
    } catch (e) {
      const text =
        e.code === 'NO_SUBMISSIONS' ? t('verify.keyNoSubs')
        : e.code === 'KEY_MISMATCH' ? t('verify.keyMismatch')
        : e.code === 'KEY_REQUIRED' ? t('verify.keyNeedBoth')
        : e.code === 'CF_ERROR' ? t('verify.keyFailed')
        : e.message;
      setNotice({ kind: 'error', text });
    } finally {
      setApiKey('');
      setApiSecret('');
      setKeyBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    try {
      const r = await api('/api/verify/cancel', { method: 'POST' });
      if (r.user) updateStoredUser(r.user);
      setState('idle');
      setToken(null);
      setExpiresAt(null);
      setSeen(null);
      setNotice({ kind: 'info', text: t('verify.cancelled') });
    } catch (e) {
      setNotice({ kind: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  }

  const expiresLabel = expiresAt
    ? new Date(expiresAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
    : '';

  if (state === 'verified') {
    return (
      <div className={`verify-panel verified ${compact ? 'compact' : ''}`}>
        <div className="verify-state">
          <span className="badge green">{t('verify.stateVerified')}</span>
        </div>
        <h3>{t('verify.doneTitle')}</h3>
        <p>{t('verify.doneBody', { handle: user?.handle || '' })}</p>
        {user?.verifyMethod && (
          <p className="muted-text small">
            {user.verifyMethod === 'api_key' ? t('verify.methodKey') : t('verify.methodToken')}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`verify-panel ${compact ? 'compact' : ''}`}>
      <div className="verify-state">
        <span className="badge gold">
          {state === 'pending' ? t('verify.statePending') : t('verify.stateUnverified')}
        </span>
      </div>
      <h3>{t('verify.keyTitle')}</h3>
      <p>{t('verify.keyBody')}</p>
      <ol className="verify-steps">
        <li>{t('verify.keyStep1')}</li>
        <li>{t('verify.keyStep2')}</li>
        <li>{t('verify.keyStep3')}</li>
      </ol>

      {notice && (
        <div className={notice.kind === 'error' ? 'error-box' : 'notice-box'}>{notice.text}</div>
      )}

      <div className="verify-key-form">
        <label>
          {t('verify.keyLabel')}
          <input
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            dir="ltr"
          />
        </label>
        <label>
          {t('verify.secretLabel')}
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={apiSecret}
            onChange={(e) => setApiSecret(e.target.value)}
            dir="ltr"
          />
        </label>
        <p className="muted-text small tight">{t('verify.keyNotSaved')}</p>
        <div className="verify-actions">
          <a className="btn ghost" href="https://codeforces.com/settings/api" target="_blank" rel="noreferrer">
            {t('verify.keyOpen')}
          </a>
          <button className="btn" type="button" onClick={verifyWithKey} disabled={keyBusy || busy}>
            {keyBusy ? t('verify.keyChecking') : t('verify.keyCta')}
          </button>
        </div>
      </div>

      <hr className="verify-divider" />
      <h3>{t('verify.orTitle')}</h3>
      <p>{t('verify.orBody')}</p>
      <p>{t('verify.startBody')}</p>

      {seen && (
        <p className="verify-seen">
          {t('verify.notFoundSeen', {
            first: seen.firstName || '—',
            org: seen.organization || '—',
          })}
        </p>
      )}

      {state === 'idle' && (
        <button className="btn" onClick={start} disabled={busy}>
          {busy ? t('verify.starting') : t('verify.startCta')}
        </button>
      )}

      {state === 'pending' && (
        <>
          <div className="verify-code">
            <div className="verify-code-label">{t('verify.codeLabel')}</div>
            <code>{token}</code>
            {expiresLabel && (
              <div className="verify-code-expires">
                {t('verify.codeExpires', { time: expiresLabel })}
              </div>
            )}
          </div>
          <ol className="verify-steps">
            <li>{t('verify.step1')}</li>
            <li>{t('verify.step2')}</li>
            <li>{t('verify.step3')}</li>
          </ol>
          <div className="verify-actions">
            <a
              className="btn ghost"
              href={`https://codeforces.com/profile/${encodeURIComponent(user?.handle || '')}`}
              target="_blank"
              rel="noreferrer"
            >
              {t('verify.openProfile')}
            </a>
            <button className="btn" onClick={check} disabled={busy}>
              {busy ? t('verify.checking') : t('verify.checkCta')}
            </button>
            <button className="btn link" onClick={cancel} disabled={busy}>
              {t('verify.cancelCta')}
            </button>
          </div>
        </>
      )}

      <p className="verify-why">
        <strong>{t('verify.whyTitle')}</strong> {t('verify.whyBody')}
      </p>
    </div>
  );
}
