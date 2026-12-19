import { api } from '@/core/api/client';

/**
 * Append-only event history for a canonical Governance meeting.
 *
 * This is a read-only client surface. Creating or approving Governance
 * records remains a server-side, authority-checked operation in the owning
 * feature; clients cannot write directly to the event ledger.
 */
export interface GovernanceRecordEvent {
  readonly id: number;
  readonly tenant_id: number;
  readonly record_type: 'meeting';
  readonly record_id: number;
  readonly meeting_id: number | null;
  readonly record_version: number;
  readonly event_type: string;
  readonly actor_id: number;
  readonly event_data: Readonly<Record<string, unknown>> | null;
  readonly request_id: string | null;
  readonly occurred_at: string;
}

export function listGovernanceMeetingRecordEvents(
  meetingId: number,
): Promise<readonly GovernanceRecordEvent[]> {
  if (!Number.isInteger(meetingId) || meetingId < 1) {
    throw new TypeError('A valid Governance meeting ID is required.');
  }

  return api.get<readonly GovernanceRecordEvent[]>(
    '/api/governance/meetings/' + meetingId + '/record-events',
  );
}
