import { jsonBody, portalFetch } from './client'
import type {
  AdminContext,
  InvitationAcceptance,
  PortalContext,
  PortalPermissions,
  PortalSession,
  PublicInvitation,
} from './types'

export function getAdminContext(options: { identityToken?: string } = {}) {
  return portalFetch<AdminContext>('/admin/context', options)
}

export function getPortalSession() {
  return portalFetch<PortalSession>('/auth/session')
}

export function createPortalSession(
  identityToken: string,
  organizationId: string,
  rememberMe: boolean,
) {
  return portalFetch<PortalSession>('/auth/session', {
    method: 'POST',
    identityToken,
    ...jsonBody({
      organization_id: organizationId,
      portal_host: null,
      remember_me: rememberMe,
    }),
  })
}

export function deletePortalSession() {
  return portalFetch<void>('/auth/session', { method: 'DELETE' })
}

export function stepUpPortalSession(identityToken: string) {
  return portalFetch<PortalSession>('/auth/session/step-up', {
    method: 'POST',
    identityToken,
    ...jsonBody({ identity_token: identityToken }),
  })
}

export function getPortalContext(options: {
  organizationId?: string | null
  identityToken?: string
} = {}) {
  return portalFetch<PortalContext>('/auth/context', options)
}

export function getPortalPermissions(organizationId: string) {
  return portalFetch<PortalPermissions>('/auth/permissions', { organizationId })
}

export function switchPortalContext(organizationId: string) {
  return portalFetch<PortalContext>('/auth/context/switch', {
    method: 'POST',
    organizationId,
    ...jsonBody({ organization_id: organizationId, portal_host: null }),
  })
}

export function requestPasswordReset(email: string) {
  return portalFetch<{ accepted: boolean }>('/auth/password/reset-link', {
    method: 'POST',
    ...jsonBody({ email }),
  })
}

export function inspectInvitation(invitationToken: string) {
  return portalFetch<PublicInvitation>(
    `/public/invitations/${encodeURIComponent(invitationToken)}`,
  )
}

export function acceptInvitation(invitationToken: string, identityToken: string) {
  return portalFetch<InvitationAcceptance>(
    `/public/invitations/${encodeURIComponent(invitationToken)}/accept`,
    { method: 'POST', identityToken },
  )
}

// ── Self-serve signup and onboarding ────────────────────────────────────────

export type OnboardingState = {
  has_workspace: boolean
  needs_onboarding: boolean
  organization_id: string | null
  email_verified: boolean
}

export type OnboardingCatalog = {
  industries: Array<{ key: string; name: string; vertical: string }>
  agent_packs: Array<{ key: string; name: string; description: string }>
}

export type SelfServeWorkspace = {
  organization_id: string
  organization_slug: string
  membership_id: string
  role: string
}

export type SelfServeWorkspaceInput = {
  company_name: string
  business_email?: string | null
  industry: string
  skill_pack_key: string
  services: string[]
  notes?: string | null
}

export function getOnboardingCatalog() {
  return portalFetch<OnboardingCatalog>('/onboarding/catalog')
}

export function getOnboardingState() {
  return portalFetch<OnboardingState>('/onboarding/state')
}

export function createWorkspace(input: SelfServeWorkspaceInput) {
  return portalFetch<SelfServeWorkspace>('/onboarding/workspaces', {
    method: 'POST',
    ...jsonBody(input),
  })
}
