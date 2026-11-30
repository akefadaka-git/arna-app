import { api } from '@/core/api/client';

export interface FinancePage<T> {
  readonly data: readonly T[];
  readonly current_page: number;
  readonly last_page: number;
  readonly per_page: number;
  readonly total: number;
}

export interface FinanceEntity {
  readonly id: number;
  readonly tenant_id: number;
  readonly code: string;
  readonly name_en: string;
  readonly name_am: string | null;
  readonly base_currency: string;
  readonly status: string;
  /** Eloquent `profile` relation returned by FinanceController::entities(). */
  readonly profile?: {
    readonly id: number;
    readonly legal_entity_id: number;
    readonly accounting_basis: string | null;
    readonly functional_currency_code: string | null;
    readonly reporting_currency_code: string | null;
    readonly transaction_currency_mode: string;
    readonly profile_status: string;
    readonly fiscal_year_start_month: number | null;
    readonly fiscal_year_start_day: number | null;
    readonly fiscal_calendar_policy_version: string | null;
    readonly tax_profile_status: string;
    readonly tax_policy_version: string | null;
    readonly document_numbering_policy_version: string | null;
    readonly approval_status: string;
    readonly approved_by: number | null;
    readonly approved_at: string | null;
    readonly approval_authority_reference: string | null;
    readonly approval_policy_version: string | null;
  } | null;
}

export interface FinanceAccount {
  readonly id: number;
  readonly code: string;
  readonly name_en: string;
  readonly name_am: string | null;
  readonly account_type: string;
  readonly normal_balance: string;
  readonly status: string;
  readonly is_posting_allowed: boolean;
}

export interface FinancePeriod {
  readonly id: number;
  readonly code: string;
  readonly starts_on: string;
  readonly ends_on: string;
  readonly status: string;
}

export interface FinanceJournalLine {
  readonly id: number;
  readonly line_number: number;
  readonly account_id: number;
  readonly debit_amount: string;
  readonly credit_amount: string;
  readonly description: string | null;
}

export interface FinanceJournal {
  readonly id: number;
  readonly journal_number: string;
  readonly effective_date: string;
  readonly status: 'draft' | 'posted' | 'cancelled' | 'reversed' | string;
  readonly currency: string;
  readonly description: string;
  readonly total_debits?: string;
  readonly total_credits?: string;
  readonly lines?: readonly FinanceJournalLine[];
}

export interface FinanceTrialBalanceAccount {
  readonly id: number;
  readonly code: string;
  readonly name_en: string;
  readonly name_am: string | null;
  readonly account_type: string;
  readonly debit_total: string;
  readonly credit_total: string;
  readonly net_debit: string;
  readonly net_credit: string;
}

export interface FinanceTrialBalance {
  readonly legal_entity_id: number;
  readonly as_of: string;
  readonly as_of_ec: string;
  readonly currency: string;
  readonly accounts: readonly FinanceTrialBalanceAccount[];
  readonly summary: {
    readonly total_debits: string;
    readonly total_credits: string;
    readonly difference: string;
    readonly is_balanced: boolean;
  };
}

export type FinanceSourceType = 'shareholder' | 'wallet' | 'loan' | 'governance_penalty_settlement';
export type FinanceMappingStatus = 'pending' | 'approved' | 'revoked';

export interface FinanceSourceMapping {
  readonly id: number;
  readonly tenant_id: number;
  readonly legal_entity_id: number;
  readonly source_type: FinanceSourceType;
  readonly source_id: string;
  readonly status: FinanceMappingStatus;
  readonly mapping_reason: string;
  readonly approval_reason: string | null;
  readonly revocation_reason: string | null;
  readonly approved_at: string | null;
  readonly revoked_at: string | null;
}

export async function listFinanceEntities(): Promise<FinancePage<FinanceEntity>> {
  return api.get<FinancePage<FinanceEntity>>('/api/finance/entities');
}

export async function listFinanceAccounts(legalEntityId: number): Promise<FinancePage<FinanceAccount>> {
  return api.get<FinancePage<FinanceAccount>>('/api/finance/accounts', { params: { legal_entity_id: legalEntityId } });
}

export async function listFinancePeriods(legalEntityId: number): Promise<FinancePage<FinancePeriod>> {
  return api.get<FinancePage<FinancePeriod>>('/api/finance/periods', { params: { legal_entity_id: legalEntityId } });
}

export async function listFinanceJournals(legalEntityId: number): Promise<FinancePage<FinanceJournal>> {
  return api.get<FinancePage<FinanceJournal>>('/api/finance/journals', { params: { legal_entity_id: legalEntityId } });
}

export async function getFinanceTrialBalance(legalEntityId: number, asOfGregorian: string): Promise<FinanceTrialBalance> {
  return api.get<FinanceTrialBalance>('/api/finance/trial-balance', {
    params: { legal_entity_id: legalEntityId, as_of: asOfGregorian },
  });
}

export async function createFinanceJournalDraft(input: {
  legal_entity_id: number;
  journal_number: string;
  effective_date_ec: string;
  currency: 'ETB';
  description: string;
  idempotency_key: string;
  lines: readonly {
    account_id: number;
    debit_amount: string;
    credit_amount: string;
    description?: string;
    dimensions?: readonly {
      dimension_id: number;
      dimension_value_id: number;
    }[];
  }[];
}): Promise<FinanceJournal> {
  return api.post<FinanceJournal>('/api/finance/journals', input);
}

export async function postFinanceJournal(journalId: number): Promise<FinanceJournal> {
  return api.post<FinanceJournal>(`/api/finance/journals/${journalId}/post`, {});
}

export async function listFinanceSourceMappings(): Promise<FinancePage<FinanceSourceMapping>> {
  return api.get<FinancePage<FinanceSourceMapping>>('/api/finance/source-mappings');
}

export async function requestFinanceSourceMapping(input: {
  source_type: FinanceSourceType;
  source_id: string;
  legal_entity_id: number;
  reason: string;
}): Promise<FinanceSourceMapping> {
  return api.post<FinanceSourceMapping>('/api/finance/source-mappings', input);
}

export async function approveFinanceSourceMapping(id: number, reason: string): Promise<FinanceSourceMapping> {
  return api.post<FinanceSourceMapping>(`/api/finance/source-mappings/${id}/approve`, { reason });
}

export async function revokeFinanceSourceMapping(id: number, reason: string): Promise<FinanceSourceMapping> {
  return api.post<FinanceSourceMapping>(`/api/finance/source-mappings/${id}/revoke`, { reason });
}


export type FinanceDimensionType =
  | 'department' | 'branch' | 'project' | 'cost_center' | 'contract' | 'fund' | 'region';

export interface FinanceDimension {
  readonly id: number;
  readonly legal_entity_id: number;
  readonly code: string;
  readonly dimension_type: FinanceDimensionType;
  readonly name_am: string | null;
  readonly name_en: string;
  readonly status: 'active' | 'inactive';
  readonly is_required_for_post: boolean;
  readonly values_count?: number;
}

export interface FinanceDimensionValue {
  readonly id: number;
  readonly dimension_id: number;
  readonly parent_id: number | null;
  readonly code: string;
  readonly name_am: string | null;
  readonly name_en: string;
  readonly status: 'active' | 'inactive';
  readonly effective_from: string | null;
  readonly effective_to: string | null;
}

export interface FinanceDocumentLink {
  readonly id: number;
  readonly legal_entity_id: number;
  readonly document_id: number;
  readonly source_domain: string;
  readonly source_type: string;
  readonly source_id: string;
  readonly purpose: 'source_evidence' | 'approval_evidence' | 'supporting_evidence'
    | 'issued_output' | 'reconciliation_evidence' | 'legal_authority';
  readonly is_primary: boolean;
  readonly linked_at: string;
  readonly document?: {
    readonly canonical_number: string;
    readonly document_type_code: string;
    readonly document_type_number: string;
    readonly title: string;
    readonly status: string;
    readonly issued_at: string;
    readonly file_id: number;
    readonly file_version: number;
    readonly file_sha256: string | null;
  };
}

export interface FinanceDimensionCreateInput {
  readonly legal_entity_id: number;
  readonly code: string;
  readonly dimension_type: FinanceDimensionType;
  readonly name_en: string;
  readonly name_am?: string | null;
  readonly is_required_for_post?: boolean;
}

export interface FinanceDimensionValueCreateInput {
  readonly legal_entity_id: number;
  readonly code: string;
  readonly name_en: string;
  readonly name_am?: string | null;
  readonly parent_id?: number | null;
  readonly effective_from?: string | null;
  readonly effective_to?: string | null;
}

export async function listFinanceDimensions(legalEntityId: number, perPage = 100): Promise<FinancePage<FinanceDimension>> {
  return api.get<FinancePage<FinanceDimension>>('/api/finance/dimensions', {
    params: { legal_entity_id: legalEntityId, per_page: perPage },
  });
}

export function createFinanceDimension(input: FinanceDimensionCreateInput): Promise<FinanceDimension> {
  return api.post<FinanceDimension>('/api/finance/dimensions', input);
}

export async function listFinanceDimensionValues(
  legalEntityId: number,
  dimensionId: number,
  perPage = 100,
): Promise<FinancePage<FinanceDimensionValue>> {
  return api.get<FinancePage<FinanceDimensionValue>>(
    `/api/finance/dimensions/${dimensionId}/values`,
    { params: { legal_entity_id: legalEntityId, per_page: perPage } },
  );
}

export function createFinanceDimensionValue(
  dimensionId: number,
  input: FinanceDimensionValueCreateInput,
): Promise<FinanceDimensionValue> {
  return api.post<FinanceDimensionValue>(`/api/finance/dimensions/${dimensionId}/values`, input);
}

export async function listFinanceDocumentLinks(legalEntityId: number): Promise<FinancePage<FinanceDocumentLink>> {
  return api.get<FinancePage<FinanceDocumentLink>>('/api/finance/documents', {
    params: { legal_entity_id: legalEntityId },
  });
}
