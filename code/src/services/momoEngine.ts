import { createHash, randomBytes } from 'node:crypto';
import {
  AUDIT_LOG_TITLE,
  POLICY_TITLE,
  SCENARIO_SEEDS,
  SETTLED_REGISTRY_SEED,
  SUPPORTED_CURRENCIES,
  appendAuditRowToHtml,
  buildAuditLogPageHtml,
  buildPolicyPageHtml,
  buildResolutionComment,
  getCorridorConfigs,
  getPolicyDocument,
} from '../shared/policy';
import type {
  AuditAction,
  AuditRecord,
  CommandCenterData,
  ComplianceAssessment,
  ComplianceCheck,
  CorridorConfig,
  CorridorHealthView,
  CurrencyCode,
  CurrencyExposure,
  DisputeContext,
  DisputeRecord,
  DisputeRow,
  ErrorCode,
  PolicyCitation,
  PolicyDocument,
  SeedResult,
  SeedState,
  SeededTicketRef,
  TransactionRecord,
} from '../shared/types';
import * as atlassian from './atlassian';
import { describeError } from './atlassian';
import * as store from './store';

const GENESIS_HASH = 'GENESIS';

export interface ActorInput {
  accountId?: string;
  name?: string;
  role?: string;
}

export interface ResolvedActor {
  accountId: string;
  name: string;
  role: string;
}

function nowIso(): string {
  return new Date().toISOString();
}

function addMinutesIso(baseIso: string, minutes: number): string {
  return new Date(Date.parse(baseIso) + minutes * 60_000).toISOString();
}

export function formatMoney(amount: number, corridor: CorridorConfig): string {
  return `${corridor.code} ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(amount)}`;
}

function round(value: number, digits = 0): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function normalizeIssueKey(value: unknown): string {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

function normalizeTransactionId(value: unknown): string {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

async function ensurePolicyAndCorridors(): Promise<{
  policy: PolicyDocument;
  corridors: Record<CurrencyCode, CorridorConfig>;
}> {
  let policy = await store.getPolicy();
  if (!policy) {
    policy = getPolicyDocument();
    await store.savePolicy(policy);
  }
  let corridors = await store.getCorridors();
  if (!corridors) {
    corridors = getCorridorConfigs();
    await store.saveCorridors(corridors);
  }
  return { policy, corridors };
}

function citationFor(policy: PolicyDocument, clauseIds: string[]): PolicyCitation[] {
  const seen = new Set<string>();
  const citations: PolicyCitation[] = [];
  for (const clauseId of clauseIds) {
    if (seen.has(clauseId)) {
      continue;
    }
    const clause = policy.clauses.find((item) => item.clause === clauseId);
    if (!clause) {
      continue;
    }
    seen.add(clauseId);
    citations.push({
      clause: clause.clause,
      title: clause.title,
      summary: clause.summary,
      policyTitle: policy.title,
      policyVersion: policy.version,
      policyUrl: policy.pageUrl,
    });
  }
  return citations;
}

export function assessDispute(
  dispute: DisputeRecord,
  transaction: TransactionRecord,
  policy: PolicyDocument,
  corridors: Record<CurrencyCode, CorridorConfig>,
): ComplianceAssessment {
  const corridor = corridors[transaction.corridor];
  if (!corridor) {
    throw new Error(`Unsupported corridor: ${transaction.corridor}`);
  }

  const assessedAt = nowIso();
  const amountLabel = formatMoney(transaction.amount, corridor);
  const limitLabel = formatMoney(corridor.autoReversalLimit, corridor);
  const withinAutoLimit = transaction.amount <= corridor.autoReversalLimit;
  const exceedsTier1Limit = transaction.amount > corridor.tier1DailyLimit;
  const duplicateRisk =
    transaction.settled ||
    transaction.errorCode === 'STATUS_SETTLED_DUP' ||
    Boolean(transaction.duplicateOf);

  const thresholds = {
    autoReversalLimit: corridor.autoReversalLimit,
    tier1DailyLimit: corridor.tier1DailyLimit,
    amount: transaction.amount,
    currency: transaction.corridor,
    withinAutoLimit,
    exceedsTier1Limit,
  };

  const base = {
    thresholds,
    assessedAt,
    duplicateRisk,
  };

  if (duplicateRisk) {
    const settledDetail = transaction.settled
      ? `Settlement already completed${transaction.settledAt ? ` at ${transaction.settledAt}` : ''} with telco reference ${transaction.telcoReference}.`
      : 'The dispute is explicitly flagged as a duplicate of a settled transaction.';
    const checks: ComplianceCheck[] = [
      {
        id: 'settled-check',
        label: 'Transaction not already settled',
        passed: !transaction.settled,
        detail: settledDetail,
        clause: 'SOP-5.1',
      },
      {
        id: 'duplicate-check',
        label: 'No settled duplicate linked',
        passed: !(transaction.settled || transaction.duplicateOf),
        detail: transaction.duplicateOf
          ? `Linked to settled transaction ${transaction.duplicateOf}.`
          : 'Duplicate-payout control matched a settled transaction in the corridor registry.',
        clause: 'SOP-5.1',
      },
      {
        id: 'reversal-control',
        label: 'Reversal permitted by duplicate-payout control',
        passed: false,
        detail: 'SOP-5.1 prohibits any reversal or re-credit of a settled transaction. Escalate as potential double-payout fraud.',
        clause: 'SOP-5.1',
      },
    ];
    return {
      ...base,
      decision: 'BLOCKED',
      confidence: 'RED',
      badgeLabel: 'BLOCKED — DUPLICATE/AML FLAG',
      recommendedAction: 'BLOCK_REVERSAL',
      headline: 'Reversal blocked — settled duplicate detected',
      rationale: `Transaction ${transaction.transactionId} is already settled or linked to a settled duplicate (telco reference ${transaction.telcoReference}). SOP-5.1 blocks any re-credit; the ${amountLabel} dispute must be escalated as potential double-payout fraud.`,
      checks,
      citations: citationFor(policy, ['SOP-5.1', 'SOP-6.1', 'SOP-6.2']),
      requiresHumanSignOff: false,
      autoReversalAllowed: false,
      resolutionSummary: `Reversal refused: ${transaction.transactionId} is already settled under telco reference ${transaction.telcoReference}. No re-credit authorized. Flag as potential double-payout fraud and route to AML Compliance for investigation.`,
    };
  }

  if (transaction.errorCode === 'ERR_TELCO_TIMEOUT_504') {
    const checks: ComplianceCheck[] = [
      {
        id: 'wallet-debited',
        label: 'Customer wallet debited',
        passed: transaction.walletDebited,
        detail: transaction.walletDebited
          ? `Wallet ledger confirms ${amountLabel} debited from ${transaction.customerName}.`
          : 'No wallet debit is recorded; there is no customer loss to reverse.',
        clause: 'SOP-4.1',
      },
      {
        id: 'merchant-unsettled',
        label: 'Merchant settlement not completed',
        passed: !transaction.settled,
        detail: transaction.settled
          ? 'Merchant settlement is already complete; reversal would create a double payout.'
          : `Settlement to ${transaction.merchantName} remains pending at ${transaction.provider}.`,
        clause: 'SOP-4.1',
      },
      {
        id: 'auto-limit',
        label: `Within ${corridor.code} auto-reversal limit`,
        passed: withinAutoLimit,
        detail: `${amountLabel} compared with the ${corridor.code} auto-reversal limit of ${limitLabel}.`,
        clause: 'SOP-4.1',
      },
      {
        id: 'telco-reference',
        label: 'Telco reference captured',
        passed: Boolean(transaction.telcoReference),
        detail: transaction.telcoReference
          ? `Telco reference ${transaction.telcoReference} is attached to the dispute.`
          : 'No telco reference is attached; the gateway trace must be recovered before reversal.',
        clause: 'SOP-4.1',
      },
      {
        id: 'duplicate-check',
        label: 'No settled duplicate on registry',
        passed: true,
        detail: 'Transaction is not present in the settled-transaction registry and has no duplicate link.',
        clause: 'SOP-5.1',
      },
    ];

    if (transaction.walletDebited && withinAutoLimit && transaction.telcoReference) {
      return {
        ...base,
        decision: 'READY_TO_REVERSE',
        confidence: 'GREEN',
        badgeLabel: 'READY TO REVERSE',
        recommendedAction: 'AUTO_REVERSE',
        headline: 'Automated reversal permitted under SOP-4.1',
        rationale: `ERR_TELCO_TIMEOUT_504 with a debited wallet, unsettled merchant and ${amountLabel} within the ${corridor.code} auto-reversal limit of ${limitLabel}. No settled duplicate was found. SOP-4.1 authorizes automated reversal and the SOP-5.1 duplicate control is clear.`,
        checks,
        citations: citationFor(policy, ['SOP-4.1', 'SOP-5.1', 'SOP-6.1']),
        requiresHumanSignOff: false,
        autoReversalAllowed: true,
        resolutionSummary: `Automated reversal authorized for ${amountLabel} to ${transaction.customerName} (${transaction.provider}, telco reference ${transaction.telcoReference}). Merchant settlement to ${transaction.merchantName} was not completed. Re-credit the wallet and reconcile against ${policy.title} ${policy.version}.`,
      };
    }

    return {
      ...base,
      decision: 'COMPLIANCE_REVIEW_REQUIRED',
      confidence: 'AMBER',
      badgeLabel: 'COMPLIANCE REVIEW REQUIRED',
      recommendedAction: 'HUMAN_SIGNOFF',
      headline: 'Telco timeout falls outside automated reversal controls',
      rationale: `ERR_TELCO_TIMEOUT_504 for ${amountLabel} does not satisfy every SOP-4.1 automated-reversal condition (wallet debit, unsettled merchant, amount within ${limitLabel}, telco reference present). A named human approver must review the exception before any reversal is logged.`,
      checks,
      citations: citationFor(policy, ['SOP-4.1', 'SOP-5.1', 'SOP-6.2', 'SOP-6.1']),
      requiresHumanSignOff: true,
      autoReversalAllowed: false,
      resolutionSummary: `Manual exception review required for ${amountLabel} (${transaction.transactionId}). Human sign-off recorded; verify wallet debit, telco reference and merchant settlement state before releasing the reversal.`,
    };
  }

  if (transaction.errorCode === 'ERR_KYC_TIER_LIMIT') {
    const checks: ComplianceCheck[] = [
      {
        id: 'wallet-debited',
        label: 'Customer wallet debited',
        passed: transaction.walletDebited,
        detail: transaction.walletDebited
          ? `Wallet ledger confirms ${amountLabel} debited from ${transaction.customerName}.`
          : 'No wallet debit is recorded; confirm the customer-facing state before review.',
        clause: 'SOP-4.2',
      },
      {
        id: 'merchant-unsettled',
        label: 'Merchant settlement not completed',
        passed: !transaction.settled,
        detail: transaction.settled
          ? 'Merchant settlement is already complete; reversal is blocked.'
          : `Settlement to ${transaction.merchantName} is on hold at ${transaction.provider}.`,
        clause: 'SOP-4.2',
      },
      {
        id: 'tier1-breach',
        label: 'Tier-1 daily wallet limit breach confirmed',
        passed: exceedsTier1Limit,
        detail: `${amountLabel} compared with the ${corridor.code} Tier-1 daily wallet limit of ${formatMoney(corridor.tier1DailyLimit, corridor)}.`,
        clause: 'SOP-4.2',
      },
      {
        id: 'human-signoff',
        label: 'Named Compliance Officer sign-off recorded',
        passed: false,
        detail: 'Pending human sign-off in the JSM issue panel. Rovo may audit and escalate but must not self-approve under SOP-6.2.',
        clause: 'SOP-6.2',
      },
      {
        id: 'duplicate-check',
        label: 'No settled duplicate on registry',
        passed: true,
        detail: 'No settled duplicate was found for this transaction.',
        clause: 'SOP-5.1',
      },
    ];
    const breachSentence = exceedsTier1Limit
      ? `${amountLabel} exceeds the ${corridor.code} Tier-1 daily wallet limit of ${formatMoney(corridor.tier1DailyLimit, corridor)}`
      : `${amountLabel} is within the published Tier-1 daily wallet limit, so the KYC hold classification must be re-verified`;
    return {
      ...base,
      decision: 'COMPLIANCE_REVIEW_REQUIRED',
      confidence: 'AMBER',
      badgeLabel: 'COMPLIANCE REVIEW REQUIRED',
      recommendedAction: 'HUMAN_SIGNOFF',
      headline: 'KYC Tier-1 hold requires human Compliance sign-off',
      rationale: `ERR_KYC_TIER_LIMIT: ${breachSentence}. SOP-4.2 prohibits auto-reversal and requires a named Compliance Officer to verify Tier-1 breach and Tier-2 upgrade evidence. SOP-6.2 prohibits the Rovo Agent from self-approving.`,
      checks,
      citations: citationFor(policy, ['SOP-4.2', 'SOP-6.2', 'SOP-5.1', 'SOP-6.1']),
      requiresHumanSignOff: true,
      autoReversalAllowed: false,
      resolutionSummary: `Compliance sign-off recorded for ${amountLabel} (${transaction.transactionId}): KYC Tier-1 hold reviewed, Tier-2 upgrade evidence verified and manual reversal authorized under SOP-4.2.`,
    };
  }

  if (transaction.errorCode === 'ERR_AGENT_FLOAT_LOW') {
    const floatBelowMinimum = corridor.floatBalance < corridor.minAgentFloat;
    const shortfall = Math.max(0, corridor.minAgentFloat - corridor.floatBalance);
    const checks: ComplianceCheck[] = [
      {
        id: 'wallet-debited',
        label: 'Customer wallet debited',
        passed: transaction.walletDebited,
        detail: transaction.walletDebited
          ? `Wallet ledger confirms ${amountLabel} debited from ${transaction.customerName}.`
          : 'No wallet debit is recorded; confirm the customer-facing state before review.',
        clause: 'SOP-4.3',
      },
      {
        id: 'merchant-unsettled',
        label: 'Merchant settlement not completed',
        passed: !transaction.settled,
        detail: transaction.settled
          ? 'Merchant settlement is already complete; a reversal would create a double payout.'
          : `Settlement to ${transaction.merchantName} is waiting on the ${transaction.agentName ?? 'super-agent'} float top-up.`,
        clause: 'SOP-4.3',
      },
      {
        id: 'float-below-minimum',
        label: `${corridor.code} corridor float below minimum confirmed`,
        passed: floatBelowMinimum,
        detail: `Corridor float is ${formatMoney(corridor.floatBalance, corridor)} against a minimum of ${formatMoney(corridor.minAgentFloat, corridor)} (shortfall ${formatMoney(shortfall, corridor)}).`,
        clause: 'SOP-4.3',
      },
      {
        id: 'treasury-topup',
        label: 'Treasury float top-up authorized',
        passed: false,
        detail: 'Pending Treasury authorization. Rovo may escalate but must not approve liquidity movement under SOP-6.2.',
        clause: 'SOP-6.2',
      },
      {
        id: 'duplicate-check',
        label: 'No settled duplicate on registry',
        passed: true,
        detail: 'No settled duplicate was found for this transaction.',
        clause: 'SOP-5.1',
      },
    ];
    return {
      ...base,
      decision: 'COMPLIANCE_REVIEW_REQUIRED',
      confidence: 'AMBER',
      badgeLabel: 'COMPLIANCE REVIEW REQUIRED',
      recommendedAction: 'TREASURY_TOPUP',
      headline: 'Treasury float top-up required before settlement release',
      rationale: `ERR_AGENT_FLOAT_LOW on the ${corridor.code} corridor: ${formatMoney(corridor.floatBalance, corridor)} float is below the ${formatMoney(corridor.minAgentFloat, corridor)} minimum. SOP-4.3 classifies this as a Treasury liquidity event; Treasury must authorize a super-agent top-up before the ${amountLabel} settlement is released. SOP-6.2 requires a named human approver.`,
      checks,
      citations: citationFor(policy, ['SOP-4.3', 'SOP-6.2', 'SOP-5.1', 'SOP-6.1']),
      requiresHumanSignOff: true,
      autoReversalAllowed: false,
      resolutionSummary: `Treasury top-up authorization recorded for the ${corridor.code} corridor (${transaction.agentName ?? 'super-agent'}): restore float above ${formatMoney(corridor.minAgentFloat, corridor)} and release the ${amountLabel} settlement to ${transaction.merchantName} under SOP-4.3.`,
    };
  }

  const fallbackChecks: ComplianceCheck[] = [
    {
      id: 'manual-review',
      label: 'Manual compliance classification required',
      passed: false,
      detail: `Unclassified error code ${String(transaction.errorCode)} requires manual review.`,
      clause: 'SOP-1.1',
    },
  ];
  return {
    ...base,
    decision: 'COMPLIANCE_REVIEW_REQUIRED',
    confidence: 'AMBER',
    badgeLabel: 'COMPLIANCE REVIEW REQUIRED',
    recommendedAction: 'HUMAN_SIGNOFF',
    headline: 'Manual compliance review required',
    rationale: 'The dispute does not match a standard SOP-4.1 auto-reversal path. A human reviewer must classify the error before any funds move.',
    checks: fallbackChecks,
    citations: citationFor(policy, ['SOP-1.1', 'SOP-6.2', 'SOP-6.1']),
    requiresHumanSignOff: true,
    autoReversalAllowed: false,
    resolutionSummary: `Manual review required for ${amountLabel} (${transaction.transactionId}); no funds moved.`,
  };
}

async function buildDisputeContext(
  dispute: DisputeRecord,
  transaction: TransactionRecord,
  policy: PolicyDocument,
  corridors: Record<CurrencyCode, CorridorConfig>,
): Promise<DisputeContext> {
  const corridor = corridors[transaction.corridor];
  if (!corridor) {
    throw new Error(`No corridor configuration for ${transaction.corridor}`);
  }
  const assessment = assessDispute(dispute, transaction, policy, corridors);
  const auditTrail = await getAuditTrail(dispute.issueKey);
  const approvalRecord = auditTrail.find((record) => record.action === 'REVERSAL_APPROVED');
  return {
    dispute,
    transaction,
    corridor,
    policy,
    assessment,
    auditTrail,
    alreadyApproved: Boolean(approvalRecord),
    approvalRecord,
  };
}

export async function getAuditTrail(issueKey: string): Promise<AuditRecord[]> {
  const records = await store.getAllAuditRecords();
  return records
    .filter((record) => record.issueKey.toUpperCase() === issueKey.toUpperCase())
    .sort((a, b) => b.sequence - a.sequence);
}

function syntheticDispute(
  issueKey: string,
  transaction: TransactionRecord,
  summary: string,
  overrides: Partial<DisputeRecord> = {},
): DisputeRecord {
  const createdAt = overrides.createdAt ?? nowIso();
  const priority = overrides.priority ?? 'P2';
  const slaHours = priority === 'P1' ? 4 : 8;
  return {
    issueKey,
    transactionId: transaction.transactionId,
    corridor: transaction.corridor,
    errorCode: transaction.errorCode,
    priority,
    summary,
    createdAt,
    slaDueAt: addMinutesIso(createdAt, slaHours * 60),
    source: 'jira',
    status: 'OPEN',
    ...overrides,
  };
}

export async function getDisputeContext(issueKeyInput: string): Promise<DisputeContext | null> {
  const issueKey = normalizeIssueKey(issueKeyInput);
  if (!issueKey) {
    return null;
  }
  const { policy, corridors } = await ensurePolicyAndCorridors();
  let dispute = await store.getDispute(issueKey);

  if (!dispute) {
    let issue: atlassian.JiraIssueInfo;
    try {
      issue = await atlassian.getJiraIssue(issueKey);
    } catch {
      return null;
    }
    const haystack = `${issue.summary} ${issue.descriptionText}`.toUpperCase();
    const matches = Array.from(new Set(haystack.match(/\bMOMO-[A-Z]{3}-[A-Z0-9]{4,10}\b/g) ?? []));
    for (const transactionId of matches) {
      const transaction = await store.getTransaction(transactionId);
      if (!transaction) {
        continue;
      }
      const isDuplicate = transaction.settled || transaction.errorCode === 'STATUS_SETTLED_DUP';
      dispute = syntheticDispute(issue.key, transaction, issue.summary, {
        errorCode: isDuplicate ? 'STATUS_SETTLED_DUP' : transaction.errorCode,
        priority: isDuplicate ? 'P2' : 'P2',
        createdAt: issue.created ?? nowIso(),
        assigneeName: issue.assigneeName,
        assigneeAccountId: issue.assigneeAccountId,
        reporterName: issue.reporterName,
        source: 'jira',
        issueUrl: issue.issueUrl,
      });
      await store.saveDispute(dispute);
      break;
    }
  }

  if (!dispute) {
    return null;
  }
  const transaction = await store.getTransaction(dispute.transactionId);
  if (!transaction) {
    return null;
  }
  return buildDisputeContext(dispute, transaction, policy, corridors);
}

export async function findDisputeContextByReference(params: {
  issueKey?: string;
  transactionId?: string;
}): Promise<DisputeContext | null> {
  const issueKey = normalizeIssueKey(params.issueKey);
  if (issueKey) {
    const context = await getDisputeContext(issueKey);
    if (context) {
      return context;
    }
  }

  const transactionId = normalizeTransactionId(params.transactionId);
  if (!transactionId) {
    return null;
  }

  const { policy, corridors } = await ensurePolicyAndCorridors();
  const transaction = await store.getTransaction(transactionId);
  if (!transaction) {
    return null;
  }

  const seed = await store.getSeedState();
  const linkedTicket = seed?.tickets.find((ticket) => ticket.transactionId === transactionId);
  if (linkedTicket) {
    const linked = await getDisputeContext(linkedTicket.issueKey);
    if (linked) {
      return linked;
    }
  }

  const isDuplicate = transaction.settled || transaction.errorCode === 'STATUS_SETTLED_DUP';
  const dispute = syntheticDispute(`UNLINKED-${transactionId.slice(-6)}`, transaction, `Unlinked ${transactionId}`, {
    errorCode: isDuplicate ? 'STATUS_SETTLED_DUP' : transaction.errorCode,
    source: 'jira',
  });
  return buildDisputeContext(dispute, transaction, policy, corridors);
}

async function resolveActor(input: ActorInput | undefined, defaultRole: string): Promise<ResolvedActor> {
  const fallbackName = input?.name?.trim();
  try {
    const me = await atlassian.getMyself();
    return {
      accountId: me.accountId,
      name: fallbackName || me.displayName,
      role: input?.role || defaultRole,
    };
  } catch {
    return {
      accountId: input?.accountId ?? 'unknown',
      name: fallbackName || 'Atlassian User',
      role: input?.role || defaultRole,
    };
  }
}

function hashAuditRecord(record: Omit<AuditRecord, 'recordHash'>): string {
  const payload = {
    id: record.id,
    sequence: record.sequence,
    createdAt: record.createdAt,
    issueKey: record.issueKey,
    transactionId: record.transactionId,
    corridor: record.corridor,
    amount: record.amount,
    currency: record.currency,
    action: record.action,
    decision: record.decision,
    actorAccountId: record.actorAccountId,
    actorName: record.actorName,
    actorRole: record.actorRole,
    policyTitle: record.policyTitle,
    policyClauses: record.policyClauses,
    rationale: record.rationale,
    resolutionSummary: record.resolutionSummary,
    previousHash: record.previousHash,
  };
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}


async function createConfluencePageWithUniqueTitle(params: {
  spaceKey: string;
  title: string;
  html: string;
  parentPageId?: string;
  siteUrl?: string;
}): Promise<{ id: string; url?: string }> {
  try {
    return await atlassian.createConfluencePage(params);
  } catch (error) {
    const message = describeError(error).toLowerCase();
    const isTitleConflict =
      error instanceof atlassian.AtlassianApiError &&
      error.status === 400 &&
      (message.includes('title already exists') || message.includes('same title'));
    if (!isTitleConflict) {
      throw error;
    }
    const alternateTitle = `${params.title} — Judging Demo`;
    return atlassian.createConfluencePage({ ...params, title: alternateTitle });
  }
}

async function ensureAuditLogPage(state: SeedState, siteUrl?: string): Promise<void> {
  if (state.auditLogPageId) {
    return;
  }
  let spaceKey = state.spaceKey;
  if (!spaceKey) {
    const spaces = await atlassian.listConfluenceSpaces();
    spaceKey = spaces[0]?.key;
  }
  if (!spaceKey) {
    throw new Error('No Confluence global space is available for the audit log page.');
  }
  const page = await createConfluencePageWithUniqueTitle({
    spaceKey,
    title: AUDIT_LOG_TITLE,
    html: buildAuditLogPageHtml(),
    parentPageId: state.policyPageId,
    siteUrl: siteUrl ?? state.siteUrl,
  });
  state.spaceKey = spaceKey;
  state.auditLogPageId = page.id;
  state.auditLogPageUrl = page.url;
  await store.saveSeedState(state);
  try {
    await atlassian.addConfluenceLabels(page.id, ['momo-audit-log', 'momo-compliance', 'treasury-sop']);
  } catch {
    // Labels are a discovery aid only; the audit page itself is already created.
  }
}

async function appendAuditRowToConfluence(record: AuditRecord, siteUrl?: string): Promise<{ appended: boolean; url?: string }> {
  const state = await store.getSeedState();
  if (!state) {
    return { appended: false };
  }
  try {
    await ensureAuditLogPage(state, siteUrl);
    const pageId = state.auditLogPageId;
    if (!pageId) {
      return { appended: false };
    }
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const page = await atlassian.getConfluencePage(pageId, siteUrl ?? state.siteUrl);
        const updatedHtml = appendAuditRowToHtml(page.bodyHtml, record);
        await atlassian.updateConfluencePage({
          pageId,
          title: page.title,
          html: updatedHtml,
          versionNumber: page.versionNumber + 1,
          spaceKey: page.spaceKey ?? state.spaceKey,
          message: `MoMoOps audit #${record.sequence}: ${record.action} for ${record.issueKey}`,
        });
        return { appended: true, url: page.url ?? state.auditLogPageUrl };
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  } catch (error) {
    console.error(`MoMoOps: Confluence audit row append failed for ${record.issueKey}: ${describeError(error)}`);
    return { appended: false, url: state.auditLogPageUrl };
  }
}

async function postDisputeComment(issueKey: string, text: string): Promise<boolean> {
  const state = await store.getSeedState();
  const ticket = state?.tickets.find((item) => item.issueKey.toUpperCase() === issueKey.toUpperCase());
  if (ticket?.source === 'jsm') {
    try {
      await atlassian.postJsmInternalNote(issueKey, text);
      return true;
    } catch (error) {
      console.error(`MoMoOps: JSM internal note failed for ${issueKey}, trying Jira comment: ${describeError(error)}`);
    }
  }
  try {
    await atlassian.postJiraComment(issueKey, text);
    return true;
  } catch (error) {
    console.error(`MoMoOps: Jira comment failed for ${issueKey}: ${describeError(error)}`);
    return false;
  }
}

interface AppendAuditInput {
  context: DisputeContext;
  action: AuditAction;
  actor: ResolvedActor;
  rationale?: string;
  resolutionSummary?: string;
  postComment: boolean;
  siteUrl?: string;
}

async function appendAuditRecord(input: AppendAuditInput): Promise<AuditRecord> {
  const { context, action, actor } = input;
  const index = await store.getAuditIndex();
  const existing = await store.getAllAuditRecords();
  const sequence = Math.max(index.length, existing.length) + 1;
  const previousHash = existing.length > 0 ? existing[existing.length - 1]!.recordHash : GENESIS_HASH;
  const id = `aud-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;
  const createdAt = nowIso();
  const policyClauses = context.assessment.citations.map((citation) => citation.clause);
  if (!policyClauses.includes('SOP-6.1')) {
    policyClauses.push('SOP-6.1');
  }
  const rationale = input.rationale?.trim() || context.assessment.rationale;
  const resolutionSummary = input.resolutionSummary?.trim() || context.assessment.resolutionSummary;

  const unsigned: Omit<AuditRecord, 'recordHash'> = {
    id,
    sequence,
    createdAt,
    issueKey: context.dispute.issueKey,
    transactionId: context.transaction.transactionId,
    corridor: context.transaction.corridor,
    amount: context.transaction.amount,
    currency: context.transaction.corridor,
    action,
    decision: context.assessment.decision,
    actorAccountId: actor.accountId,
    actorName: actor.name,
    actorRole: actor.role,
    policyTitle: context.policy.title,
    policyClauses,
    rationale,
    resolutionSummary,
    previousHash,
    confluenceRowAppended: false,
    jiraCommentPosted: false,
  };
  const record: AuditRecord = {
    ...unsigned,
    recordHash: hashAuditRecord(unsigned),
  };

  await store.saveAuditRecord(record);
  const nextIndex = [...index, id];
  await store.saveAuditIndex(nextIndex);

  const confluenceResult = await appendAuditRowToConfluence(record, input.siteUrl);
  if (confluenceResult.appended) {
    record.confluenceRowAppended = true;
    record.confluencePageUrl = confluenceResult.url;
  }

  if (input.postComment) {
    const commentText = buildResolutionComment(record, context.assessment, {
      auditLogPageUrl: record.confluencePageUrl ?? (await store.getSeedState())?.auditLogPageUrl,
    });
    record.jiraCommentPosted = await postDisputeComment(record.issueKey, commentText);
  }

  if (record.confluenceRowAppended || record.jiraCommentPosted) {
    await store.saveAuditRecord(record);
  }
  return record;
}

export interface AuditRunResult {
  context: DisputeContext;
  record: AuditRecord;
}

export async function runComplianceAudit(issueKey: string, actorInput?: ActorInput, siteUrl?: string): Promise<AuditRunResult | null> {
  const context = await getDisputeContext(issueKey);
  if (!context) {
    return null;
  }
  const actor = await resolveActor(actorInput, 'Rovo Compliance Triage Officer');
  const record = await appendAuditRecord({
    context,
    action: 'ROVO_AUDIT',
    actor,
    rationale: context.assessment.rationale,
    resolutionSummary: `No funds moved by this audit. ${context.assessment.resolutionSummary}`,
    postComment: true,
    siteUrl,
  });
  const refreshed = await getDisputeContext(issueKey);
  return refreshed ? { context: refreshed, record } : null;
}

export type ApprovalOutcome = 'approved' | 'already_approved' | 'confirmation_required' | 'blocked' | 'not_found';

export interface ApprovalResult {
  outcome: ApprovalOutcome;
  message: string;
  context?: DisputeContext;
  record?: AuditRecord;
}

export async function approveAndLogReversal(params: {
  issueKey: string;
  confirmed?: boolean;
  note?: string;
  actor?: ActorInput;
  siteUrl?: string;
}): Promise<ApprovalResult> {
  const context = await getDisputeContext(params.issueKey);
  if (!context) {
    return { outcome: 'not_found', message: `No mobile money dispute is linked to ${params.issueKey}.` };
  }
  if (context.alreadyApproved && context.approvalRecord) {
    return {
      outcome: 'already_approved',
      message: `Reversal was already approved in audit record #${context.approvalRecord.sequence}. No second payout was created.`,
      context,
      record: context.approvalRecord,
    };
  }
  if (context.assessment.decision === 'BLOCKED') {
    return {
      outcome: 'blocked',
      message: 'Reversal is blocked: this transaction is already settled or flagged as a duplicate under SOP-5.1. No funds were moved.',
      context,
    };
  }
  if (context.assessment.decision === 'COMPLIANCE_REVIEW_REQUIRED' && !params.confirmed) {
    return {
      outcome: 'confirmation_required',
      message: context.assessment.recommendedAction === 'TREASURY_TOPUP'
        ? 'Human Treasury sign-off is required before authorizing this float top-up. Review the policy citations, then confirm.'
        : 'Human Compliance Officer sign-off is required before this reversal can be logged. Review the policy citations, then confirm.',
      context,
    };
  }

  const isHumanSignOff = context.assessment.decision === 'COMPLIANCE_REVIEW_REQUIRED';
  const actor = await resolveActor(
    {
      accountId: params.actor?.accountId,
      name: params.actor?.name,
      role: isHumanSignOff ? 'Human Compliance / Treasury Approver (sign-off)' : 'Rovo Compliance Triage Officer (automated control)',
    },
    'Rovo Compliance Triage Officer',
  );
  const note = params.note?.trim();
  const rationale = note ? `${context.assessment.rationale} Approver note: ${note}` : context.assessment.rationale;
  const record = await appendAuditRecord({
    context,
    action: 'REVERSAL_APPROVED',
    actor,
    rationale,
    resolutionSummary: context.assessment.resolutionSummary,
    postComment: true,
    siteUrl: params.siteUrl,
  });

  const now = record.createdAt;
  const transaction = { ...context.transaction };
  const dispute = { ...context.dispute };
  if (transaction.errorCode === 'ERR_AGENT_FLOAT_LOW') {
    transaction.status = 'SETTLEMENT_RELEASE_QUEUED';
    dispute.status = 'RESOLVED';
  } else {
    transaction.status = 'REVERSED';
    transaction.reversedAt = now;
    transaction.settled = false;
    dispute.status = 'REVERSED';
  }
  dispute.resolvedAt = now;
  await store.saveTransaction(transaction);
  await store.saveDispute(dispute);

  const refreshed = await getDisputeContext(params.issueKey);
  return {
    outcome: 'approved',
    message: context.assessment.recommendedAction === 'TREASURY_TOPUP'
      ? `Treasury top-up authorization logged as audit record #${record.sequence}. Settlement release is queued; no duplicate payout was created.`
      : `Reversal approved and logged as audit record #${record.sequence}. A second approval is now blocked to prevent double payout.`,
    context: refreshed ?? context,
    record,
  };
}

export async function logRejectionOrEscalation(params: {
  issueKey: string;
  action: 'REVERSAL_REJECTED' | 'ESCALATED';
  note?: string;
  actor?: ActorInput;
  siteUrl?: string;
}): Promise<{ context: DisputeContext; record: AuditRecord; alreadyRecorded: boolean } | null> {
  const context = await getDisputeContext(params.issueKey);
  if (!context) {
    return null;
  }
  const existing = context.auditTrail.find((record) => record.action === params.action);
  if (existing) {
    return { context, record: existing, alreadyRecorded: true };
  }
  const actor = await resolveActor(params.actor, 'Rovo Compliance Triage Officer');
  const note = params.note?.trim();
  const isEscalation = params.action === 'ESCALATED';
  const defaultRationale = isEscalation
    ? `Escalated to a named human approver. ${context.assessment.rationale}`
    : `Reversal rejected. ${context.assessment.rationale}`;
  const resolutionSummary = isEscalation
    ? `Escalation recorded; no funds moved. ${context.assessment.resolutionSummary}`
    : `Reversal refused; no funds moved. ${context.assessment.resolutionSummary}`;
  const record = await appendAuditRecord({
    context,
    action: params.action,
    actor,
    rationale: note ? `${defaultRationale} Disposition note: ${note}` : defaultRationale,
    resolutionSummary,
    postComment: true,
    siteUrl: params.siteUrl,
  });

  if (!context.alreadyApproved) {
    const dispute = { ...context.dispute };
    dispute.status = params.action === 'ESCALATED' ? 'ESCALATED' : 'BLOCKED';
    await store.saveDispute(dispute);
  }
  const refreshed = await getDisputeContext(params.issueKey);
  return { context: refreshed ?? context, record, alreadyRecorded: false };
}

function ticketLabelsFor(corridor: CurrencyCode, errorCode: ErrorCode, priority: string): string[] {
  return [
    'momo-dispute',
    `corridor-${corridor.toLowerCase()}`,
    `error-${errorCode.toLowerCase()}`,
    `priority-${priority.toLowerCase()}`,
  ];
}

function ticketDescription(scenario: (typeof SCENARIO_SEEDS)[number]): string {
  const corridor = CORRIDOR_POLICIES_SAFE(scenario.transaction.corridor);
  const lines = [
    ...scenario.descriptionLines,
    '',
    `Transaction ID: ${scenario.transaction.transactionId}`,
    `Corridor: ${scenario.transaction.corridor} (${corridor.country}) — ${scenario.transaction.provider}`,
    `Amount: ${scenario.transaction.corridor} ${scenario.transaction.amount.toLocaleString('en-US')} (fee ${scenario.transaction.corridor} ${scenario.transaction.fee.toLocaleString('en-US')})`,
    `Telco reference: ${scenario.transaction.telcoReference}`,
    `Error code: ${scenario.transaction.errorCode}`,
    `Customer wallet debited: ${scenario.transaction.walletDebited ? 'YES' : 'NO'}`,
    `Merchant settled: ${scenario.transaction.settled ? 'YES' : 'NO'}`,
    `Priority / SLA: ${scenario.priority} / ${scenario.slaHours} hours`,
    '',
    'Raised by the MoMoOps Guardian one-click demo seeder. Open the MoMoOps Guardian issue panel to audit and reconcile.',
  ];
  return lines.join('\n');
}

function CORRIDOR_POLICIES_SAFE(code: CurrencyCode): CorridorConfig {
  return getCorridorConfigs()[code];
}

interface JsmTarget {
  serviceDeskId: string;
  requestTypeId: string;
}

async function discoverJsmTarget(warnings: string[]): Promise<JsmTarget | null> {
  try {
    const desks = await atlassian.listJsmServiceDesks();
    const desk = desks[0];
    if (!desk) {
      return null;
    }
    const requestTypes = await atlassian.listJsmRequestTypes(desk.id);
    const preferred =
      requestTypes.find((type) => /something.?s broken|support|general|service request|incident|dispute/i.test(type.name)) ??
      requestTypes[0];
    if (!preferred) {
      warnings.push(`JSM service desk ${desk.projectKey} has no request types; falling back to Jira issue creation.`);
      return null;
    }
    return { serviceDeskId: desk.id, requestTypeId: preferred.id };
  } catch (error) {
    warnings.push(`JSM service desk discovery failed: ${describeError(error)}. Falling back to Jira issue creation.`);
    return null;
  }
}

interface JiraTarget {
  projectKey: string;
  issueTypeId: string;
}

async function discoverJiraTarget(warnings: string[]): Promise<JiraTarget | null> {
  try {
    const projects = await atlassian.listJiraProjects();
    if (projects.length === 0) {
      warnings.push('No Jira project is available for demo tickets.');
      return null;
    }
    const project =
      projects.find((item) => /MOMO|SUP|SD|SERV|ITSM|OPS/i.test(item.key)) ?? projects[0]!;
    const issueTypes = await atlassian.getJiraProjectIssueTypes(project.key);
    const creatable = issueTypes.filter((type) => !type.subtask);
    const issueType =
      creatable.find((type) => /^(Task|Support|Service Request|General|Bug)$/i.test(type.name)) ?? creatable[0];
    if (!issueType) {
      warnings.push(`Jira project ${project.key} has no creatable issue types.`);
      return null;
    }
    return { projectKey: project.key, issueTypeId: issueType.id };
  } catch (error) {
    warnings.push(`Jira fallback discovery failed: ${describeError(error)}`);
    return null;
  }
}

function uniqueWarnings(warnings: string[]): string[] {
  return Array.from(new Set(warnings.filter(Boolean)));
}

export async function seedDemoEnvironment(input: { accountId?: string; siteUrl?: string } = {}): Promise<SeedResult> {
  const now = nowIso();
  const existing = await store.getSeedState();
  const { policy, corridors } = await ensurePolicyAndCorridors();

  let seededByAccountId = input.accountId ?? existing?.seededByAccountId ?? 'unknown';
  let seededByName = existing?.seededByName ?? 'MoMoOps Demo Operator';
  try {
    const me = await atlassian.getMyself();
    seededByAccountId = me.accountId;
    seededByName = me.displayName;
  } catch {
    // Keep the fallback identity so seeding can still run in a restricted environment.
  }

  let siteUrl = input.siteUrl?.replace(/\/$/, '') || existing?.siteUrl;
  if (!siteUrl) {
    siteUrl = await atlassian.getServerInfoBaseUrl();
  }

  const settledRegistry = await store.getSettledRegistry();
  if (!settledRegistry.includes(SETTLED_REGISTRY_SEED.transactionId)) {
    const settledTx: TransactionRecord = {
      transactionId: SETTLED_REGISTRY_SEED.transactionId,
      telcoReference: SETTLED_REGISTRY_SEED.telcoReference,
      corridor: SETTLED_REGISTRY_SEED.corridor,
      provider: SETTLED_REGISTRY_SEED.provider,
      amount: SETTLED_REGISTRY_SEED.amount,
      fee: SETTLED_REGISTRY_SEED.fee,
      customerName: SETTLED_REGISTRY_SEED.customerName,
      merchantName: SETTLED_REGISTRY_SEED.merchantName,
      errorCode: SETTLED_REGISTRY_SEED.errorCode,
      walletDebited: SETTLED_REGISTRY_SEED.walletDebited,
      settled: SETTLED_REGISTRY_SEED.settled,
      status: SETTLED_REGISTRY_SEED.status,
      createdAt: addMinutesIso(now, -SETTLED_REGISTRY_SEED.createdMinutesAgo),
      settledAt: addMinutesIso(now, -SETTLED_REGISTRY_SEED.settledMinutesAgo),
    };
    await store.saveTransaction(settledTx);
    await store.saveSettledRegistry([...settledRegistry, settledTx.transactionId]);
  }

  const fullySeeded =
    Boolean(existing) &&
    existing!.tickets.length >= SCENARIO_SEEDS.length &&
    Boolean(existing!.policyPageId) &&
    Boolean(existing!.auditLogPageId);

  if (fullySeeded && existing) {
    return {
      state: existing,
      alreadySeeded: true,
      created: { policyPage: false, tickets: 0, auditLogPage: false },
      warnings: existing.warnings,
      message: `Demo environment is already seeded: ${existing.tickets.length} JSM dispute tickets, the Confluence SOP and the reconciliation audit log are ready.`,
    };
  }

  const state: SeedState = existing
    ? { ...existing, tickets: [...existing.tickets], warnings: [] }
    : {
        seededAt: now,
        seededByAccountId,
        seededByName,
        siteUrl,
        tickets: [],
        warnings: [],
        version: 1,
      };
  state.seededByAccountId = seededByAccountId;
  state.seededByName = seededByName;
  if (siteUrl) {
    state.siteUrl = siteUrl;
  }
  const created = { policyPage: false, tickets: 0, auditLogPage: false };

  if (!state.policyPageId) {
    try {
      const spaces = await atlassian.listConfluenceSpaces();
      const space =
        spaces.find((item) => /^(OPS|SUP|ITSM|MOMO|DEMO|DS|TEAM|ENG)$/i.test(item.key)) ?? spaces[0];
      if (!space) {
        throw new Error('No Confluence global space is available to host the policy page.');
      }
      state.spaceKey = space.key;
      const page = await createConfluencePageWithUniqueTitle({
        spaceKey: space.key,
        title: POLICY_TITLE,
        html: buildPolicyPageHtml(policy, corridors),
        siteUrl,
      });
      state.policyPageId = page.id;
      state.policyPageUrl = page.url;
      created.policyPage = true;
      try {
        await atlassian.addConfluenceLabels(page.id, ['momo-compliance', 'treasury-sop', 'ugx', 'kes', 'tzs', 'aml']);
      } catch (error) {
        state.warnings.push(`Policy page created, but labels could not be added: ${describeError(error)}`);
      }
      policy.pageId = page.id;
      policy.pageUrl = page.url;
      await store.savePolicy(policy);
      await store.saveSeedState(state);
    } catch (error) {
      state.warnings.push(
        `Confluence policy page was not created: ${describeError(error)}. MoMoOps continues with the cached SOP snapshot in Forge storage.`,
      );
    }
  }

  if (!state.auditLogPageId) {
    try {
      if (!state.spaceKey) {
        const spaces = await atlassian.listConfluenceSpaces();
        state.spaceKey = spaces[0]?.key;
      }
      if (!state.spaceKey) {
        throw new Error('No Confluence global space is available for the audit log page.');
      }
      const page = await createConfluencePageWithUniqueTitle({
        spaceKey: state.spaceKey,
        title: AUDIT_LOG_TITLE,
        html: buildAuditLogPageHtml(),
        parentPageId: state.policyPageId,
        siteUrl,
      });
      state.auditLogPageId = page.id;
      state.auditLogPageUrl = page.url;
      created.auditLogPage = true;
      try {
        await atlassian.addConfluenceLabels(page.id, ['momo-audit-log', 'momo-compliance', 'treasury-sop']);
      } catch {
        // Discovery labels are optional.
      }
      await store.saveSeedState(state);
    } catch (error) {
      state.warnings.push(`Confluence reconciliation audit log page was not created: ${describeError(error)}. Audit rows remain hash-chained in Forge storage.`);
    }
  }

  let jsmTarget: JsmTarget | null | undefined;
  let jiraTarget: JiraTarget | null | undefined;

  for (const scenario of SCENARIO_SEEDS) {
    if (state.tickets.some((ticket) => ticket.transactionId === scenario.transaction.transactionId)) {
      continue;
    }
    const createdAt = addMinutesIso(now, -scenario.createdMinutesAgo);
    const transaction: TransactionRecord = {
      ...scenario.transaction,
      createdAt,
    };
    const description = ticketDescription(scenario);
    const labels = scenario.labels.length > 0 ? scenario.labels : ticketLabelsFor(transaction.corridor, transaction.errorCode, scenario.priority);

    let createdIssue: atlassian.CreatedIssue | undefined;
    let source: 'jsm' | 'jira' = 'jsm';

    if (jsmTarget === undefined) {
      jsmTarget = await discoverJsmTarget(state.warnings);
    }
    if (jsmTarget) {
      try {
        createdIssue = await atlassian.createJsmRequest({
          serviceDeskId: jsmTarget.serviceDeskId,
          requestTypeId: jsmTarget.requestTypeId,
          summary: scenario.summary,
          description,
          siteUrl,
        });
        try {
          await atlassian.updateJiraIssue(createdIssue.issueKey, { labels });
        } catch (error) {
          state.warnings.push(`Labels could not be added to ${createdIssue.issueKey}: ${describeError(error)}`);
        }
        try {
          await atlassian.updateJiraIssue(createdIssue.issueKey, { assignee: { accountId: seededByAccountId } });
        } catch (error) {
          state.warnings.push(`Assignee could not be set on ${createdIssue.issueKey}: ${describeError(error)}`);
        }
      } catch (error) {
        state.warnings.push(`JSM request creation failed for ${scenario.transaction.transactionId}: ${describeError(error)}. Trying a Jira issue fallback.`);
        createdIssue = undefined;
      }
    }

    if (!createdIssue) {
      source = 'jira';
      if (jiraTarget === undefined) {
        jiraTarget = await discoverJiraTarget(state.warnings);
      }
      if (jiraTarget) {
        try {
          createdIssue = await atlassian.createJiraIssue({
            projectKey: jiraTarget.projectKey,
            issueTypeId: jiraTarget.issueTypeId,
            summary: scenario.summary,
            description,
            labels,
          });
          try {
            await atlassian.updateJiraIssue(createdIssue.issueKey, { assignee: { accountId: seededByAccountId } });
          } catch (error) {
            state.warnings.push(`Assignee could not be set on ${createdIssue.issueKey}: ${describeError(error)}`);
          }
        } catch (error) {
          state.warnings.push(`Jira fallback issue creation failed for ${scenario.transaction.transactionId}: ${describeError(error)}`);
        }
      }
    }

    if (!createdIssue) {
      continue;
    }

    const issueUrl = createdIssue.url ?? (siteUrl ? `${siteUrl}/browse/${createdIssue.issueKey}` : undefined);
    const dispute: DisputeRecord = {
      issueKey: createdIssue.issueKey,
      transactionId: transaction.transactionId,
      corridor: transaction.corridor,
      errorCode: transaction.errorCode,
      priority: scenario.priority,
      summary: scenario.summary,
      createdAt,
      slaDueAt: addMinutesIso(createdAt, scenario.slaHours * 60),
      assigneeName: seededByName,
      assigneeAccountId: seededByAccountId,
      reporterName: seededByName,
      source,
      issueUrl,
      status: 'OPEN',
    };
    await store.saveTransaction(transaction);
    await store.saveDispute(dispute);

    const ref: SeededTicketRef = {
      issueKey: createdIssue.issueKey,
      transactionId: transaction.transactionId,
      corridor: transaction.corridor,
      errorCode: transaction.errorCode,
      summary: scenario.summary,
      priority: scenario.priority,
      url: issueUrl,
      source,
    };
    state.tickets.push(ref);
    created.tickets += 1;
    await store.saveSeedState(state);
  }

  state.warnings = uniqueWarnings(state.warnings);
  await store.saveSeedState(state);

  const alreadySeeded = created.tickets === 0 && !created.policyPage && !created.auditLogPage;
  const message = alreadySeeded
    ? 'Demo environment was already seeded; no duplicate pages or tickets were created.'
    : `Seeded ${created.tickets} dispute ticket${created.tickets === 1 ? '' : 's'}, ${created.policyPage ? 'the Confluence SOP page' : 'the cached SOP'}, and ${created.auditLogPage ? 'the reconciliation audit log page' : 'the Forge audit log'}.`;
  return {
    state,
    alreadySeeded,
    created,
    warnings: state.warnings,
    message,
  };
}

export async function getDisputeRows(): Promise<{
  rows: DisputeRow[];
  contexts: DisputeContext[];
  policy: PolicyDocument;
  corridors: Record<CurrencyCode, CorridorConfig>;
  seed?: SeedState;
}> {
  const { policy, corridors } = await ensurePolicyAndCorridors();
  const seed = await store.getSeedState();
  const contexts: DisputeContext[] = [];
  if (seed) {
    for (const ticket of seed.tickets) {
      const context = await getDisputeContext(ticket.issueKey);
      if (context) {
        contexts.push(context);
      }
    }
  }
  const nowMs = Date.now();
  const rows: DisputeRow[] = contexts.map((context) => ({
    issueKey: context.dispute.issueKey,
    transactionId: context.transaction.transactionId,
    corridor: context.dispute.corridor,
    amount: context.transaction.amount,
    errorCode: context.dispute.errorCode,
    priority: context.dispute.priority,
    decision: context.assessment.decision,
    badgeLabel: context.assessment.badgeLabel,
    confidence: context.assessment.confidence,
    slaDueAt: context.dispute.slaDueAt,
    slaMinutesRemaining: Math.round((Date.parse(context.dispute.slaDueAt) - nowMs) / 60_000),
    status: context.dispute.status,
    url: context.dispute.issueUrl,
    assigneeName: context.dispute.assigneeName,
  }));
  const priorityRank = { P1: 0, P2: 1, P3: 2 } as const;
  rows.sort((a, b) => {
    const aOpen = a.status === 'OPEN' ? 0 : 1;
    const bOpen = b.status === 'OPEN' ? 0 : 1;
    if (aOpen !== bOpen) {
      return aOpen - bOpen;
    }
    if (priorityRank[a.priority] !== priorityRank[b.priority]) {
      return priorityRank[a.priority] - priorityRank[b.priority];
    }
    return Date.parse(a.slaDueAt) - Date.parse(b.slaDueAt);
  });
  return { rows, contexts, policy, corridors, seed };
}

export interface QueueSnapshot {
  seeded: boolean;
  generatedAt: string;
  filterCurrency: CurrencyCode | 'ALL';
  openHighPriorityDisputes: DisputeRow[];
  totalExposureByCurrency: CurrencyExposure[];
  totalOpenExposureUsd: number;
  totalOpenDisputes: number;
}

export async function getQueueSnapshot(currency?: CurrencyCode): Promise<QueueSnapshot> {
  const { rows, corridors, seed } = await getDisputeRows();
  const filterCurrency: CurrencyCode | 'ALL' = currency ?? 'ALL';
  const openRows = rows.filter((row) => row.status === 'OPEN' && (filterCurrency === 'ALL' || row.corridor === filterCurrency));
  const exposureMap = new Map<CurrencyCode, CurrencyExposure>();
  for (const code of SUPPORTED_CURRENCIES) {
    if (filterCurrency === 'ALL' || filterCurrency === code) {
      exposureMap.set(code, { currency: code, amount: 0, usdEquivalent: 0, count: 0 });
    }
  }
  for (const row of openRows) {
    const corridor = corridors[row.corridor];
    const entry = exposureMap.get(row.corridor);
    if (!corridor || !entry) {
      continue;
    }
    entry.amount += row.amount;
    entry.count += 1;
    entry.usdEquivalent = round(entry.usdEquivalent + row.amount / corridor.usdRate, 2);
  }
  const exposure = Array.from(exposureMap.values());
  return {
    seeded: Boolean(seed && seed.tickets.length > 0),
    generatedAt: nowIso(),
    filterCurrency,
    openHighPriorityDisputes: openRows.filter((row) => row.priority === 'P1' || row.priority === 'P2'),
    totalExposureByCurrency: exposure,
    totalOpenExposureUsd: round(exposure.reduce((sum, item) => sum + item.usdEquivalent, 0), 2),
    totalOpenDisputes: openRows.length,
  };
}

export async function getCommandCenterData(): Promise<CommandCenterData> {
  const generatedAt = nowIso();
  const { rows, contexts, policy, corridors, seed } = await getDisputeRows();
  const auditLogs = (await store.getAllAuditRecords()).sort((a, b) => b.sequence - a.sequence);

  if (!seed || rows.length === 0) {
    const corridorViews: CorridorHealthView[] = SUPPORTED_CURRENCIES.map((code) => {
      const corridor = corridors[code];
      return {
        ...corridor,
        coveragePct: round((corridor.floatBalance / corridor.minAgentFloat) * 100),
        openDisputes: 0,
        exposure: 0,
      };
    });
    return {
      seeded: false,
      generatedAt,
      policy,
      kpis: {
        openDisputes: 0,
        totalDisputes: 0,
        totalExposureUsd: 0,
        exposureByCurrency: [],
        slaCompliancePct: 100,
        slaMet: 0,
        slaTotal: 0,
        autoReversalRatePct: 0,
        approvedReversals: 0,
        auditRecords: auditLogs.length,
        blockedOrEscalated: 0,
      },
      corridors: corridorViews,
      disputes: [],
      auditLogs,
    };
  }

  const nowMs = Date.now();
  const exposureByCurrency: CurrencyExposure[] = SUPPORTED_CURRENCIES.map((code) => ({
    currency: code,
    amount: 0,
    usdEquivalent: 0,
    count: 0,
  }));
  const exposureLookup = new Map(exposureByCurrency.map((item) => [item.currency, item]));
  const openDisputes = rows.filter((row) => row.status === 'OPEN');

  for (const row of openDisputes) {
    const corridor = corridors[row.corridor];
    const entry = exposureLookup.get(row.corridor);
    if (!corridor || !entry) {
      continue;
    }
    entry.amount += row.amount;
    entry.count += 1;
    entry.usdEquivalent = round(entry.usdEquivalent + row.amount / corridor.usdRate, 2);
  }

  const slaTotal = rows.length;
  const slaMet = contexts.filter((context) => {
    const due = Date.parse(context.dispute.slaDueAt);
    const resolved = context.dispute.resolvedAt ? Date.parse(context.dispute.resolvedAt) : undefined;
    return resolved !== undefined ? resolved <= due : nowMs <= due;
  }).length;
  const approvedReversals = auditLogs.filter((record) => record.action === 'REVERSAL_APPROVED').length;
  const blockedOrEscalated = rows.filter(
    (row) => row.status === 'BLOCKED' || row.status === 'ESCALATED' || (row.status === 'OPEN' && row.confidence === 'RED'),
  ).length;

  const corridorViews: CorridorHealthView[] = SUPPORTED_CURRENCIES.map((code) => {
    const corridor = corridors[code];
    const openForCorridor = openDisputes.filter((row) => row.corridor === code);
    return {
      ...corridor,
      coveragePct: round((corridor.floatBalance / corridor.minAgentFloat) * 100),
      openDisputes: openForCorridor.length,
      exposure: openForCorridor.reduce((sum, row) => sum + row.amount, 0),
    };
  });

  return {
    seeded: true,
    generatedAt,
    seed,
    policy,
    kpis: {
      openDisputes: openDisputes.length,
      totalDisputes: rows.length,
      totalExposureUsd: round(exposureByCurrency.reduce((sum, item) => sum + item.usdEquivalent, 0), 2),
      exposureByCurrency,
      slaCompliancePct: slaTotal > 0 ? round((slaMet / slaTotal) * 100) : 100,
      slaMet,
      slaTotal,
      autoReversalRatePct: slaTotal > 0 ? round((approvedReversals / slaTotal) * 100) : 0,
      approvedReversals,
      auditRecords: auditLogs.length,
      blockedOrEscalated,
    },
    corridors: corridorViews,
    disputes: rows,
    auditLogs,
  };
}
