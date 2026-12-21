import type {
  CommandCenterData,
  DisputeContext,
  PanelActionNotice,
  PanelData,
  SeedState,
  TeamworkGraphContext,
} from '../shared/types';
import * as engine from './momoEngine';
import * as store from './store';
import { resolveTeamworkGraphContext } from './teamworkGraph';

function normalizeIssueKey(value: string | undefined): string {
  return (value ?? '').trim().toUpperCase();
}

function seededTicketRefs(seed: SeedState | undefined): PanelData['seededTickets'] {
  return seed?.tickets ?? [];
}

function assemblePanelData(
  context: DisputeContext,
  graph: TeamworkGraphContext,
  seed: SeedState | undefined,
  lastAction?: PanelActionNotice,
): PanelData {
  return {
    linked: true,
    seeded: Boolean(seed),
    issueKey: context.dispute.issueKey,
    dispute: context.dispute,
    transaction: context.transaction,
    corridor: context.corridor,
    assessment: context.assessment,
    graph,
    auditTrail: context.auditTrail,
    auditLogPageUrl: seed?.auditLogPageUrl,
    policyPageUrl: context.policy.pageUrl ?? seed?.policyPageUrl,
    seededTickets: seededTicketRefs(seed),
    canAutoApprove: context.assessment.autoReversalAllowed && !context.alreadyApproved,
    alreadyApproved: context.alreadyApproved,
    approvalRecord: context.approvalRecord,
    lastAction,
  };
}

export async function getPanelData(
  issueKeyInput: string | undefined,
  accountId?: string,
  siteUrl?: string,
): Promise<PanelData> {
  const issueKey = normalizeIssueKey(issueKeyInput);
  const seed = await store.getSeedState();
  const policy = await store.getPolicy();
  const context = issueKey ? await engine.getDisputeContext(issueKey) : null;

  if (!context) {
    return {
      linked: false,
      seeded: Boolean(seed && seed.tickets.length > 0),
      issueKey: issueKey || 'UNKNOWN',
      message: issueKey
        ? `No MoMoOps mobile money dispute is linked to ${issueKey}. Open one of the seeded demo tickets, or include a known transaction ID (for example MOMO-UGX-2B8E19) in the ticket summary to test duplicate-payout detection.`
        : 'MoMoOps Guardian could not determine the current Jira issue key.',
      auditTrail: [],
      auditLogPageUrl: seed?.auditLogPageUrl,
      policyPageUrl: seed?.policyPageUrl ?? policy?.pageUrl,
      seededTickets: seededTicketRefs(seed),
      canAutoApprove: false,
      alreadyApproved: false,
    };
  }

  const graph = await resolveTeamworkGraphContext({
    accountId,
    issueKey: context.dispute.issueKey,
    corridor: context.dispute.corridor,
    errorCode: context.dispute.errorCode,
  });
  return assemblePanelData(context, graph, seed);
}

export async function runAuditAndGetPanelData(
  issueKeyInput: string | undefined,
  accountId?: string,
  siteUrl?: string,
): Promise<PanelData> {
  const issueKey = normalizeIssueKey(issueKeyInput);
  if (!issueKey) {
    return getPanelData(issueKeyInput, accountId, siteUrl);
  }
  const result = await engine.runComplianceAudit(issueKey, { accountId }, siteUrl);
  if (!result) {
    return getPanelData(issueKeyInput, accountId, siteUrl);
  }
  const seed = await store.getSeedState();
  const graph = await resolveTeamworkGraphContext({
    accountId,
    issueKey: result.context.dispute.issueKey,
    corridor: result.context.dispute.corridor,
    errorCode: result.context.dispute.errorCode,
  });
  const decision = result.context.assessment.decision;
  const syncNote = result.record.confluenceRowAppended
    ? 'Audit row appended to the Confluence reconciliation log and internal note posted on the ticket.'
    : 'Audit row hash-chained in Forge storage; Confluence sync was unavailable, so no Confluence row was appended.';
  return assemblePanelData(result.context, graph, seed, {
    type: 'audit',
    message: `Rovo compliance audit #${result.record.sequence} completed: ${result.context.assessment.badgeLabel}. ${syncNote}`,
    severity: decision === 'READY_TO_REVERSE' ? 'success' : decision === 'COMPLIANCE_REVIEW_REQUIRED' ? 'warning' : 'error',
  });
}

export async function approveAndGetPanelData(
  issueKeyInput: string | undefined,
  confirmed: boolean | undefined,
  note: string | undefined,
  accountId?: string,
  siteUrl?: string,
): Promise<PanelData> {
  const issueKey = normalizeIssueKey(issueKeyInput);
  if (!issueKey) {
    return getPanelData(issueKeyInput, accountId, siteUrl);
  }
  const result = await engine.approveAndLogReversal({
    issueKey,
    confirmed: Boolean(confirmed),
    note,
    actor: { accountId },
    siteUrl,
  });
  if (!result.context) {
    const base = await getPanelData(issueKeyInput, accountId, siteUrl);
    return {
      ...base,
      lastAction: { type: 'approve', message: result.message, severity: 'error' },
    };
  }
  const seed = await store.getSeedState();
  const graph = await resolveTeamworkGraphContext({
    accountId,
    issueKey: result.context.dispute.issueKey,
    corridor: result.context.dispute.corridor,
    errorCode: result.context.dispute.errorCode,
  });
  const severity: PanelActionNotice['severity'] =
    result.outcome === 'approved' || result.outcome === 'already_approved'
      ? 'success'
      : result.outcome === 'confirmation_required'
        ? 'warning'
        : 'error';
  return assemblePanelData(result.context, graph, seed, {
    type: 'approve',
    message: result.message,
    severity,
  });
}

export async function getCommandCenter(accountId?: string): Promise<CommandCenterData> {
  const data = await engine.getCommandCenterData();
  const firstOpen = data.disputes.find((row) => row.status === 'OPEN');
  const graph = await resolveTeamworkGraphContext({
    accountId,
    issueKey: firstOpen?.issueKey,
    corridor: firstOpen?.corridor,
    errorCode: firstOpen?.errorCode,
  });
  return { ...data, graph };
}
