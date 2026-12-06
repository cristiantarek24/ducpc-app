import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, saveSession } from '../api.js';
import { useI18n } from '../i18n.jsx';

export default function Auth() {
  const navigate = useNavigate();
  const { t, lang, setLang } = useI18n();
  const [mode, setMode] = useState('signup'); // signup | signin
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [handle, setHandle] = useState('');
  const [cfState, setCfState] = useState({ status: 'idle' }); // idle|checking|ok|fail
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const debounce = useRef(null);

  // Live Codeforces handle check while typing (sign-up only). It answers one
  // question only: does this handle exist on Codeforces? Proving that it is
  // yours happens on the next screen, after the account exists.
  useEffect(() => {
    if (mode !== 'signup') return;
    if (!handle.trim()) {
      setCfState({ status: 'idle' });
      return;
    }
    setCfState({ status: 'checking' });
    clearTimeout(debounce.current);
    debounce.current = setTimeout(async () => {
      try {
        const r = await api(`/api/cf/check-handle?handle=${encodeURIComponent(handle.trim())}`);
        if (r.ok) {
          setCfState({ status: 'ok', rating: r.rating, rank: r.rank, handle: r.handle });
        } else {
          setCfState({ status: 'fail' });
        }
      } catch (e) {
        setCfState({ status: 'fail' });
      }
    }, 500);
    return () => clearTimeout(debounce.current);
  }, [handle, mode]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (mode === 'signup') {
      if (password !== confirm) {
        setError(t('auth.mismatch'));
        return;
      }
      if (cfState.status !== 'ok') {
        setError(t('auth.needHandle'));
        return;
      }
    }
    setBusy(true);
    try {
      const path = mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const body =
        mode === 'signup'
          ? { fullName, email, password, handle: handle.trim() }
          : { email, password };
      const r = await api(path, { method: 'POST', body: JSON.stringify(body) });
      saveSession(r.token, r.user);
      // A new account is unverified: the next stop is the one-minute proof that
      // the handle belongs to whoever just registered it.
      navigate(mode === 'signup' ? '/verify' : '/');
      window.location.reload();
    } catch (e2) {
      setError(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <button
          type="button"
          className="lang-switch auth-lang"
          onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          aria-label={t('common.language')}
        >
          {lang === 'ar' ? 'English' : 'العربية'}
        </button>

        <div className="auth-logo">
          <span>ICPC</span>
        </div>
        <div className="auth-kicker">{t('auth.kicker')}</div>
        <h2 className="auth-title">{t('auth.title')}</h2>
        <p className="auth-sub">{t('auth.sub')}</p>

        <div className="auth-tabs">
          <button
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => {
              setMode('signup');
              setError('');
            }}
          >
            {t('auth.tabSignup')}
          </button>
          <button
            className={mode === 'signin' ? 'active' : ''}
            onClick={() => {
              setMode('signin');
              setError('');
            }}
          >
            {t('auth.tabSignin')}
          </button>
        </div>

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={submit}>
          {mode === 'signup' && (
            <div className="field">
              <label>{t('auth.fullName')}</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('auth.fullNamePh')}
                autoComplete="name"
                required
              />
            </div>
          )}

          <div className="field">
            <label>{t('auth.email')}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPh')}
              autoComplete="email"
              required
            />
            {mode === 'signup' && <div className="hint">{t('auth.emailHint')}</div>}
          </div>

          {mode === 'signup' ? (
            <div className="form-row">
              <div className="field">
                <label>{t('auth.password')}</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </div>
              <div className="field">
                <label>{t('auth.confirm')}</label>
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>
          ) : (
            <div className="field">
              <label>{t('auth.password')}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
          )}

          {mode === 'signup' && (
            <div className="field">
              <label>
                {t('auth.handle')} *
              </label>
              <input
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder={t('auth.handlePh')}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                required
              />
              {cfState.status === 'checking' && (
                <div className="cf-status checking">{t('auth.checking')}</div>
              )}
              {cfState.status === 'ok' && (
                <div className="cf-status ok">
                  {t('auth.handleOk', { handle: cfState.handle })}
                  {cfState.rating != null &&
                    t('auth.handleOkRating', {
                      rating: cfState.rating,
                      rank: cfState.rank ? `, ${cfState.rank}` : '',
                    })}
                  {t('auth.handleOkTail')}
                </div>
              )}
              {cfState.status === 'fail' && (
                <div className="cf-status fail">{t('auth.handleFail')}</div>
              )}
              <div className="hint">{t('auth.handleNote')}</div>
            </div>
          )}

          <button className="btn btn-block" disabled={busy} type="submit">
            {busy
              ? t('auth.busy')
              : mode === 'signup'
                ? t('auth.submitSignup')
                : t('auth.submitSignin')}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'signup' ? (
            <>
              {t('auth.switchSignin')}{' '}
              <button onClick={() => setMode('signin')}>{t('auth.submitSignin')}</button>
            </>
          ) : (
            <>
              {t('auth.switchSignup')}{' '}
              <button onClick={() => setMode('signup')}>{t('auth.createAccount')}</button>
            </>
          )}
        </div>

        <div className="auth-foot">
          <span>{t('auth.footApi')}</span>
          <span>{t('auth.footComm')}</span>
        </div>
      </div>
    </div>
  );
}
