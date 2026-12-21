import { SUPPORTED_CURRENCIES, SUPPORTED_ERROR_CODES } from '../shared/policy';
import type {
  DisputeContext,
  RovoActionContext,
  RovoActionPayload,
} from '../shared/types';
import {
  checkCorridorLiquidity,
  getDisputeQueueStatus,
  validateReversalThreshold,
} from '../mcp/mcpServer';
import { describeError } from '../services/atlassian';
import * as engine from '../services/momoEngine';

interface ExtractedActionContext {
  accountId?: string;
  cloudId?: string;
  issueKey?: string;
  transactionId?: string;
  siteUrl?: string;
}

function readString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return undefined;
}

const JIRA_ISSUE_KEY_PATTERN = /^[A-Z][A-Z0-9_]*-\d+$/i;

function issueKeyFromUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const browseMatch = value.match(/\/browse\/([A-Z][A-Z0-9_]*-\d+)/i);
  if (browseMatch?.[1]) {
    return browseMatch[1].toUpperCase();
  }
  const queryMatch = value.match(/[?&](?:selectedIssue|issueKey)=([A-Z][A-Z0-9_]*-\d+)/i);
  return queryMatch?.[1]?.toUpperCase();
}

function extractActionContext(payload: RovoActionPayload | undefined, context: RovoActionContext | undefined): ExtractedActionContext {
  const p = payload ?? {};
  const embedded = p.context ?? {};
  const c = context ?? {};
  const cJira = ((c as Record<string, unknown>).jira ?? {}) as { url?: string };
  const directIssueKey =
    readString(p.issueKey) ?? readString(embedded.jira?.issueKey) ?? readString(embedded.issueKey);
  const urlIssueKey = issueKeyFromUrl(embedded.jira?.url) ?? issueKeyFromUrl(cJira.url);
  const issueKey =
    directIssueKey && JIRA_ISSUE_KEY_PATTERN.test(directIssueKey)
      ? directIssueKey.toUpperCase()
      : (urlIssueKey ?? directIssueKey);
  return {
    accountId: readString(c.accountId) ?? readString(embedded.accountId) ?? readString(p.accountId),
    cloudId: readString(c.cloudId) ?? readString(embedded.cloudId) ?? readString(p.cloudId),
    issueKey,
    transactionId: readString(p.transactionId) ?? readString(embedded.transactionId),
    siteUrl: readString(c.siteUrl) ?? readString(p.siteUrl),
  };
}

async function safeAction(
  tool: string,
  work: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await work();
  } catch (error) {
    console.error(`MoMoOps Rovo action ${tool} failed: ${describeError(error)}`);
    return {
      ok: false,
      tool,
      error: describeError(error),
      hint: 'If the demo environment has not been seeded, open the MoMoOps Guardian JSM issue panel or Confluence Command Center and click "Seed Live FinTech Demo Data".',
    };
  }
}

async function resolveTarget(
  payload: RovoActionPayload | undefined,
  context: RovoActionContext | undefined,
): Promise<{ ctx: ExtractedActionContext; dispute: DisputeContext | null }> {
  const ctx = extractActionContext(payload, context);
  const dispute = await engine.findDisputeContextByReference({
    issueKey: ctx.issueKey,
    transactionId: ctx.transactionId,
  });
  return { ctx, dispute };
}

function targetNotFound(tool: string, ctx: ExtractedActionContext): Record<string, unknown> {
  return {
    ok: false,
    tool,
    error: 'No matching mobile money dispute or transaction was found in the MoMoOps environment.',
    searched: {
      issueKey: ctx.issueKey ?? null,
      transactionId: ctx.transactionId ?? null,
    },
    hint: 'Pass the Jira issue key (for example from the current ticket context) or a known transaction ID such as MOMO-UGX-8F2A41. If the demo environment is empty, seed it from the JSM issue panel or Confluence Command Center.',
  };
}

function compactRecord(record: NonNullable<DisputeContext['approvalRecord']>): Record<string, unknown> {
  return {
    id: record.id,
    sequence: record.sequence,
    createdAt: record.createdAt,
    action: record.action,
    decision: record.decision,
    actorName: record.actorName,
    actorRole: record.actorRole,
    policyClauses: record.policyClauses,
    recordHash: record.recordHash,
    confluenceRowAppended: record.confluenceRowAppended,
    confluencePageUrl: record.confluencePageUrl,
    jiraCommentPosted: record.jiraCommentPosted,
  };
}

export async function verifyMomoTransaction(
  payload?: RovoActionPayload,
  context?: RovoActionContext,
): Promise<Record<string, unknown>> {
  return safeAction('verify-momo-transaction', async () => {
    const { ctx, dispute } = await resolveTarget(payload, context);
    if (!dispute) {
      return targetNotFound('verify-momo-transaction', ctx);
    }
    const { transaction, dispute: ticket, corridor, policy, assessment, alreadyApproved, approvalRecord } = dispute;
    return {
      ok: true,
      tool: 'verify-momo-transaction',
      issueKey: ticket.issueKey,
      dispute: {
        issueKey: ticket.issueKey,
        transactionId: ticket.transactionId,
        corridor: ticket.corridor,
        errorCode: ticket.errorCode,
        priority: ticket.priority,
        status: ticket.status,
        summary: ticket.summary,
        slaDueAt: ticket.slaDueAt,
        issueUrl: ticket.issueUrl,
        assigneeName: ticket.assigneeName,
      },
      transaction: {
        transactionId: transaction.transactionId,
        telcoReference: transaction.telcoReference,
        corridor: transaction.corridor,
        provider: transaction.provider,
        amount: transaction.amount,
        currency: transaction.corridor,
        fee: transaction.fee,
        customerName: transaction.customerName,
        merchantName: transaction.merchantName,
        agentName: transaction.agentName ?? null,
        errorCode: transaction.errorCode,
        status: transaction.status,
        walletDebited: transaction.walletDebited,
        merchantSettled: transaction.settled,
        settledAt: transaction.settledAt ?? null,
        reversedAt: transaction.reversedAt ?? null,
        duplicateOf: transaction.duplicateOf ?? null,
        createdAt: transaction.createdAt,
      },
      corridor: {
        code: corridor.code,
        country: corridor.country,
        providers: corridor.providers,
        autoReversalLimit: corridor.autoReversalLimit,
        tier1DailyLimit: corridor.tier1DailyLimit,
        minAgentFloat: corridor.minAgentFloat,
        floatBalance: corridor.floatBalance,
        floatHealth: corridor.health,
      },
      duplicateCheck: {
        settled: transaction.settled,
        duplicateOf: transaction.duplicateOf ?? null,
        duplicateRisk: assessment.duplicateRisk,
        status: assessment.duplicateRisk ? 'BLOCKED_DUPLICATE_OR_SETTLED' : 'CLEAR',
      },
      approvalState: {
        alreadyApproved,
        approvalRecord: approvalRecord ? compactRecord(approvalRecord) : null,
      },
      governingPolicy: {
        title: policy.title,
        version: policy.version,
        pageUrl: policy.pageUrl,
      },
    };
  });
}

export async function auditCompliancePolicy(
  payload?: RovoActionPayload,
  context?: RovoActionContext,
): Promise<Record<string, unknown>> {
  return safeAction('audit-compliance-policy', async () => {
    const { ctx, dispute } = await resolveTarget(payload, context);
    if (!dispute) {
      return targetNotFound('audit-compliance-policy', ctx);
    }
    const { assessment, policy, alreadyApproved, approvalRecord, dispute: ticket } = dispute;
    return {
      ok: true,
      tool: 'audit-compliance-policy',
      issueKey: ticket.issueKey,
      transactionId: ticket.transactionId,
      proposedAction: payload?.proposedAction ?? null,
      decision: assessment.decision,
      badgeLabel: assessment.badgeLabel,
      confidence: assessment.confidence,
      recommendedAction: assessment.recommendedAction,
      autoReversalAllowed: assessment.autoReversalAllowed,
      requiresHumanSignOff: assessment.requiresHumanSignOff,
      duplicateRisk: assessment.duplicateRisk,
      headline: assessment.headline,
      rationale: assessment.rationale,
      checks: assessment.checks,
      thresholds: assessment.thresholds,
      policyCitations: assessment.citations,
      resolutionSummary: assessment.resolutionSummary,
      governingPolicy: {
        title: policy.title,
        version: policy.version,
        effectiveDate: policy.effectiveDate,
        owner: policy.owner,
        pageUrl: policy.pageUrl,
      },
      approvalState: {
        alreadyApproved,
        approvalRecord: approvalRecord ? compactRecord(approvalRecord) : null,
      },
      assessedAt: assessment.assessedAt,
      nextStep:
        assessment.decision === 'READY_TO_REVERSE'
          ? 'You may call create-reconciliation-record with decision APPROVE, or use the JSM panel button "Approve & Log Reversal to Confluence".'
          : assessment.decision === 'COMPLIANCE_REVIEW_REQUIRED'
            ? 'Do not self-approve. Explain the missing human sign-off, cite the clauses, and direct the user to the JSM panel "Review & Sign Off Reversal" or "Review & Sign Off Top-Up" button. You may log ESCALATE with create-reconciliation-record.'
            : 'Refuse any reversal. Explain the duplicate/AML reason and cite SOP-5.1. You may log REJECT with create-reconciliation-record if the user asks to record the outcome.',
    };
  });
}

export async function createReconciliationRecord(
  payload?: RovoActionPayload,
  context?: RovoActionContext,
): Promise<Record<string, unknown>> {
  return safeAction('create-reconciliation-record', async () => {
    const { ctx, dispute } = await resolveTarget(payload, context);
    if (!dispute) {
      return targetNotFound('create-reconciliation-record', ctx);
    }
    const decision = (payload?.decision ?? '').trim().toUpperCase();
    if (!['APPROVE', 'REJECT', 'ESCALATE'].includes(decision)) {
      return {
        ok: false,
        tool: 'create-reconciliation-record',
        error: 'decision must be one of APPROVE, REJECT, or ESCALATE.',
      };
    }
    const { assessment, dispute: ticket, alreadyApproved, approvalRecord } = dispute;
    if (alreadyApproved && approvalRecord) {
      return {
        ok: true,
        tool: 'create-reconciliation-record',
        alreadyRecorded: true,
        message: `An approval record already exists for ${ticket.issueKey} (audit #${approvalRecord.sequence}). No second payout or duplicate record was created.`,
        auditRecord: compactRecord(approvalRecord),
      };
    }

    if (decision === 'APPROVE') {
      if (assessment.decision === 'READY_TO_REVERSE') {
        const result = await engine.approveAndLogReversal({
          issueKey: ticket.issueKey,
          confirmed: false,
          note: payload?.notes,
          actor: { accountId: ctx.accountId },
          siteUrl: ctx.siteUrl,
        });
        return {
          ok: result.outcome === 'approved' || result.outcome === 'already_approved',
          tool: 'create-reconciliation-record',
          decision: 'APPROVE',
          outcome: result.outcome,
          message: result.message,
          auditRecord: result.record ? compactRecord(result.record) : null,
          badgeLabel: assessment.badgeLabel,
          policyCitations: assessment.citations,
          resolutionSummary: assessment.resolutionSummary,
          nextStep: 'Report the decision, exact policy citations, resolution and audit record sequence/hash to the user.',
        };
      }
      if (assessment.decision === 'COMPLIANCE_REVIEW_REQUIRED') {
        return {
          ok: false,
          tool: 'create-reconciliation-record',
          decision: 'APPROVE',
          requiresHumanSignOff: true,
          error: 'Human sign-off required. The Rovo Agent cannot self-approve an amber dispute under SOP-6.2.',
          badgeLabel: assessment.badgeLabel,
          recommendedAction: assessment.recommendedAction,
          policyCitations: assessment.citations,
          nextStep: `Do not approve. Tell the user a named human must open ${ticket.issueKey} in JSM and click "Review & Sign Off Reversal" (or "Review & Sign Off Top-Up" for a Treasury float case) in the MoMoOps Guardian panel. If they want the escalation recorded, call create-reconciliation-record with decision ESCALATE.`,
        };
      }
      return {
        ok: false,
        tool: 'create-reconciliation-record',
        decision: 'APPROVE',
        blocked: true,
        error: 'Reversal blocked. This transaction is already settled or flagged as a duplicate under SOP-5.1; no funds may be moved.',
        badgeLabel: assessment.badgeLabel,
        policyCitations: assessment.citations,
        nextStep: `Refuse the reversal and explain the duplicate-payout control. If the user asks to record the outcome, call create-reconciliation-record with decision REJECT.`,
      };
    }

    if (assessment.decision === 'BLOCKED' && decision !== 'REJECT') {
      return {
        ok: false,
        tool: 'create-reconciliation-record',
        decision,
        blocked: true,
        error: 'Blocked duplicate or settled disputes can only be recorded with decision REJECT. Do not approve or escalate for payout.',
        badgeLabel: assessment.badgeLabel,
        policyCitations: assessment.citations,
        nextStep: 'Call create-reconciliation-record with decision REJECT to record the refusal, then direct the user to escalate to Financial Crime Investigations as a potential double-payout fraud case.',
      };
    }

    const action = decision === 'ESCALATE' ? 'ESCALATED' : 'REVERSAL_REJECTED';
    const result = await engine.logRejectionOrEscalation({
      issueKey: ticket.issueKey,
      action,
      note: payload?.notes,
      actor: { accountId: ctx.accountId },
      siteUrl: ctx.siteUrl,
    });
    if (!result) {
      return targetNotFound('create-reconciliation-record', ctx);
    }
    return {
      ok: true,
      tool: 'create-reconciliation-record',
      decision,
      outcome: action,
      alreadyRecorded: result.alreadyRecorded,
      message: result.alreadyRecorded
        ? `A ${action} record already exists for ${ticket.issueKey} (audit #${result.record.sequence}). No duplicate row was appended.`
        : `${action === 'ESCALATED' ? 'Escalation' : 'Rejection'} recorded as audit #${result.record.sequence}. No funds were moved.`,
      auditRecord: compactRecord(result.record),
      badgeLabel: assessment.badgeLabel,
      policyCitations: assessment.citations,
      resolutionSummary: result.record.resolutionSummary,
    };
  });
}

export async function getDisputeQueueStatusAction(
  payload?: RovoActionPayload,
): Promise<Record<string, unknown>> {
  return safeAction('get_dispute_queue_status', async () => {
    const result = await getDisputeQueueStatus({ currency: payload?.currency });
    return { ...result };
  });
}

export async function validateReversalThresholdAction(
  payload?: RovoActionPayload,
): Promise<Record<string, unknown>> {
  return safeAction('validate_reversal_threshold', async () => {
    const result = await validateReversalThreshold({
      amount: payload?.amount,
      currency: payload?.currency,
      errorCode: payload?.errorCode,
      transactionId: payload?.transactionId,
    });
    return { ...result };
  });
}

export async function checkCorridorLiquidityAction(
  payload?: RovoActionPayload,
): Promise<Record<string, unknown>> {
  return safeAction('check_corridor_liquidity', async () => {
    const result = await checkCorridorLiquidity({ currency: payload?.currency });
    return { ...result };
  });
}

export const ACTION_REFERENCE = {
  supportedCurrencies: SUPPORTED_CURRENCIES,
  supportedErrorCodes: SUPPORTED_ERROR_CODES,
} as const;
