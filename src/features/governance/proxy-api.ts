import { api } from '@/core/api/client';
import { uploadFile } from '@/features/files/api';

export type ProxyAuthorizationStatus =
  | 'draft' | 'submitted' | 'correction_requested' | 'reviewed'
  | 'approved' | 'rejected' | 'suspended' | 'revoked' | 'expired';

export interface ProxyAuthorizationEvent {
  readonly id: number;
  readonly event_type: string;
  readonly actor_id: number | null;
  readonly from_status: string | null;
  readonly to_status: string | null;
  readonly payload: string | Record<string, unknown> | null;
  readonly occurred_at: string;
}

export interface ProxyAuthorization {
  readonly id: number;
  readonly tenant_id: number;
  readonly shareholder_id: number;
  readonly representative_user_id: number | null;
  readonly representative_shareholder_id: number | null;
  readonly representative_name_am: string | null;
  readonly representative_name_en: string | null;
  readonly representative_contact: string | null;
  readonly reference_code: string;
  readonly authority_scope: 'general' | 'limited';
  readonly appointment_scope_type: 'meeting' | 'election' | null;
  readonly appointment_scope_id: number | null;
  readonly permitted_activities: readonly ('attend_meeting' | 'vote')[] | string | null;
  readonly restrictions: string | null;
  readonly effective_from: string;
  readonly effective_until: string | null;
  readonly submitted_at: string | null;
  readonly status: ProxyAuthorizationStatus;
  readonly identity_verification_status: 'pending' | 'verified' | 'failed';
  readonly document_verification_status: 'pending' | 'verified' | 'failed';
  readonly decision_reason: string | null;
  readonly documents?: readonly ProxyAuthorizationDocument[];
  readonly events?: readonly ProxyAuthorizationEvent[];
  readonly entitlement_claims?: readonly ProxyElectionEntitlementClaim[];
}

export interface ProxyAuthorizationDocument {
  readonly id: number;
  readonly file_id: number;
  readonly original_name?: string | null;
  readonly mime_type?: string | null;
  readonly size?: number | null;
  readonly document_type: 'signed_instrument' | 'representative_identity' | 'shareholder_identity' | 'supporting';
  readonly verification_status: 'pending' | 'verified' | 'failed';
  readonly verification_note: string | null;
}

export interface CreateProxyAuthorizationInput {
  shareholder_id: number;
  representative_user_id?: number;
  representative_shareholder_id?: number;
  representative_name_am?: string;
  representative_name_en?: string;
  representative_identity_number?: string;
  representative_contact?: string;
  authority_scope: 'general' | 'limited';
  appointment_scope_type: 'meeting' | 'election';
  appointment_scope_id: number;
  permitted_activities: ('attend_meeting' | 'vote')[];
  restrictions?: string;
  effective_from: string;
  effective_until?: string;
}

export async function listMyProxyAuthorizations(): Promise<readonly ProxyAuthorization[]> {
  return api.get<readonly ProxyAuthorization[]>('/api/governance/proxy-authorizations/mine');
}

export async function listProxyAuthorizations(shareholderId?: number): Promise<readonly ProxyAuthorization[]> {
  if (shareholderId !== undefined) {
    return api.get<readonly ProxyAuthorization[]>('/api/governance/proxy-authorizations', { params: { shareholder_id: shareholderId } });
  }
  return api.get<readonly ProxyAuthorization[]>('/api/governance/proxy-authorizations');
}

export async function getProxyAuthorization(id: number): Promise<ProxyAuthorization> {
  return api.get<ProxyAuthorization>(`/api/governance/proxy-authorizations/${id}`);
}

export async function createProxyAuthorization(input: CreateProxyAuthorizationInput): Promise<ProxyAuthorization> {
  return api.post<ProxyAuthorization>('/api/governance/proxy-authorizations', input);
}

export async function updateProxyAuthorization(id: number, input: Partial<CreateProxyAuthorizationInput>): Promise<ProxyAuthorization> {
  return api.patch<ProxyAuthorization>(`/api/governance/proxy-authorizations/${id}`, input);
}

export async function attachProxyDocument(
  id: number,
  file: File,
  documentType: ProxyAuthorizationDocument['document_type'],
): Promise<ProxyAuthorizationDocument> {
  const uploaded = await uploadFile({ file });
  return api.post<ProxyAuthorizationDocument>(`/api/governance/proxy-authorizations/${id}/documents`, {
    file_id: uploaded.id,
    document_type: documentType,
  });
}

export async function submitProxyAuthorization(id: number): Promise<ProxyAuthorization> {
  return api.post<ProxyAuthorization>(`/api/governance/proxy-authorizations/${id}/submit`, {});
}

export async function verifyProxyIdentity(id: number, decision: 'verified' | 'failed', note?: string): Promise<ProxyAuthorization> {
  return api.post<ProxyAuthorization>(`/api/governance/proxy-authorizations/${id}/verify-identity`, { decision, note });
}

export async function verifyProxyDocuments(id: number, documentId: number, decision: 'verified' | 'failed', note?: string): Promise<ProxyAuthorization> {
  return api.post<ProxyAuthorization>(`/api/governance/proxy-authorizations/${id}/verify-documents`, { document_id: documentId, decision, note });
}

export async function removeProxyDocument(id: number, documentId: number): Promise<unknown> {
  return api.delete<unknown>(`/api/governance/proxy-authorizations/${id}/documents/${documentId}`);
}

export async function reviewProxyAuthorization(id: number, decision: 'reviewed' | 'correction_requested', reason: string): Promise<ProxyAuthorization> {
  return api.post<ProxyAuthorization>(`/api/governance/proxy-authorizations/${id}/review`, { decision, reason });
}

export async function decideProxyAuthorization(id: number, decision: 'approved' | 'rejected', reason: string): Promise<ProxyAuthorization> {
  const action = decision === 'approved' ? 'approve' : 'reject';
  return api.post<ProxyAuthorization>(`/api/governance/proxy-authorizations/${id}/${action}`, { reason });
}

export async function changeProxyAuthorizationState(id: number, action: 'suspend' | 'revoke', reason: string): Promise<ProxyAuthorization> {
  return api.post<ProxyAuthorization>(`/api/governance/proxy-authorizations/${id}/${action}`, { reason });
}

export async function assignProxyAuthorizationToMeeting(meetingId: number, authorizationId: number): Promise<unknown> {
  return api.post<unknown>(`/api/governance/meetings/${meetingId}/proxy-authorizations/${authorizationId}`, {});
}

/** Download private evidence through its tenant-scoped authorization. */
export function downloadProxyDocument(authorizationId: number, documentId: number): Promise<Blob> {
  return api.download(`/api/governance/proxy-authorizations/${authorizationId}/documents/${documentId}/download`);
}


export interface ProxyElectionEligibility {
  readonly eligible: boolean;
  readonly status: 'eligible' | 'blocked' | 'conflict' | 'reserved';
  readonly election_id: number;
  readonly shareholder_id: number;
  readonly proxy_authorization_id: number;
  readonly source_snapshot_id: number | null;
  readonly reasons: readonly string[];
  readonly activation_eligible?: boolean;
  readonly activation_status?: 'ready' | 'blocked';
  readonly activation_reasons?: readonly string[];
  readonly conflict?: boolean;
  readonly existing_claim?: {
    readonly claim_id: number;
    readonly channel: 'proxy' | 'personal' | 'physical';
    readonly status: 'reserved' | 'consumed';
  } | null;
  readonly ballot_activation: string;
}

export interface ProxyElectionEntitlementClaimEvent {
  readonly id: number;
  readonly event_type: 'reserved' | 'reactivated' | 'consumed' | 'revoked';
  readonly actor_id: number | null;
  readonly from_status: 'reserved' | 'consumed' | 'revoked' | null;
  readonly to_status: 'reserved' | 'consumed' | 'revoked' | null;
  readonly reason: string | null;
  readonly occurred_at: string;
}

export interface ProxyElectionEntitlementClaim {
  readonly id: number;
  readonly election_id: number;
  readonly shareholder_id: number;
  readonly channel: 'proxy' | 'personal' | 'physical';
  readonly proxy_authorization_id: number | null;
  readonly source_snapshot_id: number | null;
  readonly status: 'reserved' | 'consumed' | 'revoked';
  readonly reserved_by: number;
  readonly reserved_at: string;
  readonly consumed_by: number | null;
  readonly consumed_at: string | null;
  readonly revoked_by: number | null;
  readonly revoked_at: string | null;
  readonly revocation_reason: string | null;
  readonly events?: readonly ProxyElectionEntitlementClaimEvent[];
}

export async function listProxyElectionEntitlementClaims(
  electionId: number,
): Promise<readonly ProxyElectionEntitlementClaim[]> {
  return api.get<readonly ProxyElectionEntitlementClaim[]>(
    `/api/governance/elections/${electionId}/proxy-entitlements`,
  );
}

export async function evaluateProxyElectionEligibility(
  electionId: number,
  authorizationId: number,
): Promise<ProxyElectionEligibility> {
  return api.get<ProxyElectionEligibility>(
    `/api/governance/elections/${electionId}/proxy-eligibility?authorization_id=${authorizationId}`,
  );
}

export interface ProxyElectionEntitlementReservation {
  readonly eligible: boolean;
  readonly status: 'reserved' | 'blocked' | 'conflict';
  readonly claim_id?: number;
  readonly election_id: number;
  readonly shareholder_id: number;
  readonly channel?: 'proxy' | 'personal' | 'physical';
  readonly conflict?: boolean;
  readonly existing_claim?: { readonly claim_id: number; readonly channel: 'proxy' | 'personal' | 'physical'; readonly status: 'reserved' | 'consumed' } | null;
  readonly reasons?: readonly string[];
  readonly ballot_activation: string;
}

export async function reserveProxyElectionEntitlement(
  electionId: number,
  authorizationId: number,
): Promise<ProxyElectionEntitlementReservation> {
  return api.post<ProxyElectionEntitlementReservation>(
    `/api/governance/elections/${electionId}/proxy-entitlements`,
    { authorization_id: authorizationId },
  );
}

export async function reserveElectionChannelEntitlement(
  electionId: number,
  shareholderId: number,
  channel: 'personal' | 'physical',
): Promise<ProxyElectionEntitlementReservation> {
  return api.post<ProxyElectionEntitlementReservation>(
    `/api/governance/elections/${electionId}/entitlement-claims`,
    { shareholder_id: shareholderId, channel },
  );
}


export interface ProxyRepresentativeShareholder {
  readonly id: number;
  readonly shareholder_number: string | null;
  readonly shareholder_type: 'individual';
  readonly name_am: string;
  readonly name_en: string;
}

/** Search active individual shareholders in the authenticated tenant only. */
export async function searchProxyRepresentativeShareholders(
  search: string,
  principalShareholderId: number,
): Promise<readonly ProxyRepresentativeShareholder[]> {
  return api.get<readonly ProxyRepresentativeShareholder[]>(
    '/api/governance/proxy-authorizations/shareholder-search',
    { params: { search, principal_shareholder_id: principalShareholderId } },
  );
}
