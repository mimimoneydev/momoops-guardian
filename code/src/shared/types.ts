export type CurrencyCode = 'UGX' | 'KES' | 'TZS';

export type ErrorCode =
  | 'ERR_TELCO_TIMEOUT_504'
  | 'ERR_KYC_TIER_LIMIT'
  | 'ERR_AGENT_FLOAT_LOW'
  | 'STATUS_SETTLED_DUP';

export type ConfidenceLevel = 'GREEN' | 'AMBER' | 'RED';

export type Decision =
  | 'READY_TO_REVERSE'
  | 'COMPLIANCE_REVIEW_REQUIRED'
  | 'BLOCKED';

export type BadgeLabel =
  | 'READY TO REVERSE'
  | 'COMPLIANCE REVIEW REQUIRED'
  | 'BLOCKED — DUPLICATE/AML FLAG';

export type RecommendedAction =
  | 'AUTO_REVERSE'
  | 'HUMAN_SIGNOFF'
  | 'TREASURY_TOPUP'
  | 'BLOCK_REVERSAL';

export type TicketPriority = 'P1' | 'P2' | 'P3';

export type CorridorHealthStatus = 'HEALTHY' | 'WATCH' | 'CRITICAL';

export type TransactionStatus =
  | 'TELCO_SETTLEMENT_PENDING'
  | 'KYC_HOLD'
  | 'AGENT_FLOAT_PENDING'
  | 'SETTLEMENT_RELEASE_QUEUED'
  | 'SETTLED'
  | 'REVERSED';

export type DisputeStatus =
  | 'OPEN'
  | 'REVERSED'
  | 'ESCALATED'
  | 'BLOCKED'
  | 'RESOLVED';

export type AuditAction =
  | 'ROVO_AUDIT'
  | 'REVERSAL_APPROVED'
  | 'REVERSAL_REJECTED'
  | 'ESCALATED'
  | 'BLOCKED_ATTEMPT';

export type SeedTicketSource = 'jsm' | 'jira';

export interface CorridorConfig {
  code: CurrencyCode;
  country: string;
  currencyName: string;
  currencySymbol: string;
  providers: string[];
  autoReversalLimit: number;
  tier1DailyLimit: number;
  minAgentFloat: number;
  targetAgentFloat: number;
  floatBalance: number;
  usdRate: number;
  health: CorridorHealthStatus;
  healthReason: string;
}

export interface PolicyClause {
  clause: string;
  title: string;
  summary: string;
  appliesTo: ErrorCode[];
}

export interface PolicyDocument {
  title: string;
  version: string;
  effectiveDate: string;
  owner: string;
  clauses: PolicyClause[];
  pageId?: string;
  pageUrl?: string;
}

export interface TransactionRecord {
  transactionId: string;
  telcoReference: string;
  corridor: CurrencyCode;
  provider: string;
  amount: number;
  fee: number;
  customerName: string;
  merchantName: string;
  errorCode: ErrorCode;
  walletDebited: boolean;
  settled: boolean;
  status: TransactionStatus;
  createdAt: string;
  settledAt?: string;
  duplicateOf?: string;
  reversedAt?: string;
  agentName?: string;
}

export interface DisputeRecord {
  issueKey: string;
  transactionId: string;
  corridor: CurrencyCode;
  errorCode: ErrorCode;
  priority: TicketPriority;
  summary: string;
  createdAt: string;
  slaDueAt: string;
  assigneeName?: string;
  assigneeAccountId?: string;
  reporterName?: string;
  source: SeedTicketSource;
  issueUrl?: string;
  status: DisputeStatus;
  resolvedAt?: string;
}

export interface ComplianceCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
  clause: string;
}

export interface PolicyCitation {
  clause: string;
  title: string;
  summary: string;
  policyTitle: string;
  policyVersion: string;
  policyUrl?: string;
}

export interface ThresholdEvaluation {
  autoReversalLimit: number;
  tier1DailyLimit: number;
  amount: number;
  currency: CurrencyCode;
  withinAutoLimit: boolean;
  exceedsTier1Limit: boolean;
}

export interface ComplianceAssessment {
  decision: Decision;
  confidence: ConfidenceLevel;
  badgeLabel: BadgeLabel;
  recommendedAction: RecommendedAction;
  headline: string;
  rationale: string;
  checks: ComplianceCheck[];
  citations: PolicyCitation[];
  thresholds: ThresholdEvaluation;
  duplicateRisk: boolean;
  requiresHumanSignOff: boolean;
  autoReversalAllowed: boolean;
  resolutionSummary: string;
  assessedAt: string;
}

export interface AuditRecord {
  id: string;
  sequence: number;
  createdAt: string;
  issueKey: string;
  transactionId: string;
  corridor: CurrencyCode;
  amount: number;
  currency: CurrencyCode;
  action: AuditAction;
  decision: Decision;
  actorAccountId: string;
  actorName: string;
  actorRole: string;
  policyTitle: string;
  policyClauses: string[];
  rationale: string;
  resolutionSummary: string;
  previousHash: string;
  recordHash: string;
  confluenceRowAppended: boolean;
  confluencePageUrl?: string;
  jiraCommentPosted: boolean;
}

export interface RelatedIncident {
  issueKey: string;
  title: string;
  status: string;
  errorCode?: ErrorCode;
  corridor?: CurrencyCode;
  url?: string;
  source: 'teamwork-graph' | 'jira-fallback' | 'storage';
}

export interface PolicyLink {
  title: string;
  url?: string;
  pageId?: string;
  source: 'teamwork-graph' | 'confluence-fallback' | 'storage';
}

export interface EscalationOwner {
  name: string;
  role: string;
  reason: string;
  accountId?: string;
  kind: 'user' | 'role';
}

export interface TeamworkGraphContext {
  source: 'teamwork-graph' | 'fallback';
  notes: string[];
  relatedIncidents: RelatedIncident[];
  policyPages: PolicyLink[];
  escalationOwners: EscalationOwner[];
  resolvedAt: string;
  latencyMs: number;
}

export interface SeededTicketRef {
  issueKey: string;
  transactionId: string;
  corridor: CurrencyCode;
  errorCode: ErrorCode;
  summary: string;
  priority: TicketPriority;
  url?: string;
  source: SeedTicketSource;
}

export interface SeedState {
  seededAt: string;
  seededByAccountId: string;
  seededByName: string;
  siteUrl?: string;
  policyPageId?: string;
  policyPageUrl?: string;
  auditLogPageId?: string;
  auditLogPageUrl?: string;
  spaceKey?: string;
  tickets: SeededTicketRef[];
  warnings: string[];
  version: number;
}

export interface SeedResult {
  state: SeedState;
  alreadySeeded: boolean;
  created: {
    policyPage: boolean;
    tickets: number;
    auditLogPage: boolean;
  };
  warnings: string[];
  message: string;
}

export interface PanelActionNotice {
  type: 'audit' | 'approve' | 'seed' | 'refresh';
  message: string;
  severity: 'info' | 'success' | 'warning' | 'error';
}

export interface PanelData {
  linked: boolean;
  seeded: boolean;
  issueKey: string;
  message?: string;
  dispute?: DisputeRecord;
  transaction?: TransactionRecord;
  corridor?: CorridorConfig;
  assessment?: ComplianceAssessment;
  graph?: TeamworkGraphContext;
  auditTrail: AuditRecord[];
  auditLogPageUrl?: string;
  policyPageUrl?: string;
  seededTickets: SeededTicketRef[];
  canAutoApprove: boolean;
  alreadyApproved: boolean;
  approvalRecord?: AuditRecord;
  lastAction?: PanelActionNotice;
}

export interface CurrencyExposure {
  currency: CurrencyCode;
  amount: number;
  usdEquivalent: number;
  count: number;
}

export interface DisputeRow {
  issueKey: string;
  transactionId: string;
  corridor: CurrencyCode;
  amount: number;
  errorCode: ErrorCode;
  priority: TicketPriority;
  decision: Decision;
  badgeLabel: BadgeLabel;
  confidence: ConfidenceLevel;
  slaDueAt: string;
  slaMinutesRemaining: number;
  status: DisputeStatus;
  url?: string;
  assigneeName?: string;
}

export interface CorridorHealthView extends CorridorConfig {
  coveragePct: number;
  openDisputes: number;
  exposure: number;
}

export interface CommandCenterKpis {
  openDisputes: number;
  totalDisputes: number;
  totalExposureUsd: number;
  exposureByCurrency: CurrencyExposure[];
  slaCompliancePct: number;
  slaMet: number;
  slaTotal: number;
  autoReversalRatePct: number;
  approvedReversals: number;
  auditRecords: number;
  blockedOrEscalated: number;
}

export interface CommandCenterData {
  seeded: boolean;
  generatedAt: string;
  seed?: SeedState;
  policy?: PolicyDocument;
  kpis: CommandCenterKpis;
  corridors: CorridorHealthView[];
  disputes: DisputeRow[];
  auditLogs: AuditRecord[];
  graph?: TeamworkGraphContext;
}

export interface DisputeContext {
  dispute: DisputeRecord;
  transaction: TransactionRecord;
  corridor: CorridorConfig;
  policy: PolicyDocument;
  assessment: ComplianceAssessment;
  auditTrail: AuditRecord[];
  alreadyApproved: boolean;
  approvalRecord?: AuditRecord;
}

export type ResolverDefs = {
  getIssuePanelData: (payload: { issueKey?: string; siteUrl?: string }) => PanelData;
  runComplianceAudit: (payload: { issueKey?: string; siteUrl?: string }) => PanelData;
  approveAndLogReversal: (payload: {
    issueKey?: string;
    siteUrl?: string;
    confirmed?: boolean;
    note?: string;
  }) => PanelData;
  seedDemoData: (payload: { siteUrl?: string }) => SeedResult;
  getCommandCenterData: (payload: { siteUrl?: string }) => CommandCenterData;
};

export interface RovoActionPayload {
  issueKey?: string;
  transactionId?: string;
  proposedAction?: string;
  decision?: string;
  notes?: string;
  currency?: string;
  amount?: number;
  errorCode?: string;
  context?: {
    cloudId?: string;
    accountId?: string;
    issueKey?: string;
    transactionId?: string;
    jira?: {
      issueKey?: string | number;
      issueId?: string | number;
      projectKey?: string;
      url?: string;
    };
    confluence?: {
      contentId?: string;
      spaceKey?: string;
      url?: string;
    };
  };
  [key: string]: unknown;
}

export interface RovoActionContext {
  accountId?: string;
  cloudId?: string;
  [key: string]: unknown;
}
