import { ArrowRight, CheckCircle, EnvelopeSimple, Eye, EyeSlash, UserPlus } from '@phosphor-icons/react'
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from 'firebase/auth'
import { type FormEvent, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { isFirebaseConfigured, portalAuth } from '../../auth/firebase'
import { usePortalAuth } from '../../auth/AuthProvider'

export function SignupPage() {
  const { status, firebaseUser } = usePortalAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [verificationSent, setVerificationSent] = useState(false)
  const [checking, setChecking] = useState(false)

  if (status === 'authenticated') return <Navigate to="/portal" replace />
  if (status === 'needs-onboarding') return <Navigate to="/portal/onboarding/new" replace />

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!portalAuth) return
    setSubmitting(true)
    setError(null)
    try {
      const credential = await createUserWithEmailAndPassword(portalAuth, email, password)
      await sendEmailVerification(credential.user)
      setVerificationSent(true)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Your account could not be created.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleContinue() {
    if (!firebaseUser) {
      setError('Sign in again to continue.')
      return
    }
    setChecking(true)
    setError(null)
    try {
      await firebaseUser.reload()
      await firebaseUser.getIdToken(true)
      if (firebaseUser.emailVerified) {
        navigate('/portal/onboarding/new', { replace: true })
        return
      }
      setError('Your email is not verified yet. Click the link in the email, then try again.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'We could not confirm your verification.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="portal-auth-page">
      <Link className="portal-auth-brand" to="/">
        <img src="/brand-mark.png" alt="" />
        Lumicoria
      </Link>
      <section className="portal-auth-panel">
        <div className="portal-auth-copy">
          <span className="portal-auth-kicker">Create your account</span>
          <h1>Set up your workspace in minutes.</h1>
          <p>Create an account, verify your email, tell us about your business, and your workspace is ready to use. No approval required.</p>
          <div className="portal-request-steps" aria-label="Signup steps">
            <div className={`portal-request-step${verificationSent ? '' : ' is-active'}`}><span>01</span><div><strong>Create your account</strong><small>Use the email you want to sign in with.</small></div></div>
            <div className={`portal-request-step${verificationSent ? ' is-active' : ''}`}><span>02</span><div><strong>Verify your email</strong><small>Click the link we send you.</small></div></div>
            <div className="portal-request-step"><span>03</span><div><strong>Onboard and go live</strong><small>Pick your industry and agent, start using it.</small></div></div>
          </div>
          <div className="portal-auth-assurances">
            <span><CheckCircle weight="fill" /> Instant, self-serve setup</span>
            <span><CheckCircle weight="fill" /> Your own isolated workspace</span>
            <span><CheckCircle weight="fill" /> Free trial credit included</span>
          </div>
        </div>

        <div className="portal-auth-form-wrap">
          <div className="portal-auth-form-head">
            {verificationSent ? <EnvelopeSimple aria-hidden="true" weight="duotone" /> : <UserPlus aria-hidden="true" weight="duotone" />}
            <div>
              <h2>{verificationSent ? 'Verify your email' : 'Create your account'}</h2>
              <p>{verificationSent ? 'We sent a verification link to your inbox.' : 'It only takes a minute to get started.'}</p>
            </div>
          </div>

          {!isFirebaseConfigured && (
            <div className="portal-config-notice" role="status">
              Identity configuration is not present in this frontend environment. Add the Firebase web variables before enabling sign-up.
            </div>
          )}

          {error && (
            <div className="portal-form-error" role="alert">
              <strong>Something needs attention</strong>
              <span>{error}</span>
            </div>
          )}

          {verificationSent ? (
            <>
              <div className="portal-success-notice" role="status">
                Verification email sent to <strong>{email}</strong>. Open it and click the link, then continue.
              </div>
              <button className="portal-primary-button" type="button" onClick={() => void handleContinue()} disabled={checking}>
                {checking ? 'Checking…' : "I've verified — continue"}
                {!checking && <ArrowRight aria-hidden="true" weight="bold" />}
              </button>
            </>
          ) : (
            <form onSubmit={handleCreate}>
              <label>
                Work email
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              <label className="portal-password-field">
                Password
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  className="portal-password-toggle"
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeSlash aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </label>
              <button className="portal-primary-button" type="submit" disabled={!isFirebaseConfigured || submitting}>
                {submitting ? 'Creating account…' : 'Create account'}
                {!submitting && <ArrowRight aria-hidden="true" weight="bold" />}
              </button>
            </form>
          )}

          <p className="portal-auth-help">Already have an account? <Link to="/portal/login">Sign in</Link></p>
        </div>
      </section>
      <footer className="portal-auth-footer">
        <span>© 2026 Lumicoria Inc.</span>
        <a href="/privacy">Privacy</a>
        <a href="/security">Security</a>
      </footer>
    </div>
  )
}
