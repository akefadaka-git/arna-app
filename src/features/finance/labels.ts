export interface FinanceWorkspaceLabels {
  readonly pageTitle: string;
  readonly pageDescription: string;
  readonly entity: string;
  readonly asOf: string;
  readonly refresh: string;
  readonly loading: string;
  readonly noEntities: string;
  readonly accounts: string;
  readonly periods: string;
  readonly journals: string;
  readonly trialBalance: string;
  readonly sourceMappings: string;
  readonly noRows: string;
  readonly code: string;
  readonly name: string;
  readonly type: string;
  readonly status: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly journalNumber: string;
  readonly effectiveDateEc: string;
  readonly description: string;
  readonly account: string;
  readonly debit: string;
  readonly credit: string;
  readonly addLine: string;
  readonly removeLine: string;
  readonly createDraft: string;
  readonly post: string;
  readonly draftOnlyNotice: string;
  readonly balanced: string;
  readonly unbalanced: string;
  readonly totalDebits: string;
  readonly totalCredits: string;
  readonly difference: string;
  readonly sourceType: string;
  readonly sourceId: string;
  readonly mappingReason: string;
  readonly requestMapping: string;
  readonly approve: string;
  readonly revoke: string;
  readonly actionReason: string;
  readonly permissionNotice: string;
  readonly currencyNotice: string;
  readonly requestFailed: string;
  readonly saved: string;
  readonly confirmPost: string;
  readonly pending: string;
  readonly approved: string;
  readonly revoked: string;
  readonly netDebit: string;
  readonly netCredit: string;
  readonly action: string;
  readonly draft: string;
  readonly posted: string;
  readonly cancelled: string;
  readonly reversed: string;
  readonly sourceShareholder: string;
  readonly sourceWallet: string;
  readonly sourceLoan: string;
  readonly sourceGovernanceSettlement: string;
}

export const financeWorkspaceLabels: FinanceWorkspaceLabels = {
  pageTitle: 'ፋይናንስ',
  pageDescription: 'የሕጋዊ አካላትን፣ የሂሳብ መዝገቦችን፣ ጆርናሎችን እና የሙከራ ሚዛንን ይመልከቱ።',
  entity: 'ሕጋዊ አካል',
  asOf: 'የሪፖርት ቀን (ግ.ዓ.)',
  refresh: 'አድስ',
  loading: 'በመጫን ላይ…',
  noEntities: 'ለዚህ ተቋም የሚታይ ሕጋዊ አካል የለም።',
  accounts: 'የሂሳብ መዝገብ አካውንቶች',
  periods: 'የሂሳብ ወቅቶች',
  journals: 'ጆርናሎች',
  trialBalance: 'የሙከራ ሚዛን',
  sourceMappings: 'የምንጭ ሕጋዊ አካል ማዛመድ',
  noRows: 'ምንም መዝገብ አልተገኘም።',
  code: 'ኮድ',
  name: 'ስም',
  type: 'ዓይነት',
  status: 'ሁኔታ',
  startDate: 'መጀመሪያ (ግ.ዓ.)',
  endDate: 'መጨረሻ (ግ.ዓ.)',
  journalNumber: 'የጆርናል ቁጥር',
  effectiveDateEc: 'የተፈጻሚነት ቀን (ዓ.ም.)',
  description: 'መግለጫ',
  account: 'አካውንት',
  debit: 'ዴቢት',
  credit: 'ክሬዲት',
  addLine: 'መስመር ጨምር',
  removeLine: 'አስወግድ',
  createDraft: 'ረቂቅ ጆርናል ፍጠር',
  post: 'መዝገብ ላይ ለጥፍ',
  draftOnlyNotice: 'ረቂቅ መፍጠር መዝገብ አይለጥፍም። መለጠፍ የተለየ ፈቃድና ግልጽ ማረጋገጫ ይፈልጋል።',
  balanced: 'ሚዛኑ ተጠብቋል',
  unbalanced: 'ሚዛኑ አልተጠበቀም',
  totalDebits: 'ዴቢት ድምር',
  totalCredits: 'ክሬዲት ድምር',
  difference: 'ልዩነት',
  sourceType: 'የምንጭ ዓይነት',
  sourceId: 'የምንጭ መለያ',
  mappingReason: 'የማዛመድ ምክንያት',
  requestMapping: 'ማዛመድ ጠይቅ',
  approve: 'አጽድቅ',
  revoke: 'ሰርዝ',
  actionReason: 'የእርምጃ ምክንያት',
  permissionNotice: 'ይህ ክፍል ለመለያዎ ተፈቅዶ አይደለም።',
  currencyNotice: 'የአሁኑ የጆርናል ሂደት ETB ብቻ ይደግፋል።',
  requestFailed: 'ጥያቄው አልተሳካም። ፈቃድን፣ የሂሳብ ወቅትን እና የምንጭ ሁኔታን ያረጋግጡ።',
  saved: 'ተቀምጧል።',
  confirmPost: 'ይህን ጆርናል በቋሚ መዝገብ ላይ ለመለጠፍ እርግጠኛ ነዎት?',
  pending: 'በመጠባበቅ ላይ',
  approved: 'ጸድቋል',
  revoked: 'ተሰርዟል',
  netDebit: 'የዴቢት ቀሪ',
  netCredit: 'የክሬዲት ቀሪ',
  action: 'እርምጃ',
  draft: 'ረቂቅ',
  posted: 'ተለጥፏል',
  cancelled: 'ተሰርዟል',
  reversed: 'ተመልሷል',
  sourceShareholder: 'ባለአክሲዮን',
  sourceWallet: 'የገንዘብ ማስቀመጫ',
  sourceLoan: 'ብድር',
  sourceGovernanceSettlement: 'የአስተዳደር ቅጣት ክፍያ',
};

export const financeWorkspaceEnglishLabels: FinanceWorkspaceLabels = {
  pageTitle: 'Finance',
  pageDescription: 'Review legal entities, ledger accounts, journals and trial-balance reports.',
  entity: 'Legal entity',
  asOf: 'Report date (G.C.)',
  refresh: 'Refresh',
  loading: 'Loading…',
  noEntities: 'No legal entities are available to this account.',
  accounts: 'Chart of accounts',
  periods: 'Accounting periods',
  journals: 'Journals',
  trialBalance: 'Trial balance',
  sourceMappings: 'Source-to-entity mappings',
  noRows: 'No records found.',
  code: 'Code',
  name: 'Name',
  type: 'Type',
  status: 'Status',
  startDate: 'Start (G.C.)',
  endDate: 'End (G.C.)',
  journalNumber: 'Journal number',
  effectiveDateEc: 'Effective date (E.C.)',
  description: 'Description',
  account: 'Account',
  debit: 'Debit',
  credit: 'Credit',
  addLine: 'Add line',
  removeLine: 'Remove',
  createDraft: 'Create journal draft',
  post: 'Post to ledger',
  draftOnlyNotice: 'Creating a draft does not post to the ledger. Posting requires a separate permission and explicit confirmation.',
  balanced: 'Balanced',
  unbalanced: 'Out of balance',
  totalDebits: 'Total debits',
  totalCredits: 'Total credits',
  difference: 'Difference',
  sourceType: 'Source type',
  sourceId: 'Source reference',
  mappingReason: 'Mapping reason',
  requestMapping: 'Request mapping',
  approve: 'Approve',
  revoke: 'Revoke',
  actionReason: 'Action reason',
  permissionNotice: 'This section is not permitted for your account.',
  currencyNotice: 'The current journal workflow supports ETB only.',
  requestFailed: 'The request failed. Check permission, accounting period and source eligibility.',
  saved: 'Saved.',
  confirmPost: 'Are you sure you want to post this journal to the permanent ledger?',
  pending: 'Pending',
  approved: 'Approved',
  revoked: 'Revoked',
  netDebit: 'Net debit',
  netCredit: 'Net credit',
  action: 'Action',
  draft: 'Draft',
  posted: 'Posted',
  cancelled: 'Cancelled',
  reversed: 'Reversed',
  sourceShareholder: 'Shareholder',
  sourceWallet: 'Wallet',
  sourceLoan: 'Loan',
  sourceGovernanceSettlement: 'Governance penalty settlement',
};
