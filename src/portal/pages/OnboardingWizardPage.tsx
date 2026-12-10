import { ArrowLeft, ArrowRight, Check, CheckCircle, Sparkle } from '@phosphor-icons/react'
import { useQuery } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { isPortalApiError } from '../../api/client'
import { createWorkspace, getOnboardingCatalog } from '../../api/resources'
import { usePortalAuth } from '../../auth/AuthProvider'
import { PortalError, PortalLoading } from '../components/PortalState'

const serviceSuggestions = [
  'Customer enquiries',
  'Bookings and reservations',
  'Order and delivery status',
  'Follow-up and reminders',
  'Payments and invoices',
  'Technical support',
  'WhatsApp and social messages',
]

const steps = [
  { n: '01', title: 'Your business', sub: 'Name, industry and contact' },
  { n: '02', title: 'Your agent', sub: 'What it mainly does on a call' },
  { n: '03', title: 'Go live', sub: 'What it handles, then create' },
]

export function OnboardingWizardPage() {
  const { status, firebaseUser, completeOnboarding } = usePortalAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [companyName, setCompanyName] = useState('')
  const [industry, setIndustry] = useState('')
  const [skillPackKey, setSkillPackKey] = useState('customer_support')
  const [services, setServices] = useState<string[]>([])
  const [businessEmail, setBusinessEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [needsVerification, setNeedsVerification] = useState(false)

  const catalogQuery = useQuery({
    queryKey: ['onboarding-catalog'],
    queryFn: async () => (await getOnboardingCatalog()).data,
    enabled: Boolean(firebaseUser),
    retry: false,
  })

  if (status === 'authenticated') return <Navigate to="/portal" replace />
  if (status !== 'loading' && !firebaseUser) return <Navigate to="/portal/signup" replace />
  if (catalogQuery.isLoading) return <PortalLoading label="Preparing your setup" />
  if (catalogQuery.error) {
    return <div className="portal-auth-page"><PortalError error={catalogQuery.error} onRetry={() => void catalogQuery.refetch()} /></div>
  }
  const catalog = catalogQuery.data
  if (!catalog) return null

  const industryName = catalog.industries.find((item) => item.key === industry)?.name
  const packName = catalog.agent_packs.find((pack) => pack.key === skillPackKey)?.name
  const canContinue = step === 1 ? Boolean(companyName.trim() && industry) : true

  const toggleService = (value: string) =>
    setServices((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    )

  const goNext = () => {
    if (!canContinue) return
    setError(null)
    setStep((current) => Math.min(3, current + 1))
  }
  const goBack = () => {
    setError(null)
    setStep((current) => Math.max(1, current - 1))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step < 3) {
      goNext()
      return
    }
    setSubmitting(true)
    setError(null)
    setNeedsVerification(false)
    try {
      const { data } = await createWorkspace({
        company_name: companyName.trim(),
        business_email: businessEmail.trim() || null,
        industry,
        skill_pack_key: skillPackKey,
        services,
        notes: notes.trim() || null,
      })
      await completeOnboarding(data.organization_id)
      navigate('/portal', { replace: true })
    } catch (caught) {
      if (isPortalApiError(caught)) {
        if (caught.problem.code === 'EMAIL_VERIFICATION_REQUIRED') {
          setNeedsVerification(true)
          setError('Verify your email address before creating your workspace.')
        } else if (caught.problem.code === 'WORKSPACE_ALREADY_EXISTS') {
          navigate('/portal', { replace: true })
          return
        } else {
          setError(caught.problem.detail || 'Your workspace could not be created.')
        }
      } else {
        setError(caught instanceof Error ? caught.message : 'Your workspace could not be created.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function recheckVerification() {
    if (!firebaseUser) return
    await firebaseUser.reload()
    await firebaseUser.getIdToken(true)
    if (firebaseUser.emailVerified) {
      setNeedsVerification(false)
      setError(null)
    } else {
      setError('Your email is still not verified. Click the link in the email, then try again.')
    }
  }

  return (
    <div className="portal-auth-page portal-request-page">
      <Link className="portal-auth-brand" to="/">
        <img src="/brand-mark.png" alt="" />
        Lumicoria
      </Link>
      <section className="portal-auth-panel">
        <div className="portal-auth-copy">
          <span className="portal-auth-kicker">Set up your workspace</span>
          <h1>Your workspace, ready in a minute.</h1>
          <p>Three quick steps. We provision it the moment you finish, with free trial credit to start, and you can change any of this later.</p>

          <div className="portal-request-steps" aria-label="Setup steps">
            {steps.map((item, index) => {
              const position = index + 1
              const state = step === position ? ' is-active' : step > position ? ' is-done' : ''
              return (
                <div className={`portal-request-step${state}`} key={item.n}>
                  <span>{step > position ? <Check weight="bold" /> : item.n}</span>
                  <div><strong>{item.title}</strong><small>{item.sub}</small></div>
                </div>
              )
            })}
          </div>

          <div className="onboarding-summary" aria-hidden="true">
            <div><span>Company</span><strong>{companyName.trim() || 'Not set yet'}</strong></div>
            <div><span>Industry</span><strong>{industryName || 'Not set yet'}</strong></div>
            <div><span>Agent</span><strong>{packName || 'Customer Support'}</strong></div>
          </div>
        </div>

        <div className="portal-auth-form-wrap portal-request-form-wrap">
          <div className="portal-auth-form-head">
            <Sparkle aria-hidden="true" weight="duotone" />
            <div>
              <span className="portal-form-eyebrow">Workspace setup · Step {step} of 3</span>
              <h2>{step === 1 ? 'Tell us about your business' : step === 2 ? 'Choose your agent' : 'What should it handle?'}</h2>
              <p>{step === 1 ? 'The basics we need to spin up your desk.' : step === 2 ? 'Pick the job it does best. You can change it anytime.' : 'Optional, but it helps us tune your setup.'}</p>
            </div>
          </div>

          {error && (
            <div className="portal-form-error" role="alert">
              <span>{error}</span>
              {needsVerification && (
                <button type="button" className="portal-auth-switch" onClick={() => void recheckVerification()}>
                  I've verified my email — recheck
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="portal-form">
            {step === 1 && (
              <fieldset>
                <label>
                  Company name
                  <input
                    required
                    autoFocus
                    placeholder="e.g. Harbour Lodge"
                    autoComplete="organization"
                    value={companyName}
                    onChange={(event) => setCompanyName(event.target.value)}
                  />
                </label>
                <label>
                  Industry
                  <select required value={industry} onChange={(event) => setIndustry(event.target.value)}>
                    <option value="" disabled>Select your industry</option>
                    {catalog.industries.map((item) => (
                      <option key={item.key} value={item.key}>{item.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Business email
                  <span className="portal-field-hint">Optional. Where your customers reach you.</span>
                  <input
                    type="email"
                    placeholder="hello@company.com"
                    value={businessEmail}
                    onChange={(event) => setBusinessEmail(event.target.value)}
                  />
                </label>
              </fieldset>
            )}

            {step === 2 && (
              <div className="onboarding-pack-grid">
                {catalog.agent_packs.map((pack) => {
                  const selected = skillPackKey === pack.key
                  return (
                    <label className={`onboarding-pack-card${selected ? ' is-selected' : ''}`} key={pack.key}>
                      <input
                        type="radio"
                        name="agent-pack"
                        checked={selected}
                        onChange={() => setSkillPackKey(pack.key)}
                      />
                      <span className="onboarding-pack-check" aria-hidden="true">{selected && <Check weight="bold" />}</span>
                      <strong>{pack.name}</strong>
                      <small>{pack.description}</small>
                    </label>
                  )
                })}
              </div>
            )}

            {step === 3 && (
              <>
                <div className="onboarding-field-block">
                  <span className="onboarding-field-label">What should it help with?</span>
                  <span className="portal-field-hint">Select all that apply.</span>
                  <div className="onboarding-chips">
                    {serviceSuggestions.map((service) => {
                      const on = services.includes(service)
                      return (
                        <label className={`onboarding-chip${on ? ' is-on' : ''}`} key={service}>
                          <input type="checkbox" checked={on} onChange={() => toggleService(service)} />
                          {on && <Check weight="bold" />}
                          {service}
                        </label>
                      )
                    })}
                  </div>
                </div>
                <label>
                  Anything else?
                  <span className="portal-field-hint">Optional.</span>
                  <textarea
                    rows={3}
                    placeholder="Tell us anything that helps us set up your workspace."
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                  />
                </label>
              </>
            )}

            <div className="onboarding-nav">
              {step > 1 && (
                <button type="button" className="portal-ghost-button" onClick={goBack}>
                  <ArrowLeft aria-hidden="true" weight="bold" /> Back
                </button>
              )}
              {step < 3 ? (
                <button type="button" className="portal-primary-button" disabled={!canContinue} onClick={goNext}>
                  Continue <ArrowRight aria-hidden="true" weight="bold" />
                </button>
              ) : (
                <button className="portal-primary-button" type="submit" disabled={submitting}>
                  {submitting ? 'Creating your workspace…' : 'Create workspace and start'}
                  {!submitting && <ArrowRight aria-hidden="true" weight="bold" />}
                </button>
              )}
            </div>
          </form>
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
