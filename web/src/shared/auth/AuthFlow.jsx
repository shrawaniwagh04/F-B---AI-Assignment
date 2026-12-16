// Phone + one-time-code login and sign-up (IAM-T-17; screens IAM-S01, S02, S03; IAM-WF-01, WF-03).
//   S01 phone entry → "Send code"            POST /auth/otp
//   S02 code entry, resend after 30 s        (login) POST /auth/login
//   S03 sign-up name, after the code         (sign-up) POST /auth/signup
// Sign-up is for the Customer app only (subscribers sign themselves up; staff are created by ops, Q-37).
// After login the user goes to their role's area.

import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { APPS, displayPhone } from './apps.js';
import { deviceId } from './device.js';

const RESEND_AFTER_S = 30; // IAM design 8, IAM-S02

export function AuthFlow({ initialApp = 'CUSTOMER', initialMode = 'login' }) {
  const { signIn } = useAuth();
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
  const [step, setStep] = useState('phone'); // 'phone' | 'code' | 'name'
  const [app, setApp] = useState(initialApp);
  const [phone, setPhone] = useState('');
  const [challengeId, setChallengeId] = useState(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const signup = mode === 'signup';

  function switchMode(next) {
    setMode(next);
    setStep('phone');
    setError(null);
    setCode('');
    if (next === 'signup') setApp('CUSTOMER');
  }

  async function run(fn) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  const sendCode = () =>
    run(async () => {
      const res = await api.post('/auth/otp', { phone, purpose: signup ? 'SIGNUP' : 'LOGIN', app: signup ? 'CUSTOMER' : app });
      setChallengeId(res.challengeId);
      setCode('');
      setStep('code');
      setResendIn(RESEND_AFTER_S);
    });

  const submitCode = () => {
    if (signup) {
      setError(null);
      setStep('name');
      return undefined;
    }
    return run(async () => {
      const res = await api.post('/auth/login', { challengeId, code, app, deviceId: deviceId() });
      signIn(res.token, res.user);
    });
  };

  const submitSignup = () =>
    run(async () => {
      try {
        const res = await api.post('/auth/signup', { challengeId, code, name, deviceId: deviceId() });
        signIn(res.token, res.user);
      } catch (err) {
        // A wrong or expired code is found only now: go back to the code screen.
        if (err.status === 401) setStep('code');
        throw err;
      }
    });

  const onSubmit = (fn) => (e) => {
    e.preventDefault();
    if (!busy) void fn();
  };

  return (
    <div className="card stack">
      <h1>{signup ? 'Create your account' : 'Log in'}</h1>

      {step === 'phone' && (
        <form className="stack" onSubmit={onSubmit(sendCode)}>
          {!signup && (
            <label className="field">
              <span>App</span>
              <select value={app} onChange={(e) => setApp(e.target.value)}>
                {APPS.map((a) => (
                  <option key={a.app} value={a.app}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="field">
            <span>Mobile number</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="98000 00000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              autoFocus
            />
          </label>
          <button type="submit" className="primary" disabled={busy || !phone.trim()}>
            Send code
          </button>
        </form>
      )}

      {step === 'code' && (
        <form className="stack" onSubmit={onSubmit(submitCode)}>
          <p className="muted small">
            We sent a 6-digit code to {displayPhone(phone)}.{' '}
            <button type="button" className="link" onClick={() => setStep('phone')}>
              Change number
            </button>
          </p>
          <label className="field">
            <span>Code</span>
            <input
              className="code-input"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              autoFocus
            />
          </label>
          <button type="submit" className="primary" disabled={busy || code.length !== 6}>
            {signup ? 'Continue' : 'Log in'}
          </button>
          <p className="small">
            {resendIn > 0 ? (
              <span className="muted">You can ask for a new code in {resendIn} s</span>
            ) : (
              <button type="button" className="link" onClick={() => void sendCode()} disabled={busy}>
                Send a new code
              </button>
            )}
          </p>
        </form>
      )}

      {step === 'name' && (
        <form className="stack" onSubmit={onSubmit(submitSignup)}>
          <label className="field">
            <span>Your name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required autoFocus />
          </label>
          <button type="submit" className="primary" disabled={busy || !name.trim()}>
            Create account
          </button>
        </form>
      )}

      {error && (
        <p className="error" role="alert">
          {error.message}
          {error.code === 'DUPLICATE' && signup && (
            <>
              {' '}
              <button type="button" className="link" onClick={() => switchMode('login')}>
                Log in instead
              </button>
            </>
          )}
        </p>
      )}

      <p className="small muted">
        {signup ? (
          <>
            Already have an account?{' '}
            <button type="button" className="link" onClick={() => switchMode('login')}>
              Log in
            </button>
          </>
        ) : (
          <>
            New to Dabba?{' '}
            <button type="button" className="link" onClick={() => switchMode('signup')}>
              Sign up
            </button>
          </>
        )}
      </p>
    </div>
  );
}
