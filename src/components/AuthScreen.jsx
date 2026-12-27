import { useState } from 'react'
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth'
import { auth } from '../lib/firebase.js'

const MESSAGES = {
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-not-found': 'Email or password is incorrect.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/email-already-in-use': 'An account with this email already exists. Try signing in.',
  'auth/weak-password': 'Use at least 6 characters for your password.',
  'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
  'auth/popup-closed-by-user': 'Google sign-in was closed before it finished.',
  'auth/network-request-failed': 'Network error. Check your connection.',
  'auth/operation-not-allowed': 'This sign-in method is turned off. Use Google, or turn on Email/Password in Firebase (Authentication → Sign-in method).',
  'auth/configuration-not-found': 'Sign-in is not set up in Firebase yet (Authentication → Get started).',
  'auth/unauthorized-domain': 'This website address is not allowed to sign in. Add it in Firebase (Authentication → Settings → Authorized domains).',
}

function message(err) {
  console.error('Sign-in failed', err)
  return MESSAGES[err?.code] || 'Something went wrong. Please try again.'
}

export default function AuthScreen() {
  const [mode, setMode] = useState('signin') // signin | signup | reset
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function run(fn) {
    setBusy(true)
    setError('')
    setInfo('')
    try {
      await fn()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  function submit(ev) {
    ev.preventDefault()
    if (mode === 'signin') {
      run(() => signInWithEmailAndPassword(auth, email.trim(), password))
    } else if (mode === 'signup') {
      run(async () => {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() })
      })
    } else {
      run(async () => {
        await sendPasswordResetEmail(auth, email.trim())
        setInfo('If an account exists for that email, a reset link is on its way.')
      })
    }
  }

  const title = { signin: 'Sign in', signup: 'Create your account', reset: 'Reset password' }[mode]
  const switchTo = (m) => {
    setMode(m)
    setError('')
    setInfo('')
  }

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <div className="brand auth-brand">
          <span className="logo" aria-hidden="true">
            ◎
          </span>
          <span className="auth-app-name">Cash Tracker</span>
        </div>
        <h1 className="auth-title">{title}</h1>

        {mode !== 'reset' && (
          <>
            <button
              type="button"
              className="btn ghost google"
              disabled={busy}
              onClick={() => run(() => signInWithPopup(auth, new GoogleAuthProvider()))}
            >
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
              </svg>
              Continue with Google
            </button>
            <div className="divider">
              <span>or</span>
            </div>
          </>
        )}

        <form onSubmit={submit} className="auth-form" noValidate>
          {mode === 'signup' && (
            <label className="field">
              <span>Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>
          {mode !== 'reset' && (
            <label className="field">
              <span className="field-label-row">
                Password
                {mode === 'signin' && (
                  <button type="button" className="btn link small" onClick={() => switchTo('reset')}>
                    Forgot password?
                  </button>
                )}
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required
                minLength={6}
              />
            </label>
          )}

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {info && (
            <p className="form-info" role="status">
              {info}
            </p>
          )}

          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'signin' ? (
            <>
              New here?{' '}
              <button type="button" className="btn link" onClick={() => switchTo('signup')}>
                Create an account
              </button>
            </>
          ) : (
            <>
              {mode === 'signup' ? 'Already have an account?' : 'Remembered it?'}{' '}
              <button type="button" className="btn link" onClick={() => switchTo('signin')}>
                Sign in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  )
}
