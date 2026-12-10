import { ArrowRight, CheckCircle, Sparkle } from '@phosphor-icons/react'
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

export function OnboardingWizardPage() {
  const { status, firebaseUser, completeOnboarding } = usePortalAuth()
  const navigate = useNavigate()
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

  const toggleService = (value: string) =>
    setServices((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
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
          <h1>Tell us about your business.</h1>
          <p>Pick your industry and the agent that fits how you work. Your workspace is provisioned straight away, with a free trial credit to start.</p>
          <div className="portal-auth-assurances">
            <span><CheckCircle weight="fill" /> Live immediately, no approval</span>
            <span><CheckCircle weight="fill" /> Change anything later</span>
            <span><CheckCircle weight="fill" /> Your data stays isolated</span>
          </div>
        </div>

        <div className="portal-auth-form-wrap portal-request-form-wrap">
          <div className="portal-auth-form-head">
            <Sparkle aria-hidden="true" weight="duotone" />
            <div>
              <span className="portal-form-eyebrow">Workspace setup</span>
              <h2>Create your workspace</h2>
              <p>This takes about a minute.</p>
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
            <fieldset>
              <label>
                Company name
                <input
                  required
                  placeholder="e.g. Harbour Lodge"
                  autoComplete="organization"
                  value={companyName}
                  onChange={(event) => setCompanyName(event.target.value)}
                />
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
              <label>
                Industry
                <select required value={industry} onChange={(event) => setIndustry(event.target.value)}>
                  <option value="" disabled>Select your industry</option>
                  {catalog.industries.map((item) => (
                    <option key={item.key} value={item.key}>{item.name}</option>
                  ))}
                </select>
              </label>
            </fieldset>

            <fieldset>
              <legend>Choose your agent</legend>
              <span className="portal-field-hint">What should your voice agent mainly do? You can change this later.</span>
              <div className="portal-use-case-grid">
                {catalog.agent_packs.map((pack) => (
                  <label className="portal-checkbox-card" key={pack.key}>
                    <input
                      type="radio"
                      name="agent-pack"
                      checked={skillPackKey === pack.key}
                      onChange={() => setSkillPackKey(pack.key)}
                    />
                    <span><strong>{pack.name}</strong><small>{pack.description}</small></span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>What should it help with?</legend>
              <span className="portal-field-hint">Select all that apply.</span>
              <div className="portal-use-case-grid">
                {serviceSuggestions.map((service) => (
                  <label className="portal-checkbox-card" key={service}>
                    <input
                      type="checkbox"
                      checked={services.includes(service)}
                      onChange={() => toggleService(service)}
                    />
                    <span><strong>{service}</strong></span>
                  </label>
                ))}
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
            </fieldset>

            <button className="portal-primary-button" type="submit" disabled={submitting}>
              {submitting ? 'Creating your workspace…' : 'Create workspace and start'}
              {!submitting && <ArrowRight aria-hidden="true" weight="bold" />}
            </button>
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
