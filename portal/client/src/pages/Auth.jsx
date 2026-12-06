import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, saveSession } from '../api.js';

export default function Auth() {
  const navigate = useNavigate();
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

  // Live Codeforces handle verification while typing (sign-up only)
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
          setCfState({ status: 'fail', error: r.error });
        }
      } catch (e) {
        setCfState({ status: 'fail', error: e.message });
      }
    }, 500);
    return () => clearTimeout(debounce.current);
  }, [handle, mode]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (mode === 'signup') {
      if (password !== confirm) {
        setError('Passcodes do not match');
        return;
      }
      if (cfState.status !== 'ok') {
        setError('The Codeforces handle must be verified before creating the account');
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
      navigate('/');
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
        <div className="auth-logo"><span>ICPC</span></div>
        <div className="auth-kicker">ICPC Damanhour Competitive Programming Portal</div>
        <h2 className="auth-title">Academic Roster &amp; Codeforces Gateway</h2>
        <p className="auth-sub">
          Training portal for collegiate algorithm athletes: internal standings, upsolving
          queues, and Codeforces synchronization.
        </p>

        <div className="auth-tabs">
          <button className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setError(''); }}>
            New Registration
          </button>
          <button className={mode === 'signin' ? 'active' : ''} onClick={() => { setMode('signin'); setError(''); }}>
            Account Login
          </button>
        </div>

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={submit}>
          {mode === 'signup' && (
            <div className="field">
              <label>Athlete Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" required />
            </div>
          )}

          <div className="field">
            <label>University Academic Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@sci.dmu.edu.eg" required />
            {mode === 'signup' && <div className="hint">Use your institutional email if you have one.</div>}
          </div>

          {mode === 'signup' ? (
            <div className="form-row">
              <div className="field">
                <label>Security Passcode</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
              </div>
              <div className="field">
                <label>Confirm Passcode</label>
                <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={8} required />
              </div>
            </div>
          ) : (
            <div className="field">
              <label>Security Passcode</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
          )}

          {mode === 'signup' && (
            <div className="field">
              <label>Codeforces Handle *</label>
              <input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="e.g. Ahmed_DMU" required />
              {cfState.status === 'checking' && <div className="cf-status checking">Checking handle against Codeforces API...</div>}
              {cfState.status === 'ok' && (
                <div className="cf-status ok">
                  Verified: {cfState.handle}
                  {cfState.rating != null && ` (rating ${cfState.rating}${cfState.rank ? `, ${cfState.rank}` : ''})`}
                  . Submissions and rating will sync automatically.
                </div>
              )}
              {cfState.status === 'fail' && <div className="cf-status fail">{cfState.error}</div>}
            </div>
          )}

          <button className="btn" style={{ width: '100%' }} disabled={busy} type="submit">
            {busy ? 'Please wait...' : mode === 'signup' ? 'Create Account & Connect' : 'Sign In'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'signup' ? (
            <>Already registered in the roster? <button onClick={() => setMode('signin')}>Sign In</button></>
          ) : (
            <>New to the roster? <button onClick={() => setMode('signup')}>Create an account</button></>
          )}
        </div>

        <div className="auth-foot">
          <span>Codeforces public API v2</span>
          <span>Damanhour Univ. ICPC Comm.</span>
        </div>
      </div>
    </div>
  );
}
