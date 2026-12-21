import api from '@forge/api';
import type {
  CurrencyCode,
  ErrorCode,
  EscalationOwner,
  PolicyLink,
  RelatedIncident,
  TeamworkGraphContext,
} from '../shared/types';
import * as atlassian from './atlassian';
import { describeError } from './atlassian';
import * as store from './store';

const TEAMWORK_GRAPH_QUERY = `
query MoMoOpsTeamworkContext($userId: ID!, $since: String!) {
  atlassianUserWorkItems(
    userId: $userId
    roles: [ASSIGNED, CREATED, REPORTED, UPDATED]
    since: $since
    first: 25
  ) {
    edges {
      node {
        __typename
        ... on JiraWorkItem {
          id
          key
          webUrl
          createdAt
          status {
            name
          }
        }
      }
    }
  }
  atlassianUserContent(
    userId: $userId
    roles: [CREATED, WATCHES, MENTIONED]
    since: $since
    first: 25
  ) {
    edges {
      node {
        __typename
        ... on ConfluencePage {
          id
          pageId
          title
          webUrl
          lastUpdatedAt
        }
        ... on JiraWorkItem {
          id
          key
          webUrl
          createdAt
          status {
            name
          }
        }
      }
    }
  }
}
`;

interface GraphWorkItemNode {
  __typename?: string;
  id?: string;
  key?: string;
  webUrl?: string;
  createdAt?: string;
  status?: { name?: string };
}

interface GraphPageNode {
  __typename?: string;
  id?: string;
  pageId?: string;
  title?: string;
  webUrl?: string;
  lastUpdatedAt?: string;
}

interface GraphEdge<T> {
  node?: T;
}

interface GraphResponse {
  data?: {
    atlassianUserWorkItems?: { edges?: Array<GraphEdge<GraphWorkItemNode>> };
    atlassianUserContent?: { edges?: Array<GraphEdge<GraphPageNode | GraphWorkItemNode>> };
  };
  errors?: Array<{ message?: string }>;
}

export interface TeamworkGraphInput {
  accountId?: string;
  issueKey?: string;
  corridor?: CurrencyCode;
  errorCode?: ErrorCode;
}

const DONE_STATUS = /^(done|closed|resolved|complete|completed|cancelled|canceled)$/i;
const POLICY_TITLE_PATTERN = /SOP|Policy|Compliance|Treasury|Reconciliation|MoMoOps|AML|Reversal/i;

function buildOwners(input: TeamworkGraphInput, seededByName?: string, seededByAccountId?: string): EscalationOwner[] {
  const owners: EscalationOwner[] = [];
  if (seededByName) {
    owners.push({
      kind: 'user',
      name: seededByName,
      role: 'On-call dispute owner & policy author',
      reason: 'Created the corridor SOP and is assigned to the seeded mobile money disputes; first human escalation point.',
      accountId: seededByAccountId,
    });
  }
  switch (input.errorCode) {
    case 'ERR_KYC_TIER_LIMIT':
      owners.push({
        kind: 'role',
        name: 'AML Compliance Review Queue',
        role: 'Compliance Officer (Tier-1 / Tier-2 sign-off)',
        reason: 'SOP-4.2 and SOP-6.2 require a named Compliance Officer to sign off KYC Tier-1 holds.',
      });
      break;
    case 'ERR_AGENT_FLOAT_LOW':
      owners.push({
        kind: 'role',
        name: 'Regional Treasury Liquidity Desk',
        role: 'Treasury Lead (float top-up approval)',
        reason: 'SOP-4.3 requires Treasury to authorize super-agent float top-ups before settlement release.',
      });
      break;
    case 'STATUS_SETTLED_DUP':
      owners.push({
        kind: 'role',
        name: 'Financial Crime Investigations',
        role: 'AML Investigator (double-payout prevention)',
        reason: 'SOP-5.1 requires settled duplicates to be escalated as potential double-payout fraud.',
      });
      break;
    case 'ERR_TELCO_TIMEOUT_504':
      owners.push({
        kind: 'role',
        name: 'Corridor Payments SRE',
        role: 'Telco Gateway Escalation',
        reason: 'Owns gateway timeout escalation to the telco on-call when ERR_TELCO_TIMEOUT_504 persists.',
      });
      break;
    default:
      owners.push({
        kind: 'role',
        name: 'Regional Treasury & AML Compliance',
        role: 'Control Owner',
        reason: 'Owns the East Africa Mobile Money Reversal & AML SOP and exception approvals.',
      });
  }
  return owners.slice(0, 3);
}

async function tryTeamworkGraph(
  input: TeamworkGraphInput,
  localTickets: Array<{ issueKey: string; summary: string; corridor: CurrencyCode; errorCode: ErrorCode; status: string; url?: string }>,
  localPolicyPage: PolicyLink | undefined,
  localAuditPageId: string | undefined,
  owners: EscalationOwner[],
  startedAt: number,
): Promise<TeamworkGraphContext | null> {
  if (!input.accountId) {
    return null;
  }
  const userId = `ari:cloud:identity::user/${input.accountId}`;
  let json: GraphResponse;
  try {
    const response = await api.asUser().requestTeamworkGraph(TEAMWORK_GRAPH_QUERY, {
      userId,
      since: 'P14D',
    });
    const bodyText = await response.text();
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${bodyText.slice(0, 200)}`);
    }
    json = JSON.parse(bodyText) as GraphResponse;
  } catch (error) {
    console.error(`MoMoOps: Teamwork Graph query failed, using Jira/Confluence fallback: ${describeError(error)}`);
    return null;
  }

  const data = json.data;
  if (!data) {
    return null;
  }
  const localByKey = new Map(localTickets.map((ticket) => [ticket.issueKey.toUpperCase(), ticket]));
  const relatedIncidents: RelatedIncident[] = [];
  const policyPages: PolicyLink[] = [];
  const seenIssues = new Set<string>();
  const seenPages = new Set<string>();

  const addWorkItem = (node: GraphWorkItemNode): void => {
    const key = node.key?.toUpperCase();
    if (!key || key === input.issueKey?.toUpperCase() || seenIssues.has(key)) {
      return;
    }
    const statusName = node.status?.name ?? 'Open';
    if (DONE_STATUS.test(statusName)) {
      return;
    }
    const local = localByKey.get(key);
    seenIssues.add(key);
    relatedIncidents.push({
      issueKey: key,
      title: local?.summary ?? key,
      status: statusName,
      errorCode: local?.errorCode,
      corridor: local?.corridor,
      url: node.webUrl ?? local?.url,
      source: 'teamwork-graph',
    });
  };

  for (const edge of data.atlassianUserWorkItems?.edges ?? []) {
    if (edge.node) {
      addWorkItem(edge.node);
    }
  }
  for (const edge of data.atlassianUserContent?.edges ?? []) {
    const node = edge.node;
    if (!node) {
      continue;
    }
    if (node.__typename === 'JiraWorkItem') {
      addWorkItem(node as GraphWorkItemNode);
    } else if (node.__typename === 'ConfluencePage') {
      const page = node as GraphPageNode;
      const pageId = page.pageId ?? page.id;
      const title = page.title ?? 'Confluence page';
      const isKnownPage = Boolean(
        (pageId && (pageId === localPolicyPage?.pageId || pageId === localAuditPageId)) ||
          pageId === undefined,
      );
      if (!pageId || seenPages.has(pageId)) {
        continue;
      }
      if (!isKnownPage && !POLICY_TITLE_PATTERN.test(title)) {
        continue;
      }
      seenPages.add(pageId);
      policyPages.push({
        title,
        pageId,
        url: page.webUrl ?? (pageId === localPolicyPage?.pageId ? localPolicyPage.url : undefined),
        source: 'teamwork-graph',
      });
    }
  }

  const errors = json.errors ?? [];
  if (relatedIncidents.length === 0 && policyPages.length === 0) {
    if (errors.length > 0) {
      console.error(`MoMoOps: Teamwork Graph returned only errors: ${errors.map((item) => item.message).join('; ')}`);
    }
    return null;
  }

  // Put the governing SOP first even when the graph returns it after other pages.
  policyPages.sort((a, b) => {
    const aPolicy = a.pageId === localPolicyPage?.pageId ? 0 : 1;
    const bPolicy = b.pageId === localPolicyPage?.pageId ? 0 : 1;
    return aPolicy - bPolicy;
  });

  const notes = [
    `Teamwork Graph curated queries returned ${relatedIncidents.length} active work item${relatedIncidents.length === 1 ? '' : 's'} and ${policyPages.length} policy page${policyPages.length === 1 ? '' : 's'}.`,
    'Graph results are permission-filtered for the signed-in user and cover the last 14 days of assigned, created, reported, updated, watched or mentioned work.',
  ];
  if (errors.length > 0) {
    notes.push(`Partial graph response: ${errors.map((item) => item.message ?? 'unknown error').join('; ')}`);
  }

  return {
    source: 'teamwork-graph',
    notes,
    relatedIncidents: relatedIncidents.slice(0, 6),
    policyPages: policyPages.slice(0, 6),
    escalationOwners: owners,
    resolvedAt: new Date().toISOString(),
    latencyMs: Date.now() - startedAt,
  };
}

export async function resolveTeamworkGraphContext(input: TeamworkGraphInput): Promise<TeamworkGraphContext> {
  const startedAt = Date.now();
  const seed = await store.getSeedState();
  const policy = await store.getPolicy();
  const localPolicyLink: PolicyLink | undefined =
    policy?.pageId || policy?.pageUrl
      ? {
          title: policy.title,
          pageId: policy.pageId,
          url: policy.pageUrl,
          source: 'storage',
        }
      : undefined;

  const localTickets: Array<{
    issueKey: string;
    summary: string;
    corridor: CurrencyCode;
    errorCode: ErrorCode;
    status: string;
    url?: string;
  }> = [];
  if (seed) {
    for (const ticket of seed.tickets) {
      const dispute = await store.getDispute(ticket.issueKey);
      localTickets.push({
        issueKey: ticket.issueKey,
        summary: ticket.summary,
        corridor: ticket.corridor,
        errorCode: ticket.errorCode,
        status: dispute?.status ?? 'OPEN',
        url: ticket.url,
      });
    }
  }
  const owners = buildOwners(input, seed?.seededByName, seed?.seededByAccountId);
  const graphResult = await tryTeamworkGraph(
    input,
    localTickets,
    localPolicyLink,
    seed?.auditLogPageId,
    owners,
    startedAt,
  );
  if (graphResult) {
    return graphResult;
  }

  const notes: string[] = [
    'Teamwork Graph returned no indexed results yet (new sites can take a few minutes to index), so MoMoOps used Jira JQL and Confluence CQL as a graceful fallback.',
  ];
  const relatedByKey = new Map<string, RelatedIncident>();
  const currentKey = input.issueKey?.toUpperCase();

  for (const ticket of localTickets) {
    if (ticket.issueKey.toUpperCase() === currentKey) {
      continue;
    }
    if (ticket.status !== 'OPEN' && ticket.status !== 'ESCALATED') {
      continue;
    }
    relatedByKey.set(ticket.issueKey.toUpperCase(), {
      issueKey: ticket.issueKey,
      title: ticket.summary,
      status: ticket.status,
      corridor: ticket.corridor,
      errorCode: ticket.errorCode,
      url: ticket.url,
      source: 'storage',
    });
  }

  let jiraCount = 0;
  try {
    const jql = 'labels = "momo-dispute" AND statusCategory != Done ORDER BY created DESC';
    const issues = await atlassian.searchJiraIssues(jql, 'summary,status,labels,created', 25);
    jiraCount = issues.length;
    for (const issue of issues) {
      const key = issue.key.toUpperCase();
      if (key === currentKey || relatedByKey.has(key)) {
        continue;
      }
      const local = localTickets.find((ticket) => ticket.issueKey.toUpperCase() === key);
      if (local && local.status !== 'OPEN' && local.status !== 'ESCALATED') {
        continue;
      }
      relatedByKey.set(key, {
        issueKey: issue.key,
        title: issue.summary,
        status: issue.status,
        corridor: local?.corridor,
        errorCode: local?.errorCode,
        url: issue.issueUrl ?? local?.url,
        source: 'jira-fallback',
      });
    }
  } catch (error) {
    notes.push(`Jira JQL fallback unavailable: ${describeError(error)}`);
  }

  const policyByKey = new Map<string, PolicyLink>();
  if (localPolicyLink) {
    policyByKey.set(localPolicyLink.pageId ?? localPolicyLink.title, localPolicyLink);
  }
  let cqlCount = 0;
  try {
    const cql = 'type = page AND (label = "momo-compliance" OR label = "treasury-sop") ORDER BY lastmodified DESC';
    const pages = await atlassian.searchConfluencePages(cql, 10);
    cqlCount = pages.length;
    for (const page of pages) {
      const key = page.id;
      if (policyByKey.has(key)) {
        continue;
      }
      if (!POLICY_TITLE_PATTERN.test(page.title) && page.id !== localPolicyLink?.pageId) {
        continue;
      }
      policyByKey.set(key, {
        title: page.title,
        pageId: page.id,
        url: page.url,
        source: 'confluence-fallback',
      });
    }
  } catch (error) {
    notes.push(`Confluence CQL fallback unavailable: ${describeError(error)}`);
  }

  const matchScore = (incident: RelatedIncident): number => {
    const corridorMatch = input.corridor !== undefined && incident.corridor === input.corridor;
    const errorMatch = input.errorCode !== undefined && incident.errorCode === input.errorCode;
    if (corridorMatch || errorMatch) {
      return 0;
    }
    return incident.corridor === undefined && incident.errorCode === undefined ? 1 : 2;
  };
  const relatedIncidents = Array.from(relatedByKey.values())
    .sort((a, b) => matchScore(a) - matchScore(b))
    .slice(0, 6);
  const policyPages = Array.from(policyByKey.values())
    .sort((a, b) => {
      const aPolicy = a.pageId && a.pageId === localPolicyLink?.pageId ? 0 : 1;
      const bPolicy = b.pageId && b.pageId === localPolicyLink?.pageId ? 0 : 1;
      return aPolicy - bPolicy;
    })
    .slice(0, 6);

  notes.push(`Jira JQL returned ${jiraCount} labeled work item${jiraCount === 1 ? '' : 's'}; Confluence CQL returned ${cqlCount} policy page${cqlCount === 1 ? '' : 's'}.`);
  if (relatedIncidents.length === 0 && policyPages.length === 0) {
    notes.push('No related incidents or policy pages were found. Seed the demo environment or open a MoMoOps demo dispute ticket.');
  }

  return {
    source: 'fallback',
    notes,
    relatedIncidents,
    policyPages,
    escalationOwners: owners,
    resolvedAt: new Date().toISOString(),
    latencyMs: Date.now() - startedAt,
  };
}
