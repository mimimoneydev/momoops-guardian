import api, { assumeTrustedRoute } from '@forge/api';

export class AtlassianApiError extends Error {
  readonly status: number;
  readonly operation: string;
  readonly responseBody: string;

  constructor(operation: string, status: number, responseBody: string) {
    super(`${operation} failed (HTTP ${status}): ${responseBody.slice(0, 300)}`);
    this.name = 'AtlassianApiError';
    this.operation = operation;
    this.status = status;
    this.responseBody = responseBody;
  }
}

export function describeError(error: unknown): string {
  if (error instanceof AtlassianApiError) {
    return `${error.operation} (HTTP ${error.status}): ${error.responseBody.slice(0, 220)}`;
  }
  if (error instanceof Error) {
    return error.message.slice(0, 300);
  }
  return String(error).slice(0, 300);
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
}

async function parseResponse<T>(operation: string, response: {
  ok: boolean;
  status: number;
  text: () => Promise<string>;
}): Promise<T> {
  const text = await response.text();
  if (!response.ok) {
    throw new AtlassianApiError(operation, response.status, text);
  }
  if (!text) {
    return undefined as T;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new AtlassianApiError(operation, response.status, `Unexpected non-JSON response: ${text.slice(0, 200)}`);
  }
}

async function jiraRequest<T>(operation: string, path: string, options: RequestOptions = {}): Promise<T> {
  const init: { method: string; headers: Record<string, string>; body?: string } = {
    method: options.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  };
  if (options.body !== undefined) {
    init.body = JSON.stringify(options.body);
  }
  const response = await api.asUser().requestJira(assumeTrustedRoute(path), init);
  return parseResponse<T>(operation, response);
}

async function confluenceRequest<T>(operation: string, path: string, options: RequestOptions = {}): Promise<T> {
  const init: { method: string; headers: Record<string, string>; body?: string } = {
    method: options.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  };
  if (options.body !== undefined) {
    init.body = JSON.stringify(options.body);
  }
  const response = await api.asUser().requestConfluence(assumeTrustedRoute(path), init);
  return parseResponse<T>(operation, response);
}

export interface JiraUser {
  accountId: string;
  displayName: string;
}

export async function getMyself(): Promise<JiraUser> {
  const data = await jiraRequest<{ accountId?: string; displayName?: string }>('get current user', '/rest/api/3/myself');
  return {
    accountId: data.accountId ?? 'unknown',
    displayName: data.displayName ?? 'Atlassian User',
  };
}

export async function getServerInfoBaseUrl(): Promise<string | undefined> {
  try {
    const data = await jiraRequest<{ baseUrl?: string }>('get Jira server info', '/rest/api/3/serverInfo');
    return data.baseUrl ? data.baseUrl.replace(/\/$/, '') : undefined;
  } catch {
    return undefined;
  }
}

export interface JsmServiceDesk {
  id: string;
  projectKey: string;
  projectName: string;
}

export async function listJsmServiceDesks(): Promise<JsmServiceDesk[]> {
  const data = await jiraRequest<{
    values?: Array<{ id?: string | number; projectKey?: string; projectName?: string }>;
  }>('list JSM service desks', '/rest/servicedeskapi/servicedesk?limit=50');
  return (data.values ?? [])
    .filter((desk) => desk.id !== undefined && desk.projectKey)
    .map((desk) => ({
      id: String(desk.id),
      projectKey: String(desk.projectKey),
      projectName: desk.projectName ?? String(desk.projectKey),
    }));
}

export interface JsmRequestType {
  id: string;
  name: string;
  description?: string;
}

export async function listJsmRequestTypes(serviceDeskId: string): Promise<JsmRequestType[]> {
  const data = await jiraRequest<{
    values?: Array<{ id?: string | number; name?: string; description?: string }>;
  }>('list JSM request types', `/rest/servicedeskapi/servicedesk/${encodeURIComponent(serviceDeskId)}/requesttype?limit=50`);
  return (data.values ?? [])
    .filter((item) => item.id !== undefined)
    .map((item) => ({
      id: String(item.id),
      name: item.name ?? 'Request',
      description: item.description,
    }));
}

export interface CreatedIssue {
  issueKey: string;
  issueId?: string;
  url?: string;
}

export async function createJsmRequest(params: {
  serviceDeskId: string;
  requestTypeId: string;
  summary: string;
  description: string;
  siteUrl?: string;
}): Promise<CreatedIssue> {
  const data = await jiraRequest<{
    issueKey?: string;
    issueId?: string;
    _links?: { web?: string };
  }>('create JSM request', '/rest/servicedeskapi/request', {
    method: 'POST',
    body: {
      serviceDeskId: params.serviceDeskId,
      requestTypeId: params.requestTypeId,
      requestFieldValues: {
        summary: params.summary,
        description: params.description,
      },
    },
  });
  if (!data.issueKey) {
    throw new AtlassianApiError('create JSM request', 200, 'Response did not include issueKey');
  }
  return {
    issueKey: data.issueKey,
    issueId: data.issueId,
    url: buildIssueUrl(params.siteUrl, data._links?.web, data.issueKey),
  };
}

export interface JiraProjectSummary {
  id: string;
  key: string;
  name: string;
  projectTypeKey?: string;
}

export async function listJiraProjects(): Promise<JiraProjectSummary[]> {
  const data = await jiraRequest<{
    values?: Array<{ id?: string; key?: string; name?: string; projectTypeKey?: string }>;
  }>('list Jira projects', '/rest/api/3/project/search?maxResults=50&orderBy=name');
  return (data.values ?? [])
    .filter((project) => project.id && project.key)
    .map((project) => ({
      id: String(project.id),
      key: String(project.key),
      name: project.name ?? String(project.key),
      projectTypeKey: project.projectTypeKey,
    }));
}

export interface JiraIssueTypeSummary {
  id: string;
  name: string;
  subtask: boolean;
}

export async function getJiraProjectIssueTypes(projectKey: string): Promise<JiraIssueTypeSummary[]> {
  const data = await jiraRequest<{
    issueTypes?: Array<{ id?: string; name?: string; subtask?: boolean }>;
  }>('get Jira project issue types', `/rest/api/3/project/${encodeURIComponent(projectKey)}`);
  return (data.issueTypes ?? [])
    .filter((issueType) => issueType.id && issueType.name)
    .map((issueType) => ({
      id: String(issueType.id),
      name: String(issueType.name),
      subtask: Boolean(issueType.subtask),
    }));
}

function buildIssueUrl(siteUrl: string | undefined, webLink: string | undefined, issueKey: string): string | undefined {
  if (webLink) {
    if (/^https?:\/\//i.test(webLink)) {
      return webLink;
    }
    if (siteUrl) {
      return `${siteUrl.replace(/\/$/, '')}${webLink.startsWith('/') ? webLink : `/${webLink}`}`;
    }
  }
  return siteUrl ? `${siteUrl.replace(/\/$/, '')}/browse/${issueKey}` : undefined;
}

export function textToAdf(text: string): Record<string, unknown> {
  const paragraphs = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: line }],
    }));
  return {
    type: 'doc',
    version: 1,
    content: paragraphs.length > 0 ? paragraphs : [{ type: 'paragraph', content: [] }],
  };
}

function collectAdfText(node: unknown, output: string[]): void {
  if (!node || typeof node !== 'object') {
    return;
  }
  const record = node as Record<string, unknown>;
  if (typeof record.text === 'string') {
    output.push(record.text);
  }
  if (record.type === 'paragraph' || record.type === 'heading' || record.type === 'listItem') {
    output.push('\n');
  }
  if (Array.isArray(record.content)) {
    for (const child of record.content) {
      collectAdfText(child, output);
    }
  }
}

export function extractTextFromDescription(description: unknown): string {
  if (typeof description === 'string') {
    return description;
  }
  if (!description) {
    return '';
  }
  const parts: string[] = [];
  collectAdfText(description, parts);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export async function createJiraIssue(params: {
  projectKey: string;
  issueTypeId: string;
  summary: string;
  description: string;
  labels: string[];
}): Promise<CreatedIssue> {
  const data = await jiraRequest<{ id?: string; key?: string; self?: string }>('create Jira issue', '/rest/api/3/issue', {
    method: 'POST',
    body: {
      fields: {
        project: { key: params.projectKey },
        issuetype: { id: params.issueTypeId },
        summary: params.summary,
        description: textToAdf(params.description),
        labels: params.labels,
      },
    },
  });
  if (!data.key) {
    throw new AtlassianApiError('create Jira issue', 200, 'Response did not include issue key');
  }
  const origin = data.self?.match(/^(https?:\/\/[^/]+)/i)?.[1];
  return {
    issueKey: data.key,
    issueId: data.id,
    url: origin ? `${origin}/browse/${data.key}` : undefined,
  };
}

export async function updateJiraIssue(issueKey: string, fields: Record<string, unknown>): Promise<void> {
  await jiraRequest<void>('update Jira issue', `/rest/api/3/issue/${encodeURIComponent(issueKey)}`, {
    method: 'PUT',
    body: { fields },
  });
}

export interface JiraIssueInfo {
  key: string;
  summary: string;
  descriptionText: string;
  status: string;
  labels: string[];
  created?: string;
  issueUrl?: string;
  assigneeName?: string;
  assigneeAccountId?: string;
  reporterName?: string;
}

export async function getJiraIssue(issueKey: string): Promise<JiraIssueInfo> {
  const data = await jiraRequest<{
    key?: string;
    self?: string;
    fields?: {
      summary?: string;
      description?: unknown;
      status?: { name?: string };
      labels?: string[];
      created?: string;
      assignee?: { displayName?: string; accountId?: string } | null;
      reporter?: { displayName?: string } | null;
    };
  }>('get Jira issue', `/rest/api/3/issue/${encodeURIComponent(issueKey)}?fields=summary,description,status,labels,created,assignee,reporter`);
  const origin = data.self?.match(/^(https?:\/\/[^/]+)/i)?.[1];
  return {
    key: data.key ?? issueKey,
    summary: data.fields?.summary ?? issueKey,
    descriptionText: extractTextFromDescription(data.fields?.description),
    status: data.fields?.status?.name ?? 'Open',
    labels: data.fields?.labels ?? [],
    created: data.fields?.created,
    issueUrl: origin ? `${origin}/browse/${data.key ?? issueKey}` : undefined,
    assigneeName: data.fields?.assignee?.displayName,
    assigneeAccountId: data.fields?.assignee?.accountId,
    reporterName: data.fields?.reporter?.displayName,
  };
}

export async function postJiraComment(issueKey: string, text: string): Promise<void> {
  await jiraRequest<void>('post Jira comment', `/rest/api/3/issue/${encodeURIComponent(issueKey)}/comment`, {
    method: 'POST',
    body: { body: textToAdf(text) },
  });
}

export async function postJsmInternalNote(issueKey: string, text: string): Promise<void> {
  await jiraRequest<void>('post JSM internal note', `/rest/servicedeskapi/request/${encodeURIComponent(issueKey)}/comment`, {
    method: 'POST',
    body: { body: text, public: false },
  });
}

export interface ConfluenceSpace {
  id: string;
  key: string;
  name: string;
  type?: string;
}

export async function listConfluenceSpaces(): Promise<ConfluenceSpace[]> {
  // Confluence removed the v1 /wiki/rest/api/space listing endpoint (HTTP 410). Use the
  // v2 spaces API (granular scope read:space:confluence) and fall back to CQL search
  // (classic scope search:confluence) if the granular scope is not granted yet.
  try {
    const data = await confluenceRequest<{
      results?: Array<{ id?: string | number; key?: string; name?: string; type?: string }>;
    }>('list Confluence spaces', '/wiki/api/v2/spaces?limit=100&status=current&type=global');
    const spaces = (data.results ?? [])
      .filter((space) => space.key && space.id !== undefined)
      .map((space) => ({
        id: String(space.id),
        key: String(space.key),
        name: space.name ?? String(space.key),
        type: space.type,
      }));
    if (spaces.length > 0) {
      return spaces;
    }
  } catch (error) {
    console.error(`MoMoOps: Confluence v2 space list failed, trying CQL search: ${describeError(error)}`);
  }
  const cql = 'type=space AND space.type=global';
  const data = await confluenceRequest<{
    results?: Array<{
      entityType?: string;
      space?: { id?: string | number; key?: string; name?: string; type?: string };
    }>;
  }>('list Confluence spaces', `/wiki/rest/api/search?cql=${encodeURIComponent(cql)}&limit=50`);
  return (data.results ?? [])
    .filter((row) => row.space?.key)
    .map((row) => ({
      id: row.space?.id !== undefined ? String(row.space.id) : String(row.space?.key),
      key: String(row.space?.key),
      name: row.space?.name ?? String(row.space?.key),
      type: row.space?.type,
    }));
}

export async function getConfluenceSpaceId(spaceKey: string): Promise<string | undefined> {
  try {
    const data = await confluenceRequest<{
      results?: Array<{ id?: string | number; key?: string }>;
    }>('get Confluence space', `/wiki/api/v2/spaces?keys=${encodeURIComponent(spaceKey)}&limit=1`);
    const space = (data.results ?? [])[0];
    if (space?.id !== undefined) {
      return String(space.id);
    }
  } catch (error) {
    console.error(`MoMoOps: Confluence v2 space lookup failed for ${spaceKey}: ${describeError(error)}`);
  }
  const spaces = await listConfluenceSpaces();
  const match = spaces.find((space) => space.key === spaceKey);
  if (match && /^\d+$/.test(match.id)) {
    return match.id;
  }
  return undefined;
}

export interface CreatedConfluencePage {
  id: string;
  url?: string;
}

export function buildConfluenceUrl(
  siteUrl: string | undefined,
  links: { webui?: string; base?: string } | undefined,
): string | undefined {
  const webui = links?.webui;
  if (!webui) {
    return undefined;
  }
  if (/^https?:\/\//i.test(webui)) {
    return webui;
  }
  if (links?.base && /^https?:\/\//i.test(links.base)) {
    return `${links.base.replace(/\/$/, '')}${webui.startsWith('/') ? webui : `/${webui}`}`;
  }
  if (siteUrl) {
    return `${siteUrl.replace(/\/$/, '')}/wiki${webui.startsWith('/') ? webui : `/${webui}`}`;
  }
  return undefined;
}

export async function createConfluencePage(params: {
  spaceKey: string;
  title: string;
  html: string;
  parentPageId?: string;
  siteUrl?: string;
}): Promise<CreatedConfluencePage> {
  const spaceId = await getConfluenceSpaceId(params.spaceKey);
  if (!spaceId) {
    throw new AtlassianApiError('create Confluence page', 404, `Space ${params.spaceKey} was not found`);
  }
  const body: Record<string, unknown> = {
    spaceId,
    status: 'current',
    title: params.title,
    body: {
      representation: 'storage',
      value: params.html,
    },
  };
  if (params.parentPageId) {
    body.parentId = params.parentPageId;
  }
  const data = await confluenceRequest<{
    id?: string;
    _links?: { webui?: string; base?: string };
  }>('create Confluence page', '/wiki/api/v2/pages', {
    method: 'POST',
    body,
  });
  if (!data.id) {
    throw new AtlassianApiError('create Confluence page', 200, 'Response did not include page id');
  }
  return {
    id: data.id,
    url: buildConfluenceUrl(params.siteUrl, data._links),
  };
}

export async function addConfluenceLabels(pageId: string, labels: string[]): Promise<void> {
  await confluenceRequest<unknown[]>('add Confluence labels', `/wiki/rest/api/content/${encodeURIComponent(pageId)}/label`, {
    method: 'POST',
    body: labels.map((name) => ({ prefix: 'global', name })),
  });
}

export interface ConfluencePageDetail {
  id: string;
  title: string;
  versionNumber: number;
  bodyHtml: string;
  spaceKey?: string;
  url?: string;
}

export async function getConfluencePage(pageId: string, siteUrl?: string): Promise<ConfluencePageDetail> {
  // Confluence Cloud v2 pages API (granular scope read:page:confluence). The v1
  // /wiki/rest/api/content read path returns 401 Authentication Required for Forge apps.
  const data = await confluenceRequest<{
    id?: string;
    title?: string;
    version?: { number?: number };
    body?: { storage?: { value?: string } };
    _links?: { webui?: string; base?: string };
  }>(
    'get Confluence page',
    `/wiki/api/v2/pages/${encodeURIComponent(pageId)}?body-format=storage`,
  );
  if (!data.id) {
    throw new AtlassianApiError('get Confluence page', 200, 'Response did not include page id');
  }
  return {
    id: data.id,
    title: data.title ?? 'Untitled',
    versionNumber: data.version?.number ?? 1,
    bodyHtml: data.body?.storage?.value ?? '',
    spaceKey: undefined,
    url: buildConfluenceUrl(siteUrl, data._links),
  };
}

export async function updateConfluencePage(params: {
  pageId: string;
  title: string;
  html: string;
  versionNumber: number;
  spaceKey?: string;
  message: string;
}): Promise<void> {
  await confluenceRequest<unknown>('update Confluence page', `/wiki/api/v2/pages/${encodeURIComponent(params.pageId)}`, {
    method: 'PUT',
    body: {
      id: params.pageId,
      status: 'current',
      title: params.title,
      body: {
        representation: 'storage',
        value: params.html,
      },
      version: {
        number: params.versionNumber,
        message: params.message,
      },
    },
  });
}

export interface ConfluenceSearchResult {
  id: string;
  title: string;
  url?: string;
  excerpt?: string;
}

export async function searchConfluencePages(cql: string, limit = 10): Promise<ConfluenceSearchResult[]> {
  const data = await confluenceRequest<{
    results?: Array<{
      content?: {
        id?: string;
        title?: string;
        _links?: { webui?: string; base?: string };
      };
      url?: string;
      excerpt?: string;
    }>;
  }>(
    'search Confluence pages',
    `/wiki/rest/api/search?cql=${encodeURIComponent(cql)}&limit=${limit}&expand=content.space,content.version`,
  );
  return (data.results ?? [])
    .filter((item) => item.content?.id)
    .map((item) => ({
      id: String(item.content?.id),
      title: item.content?.title ?? 'Untitled',
      url: buildConfluenceUrl(undefined, item.content?._links) ?? item.url,
      excerpt: item.excerpt,
    }));
}

export interface JiraSearchIssue {
  key: string;
  summary: string;
  status: string;
  labels: string[];
  created?: string;
  issueUrl?: string;
}

export async function searchJiraIssues(jql: string, fields = 'summary,status,labels,created', maxResults = 25): Promise<JiraSearchIssue[]> {
  const data = await jiraRequest<{
    issues?: Array<{
      key?: string;
      self?: string;
      fields?: {
        summary?: string;
        status?: { name?: string };
        labels?: string[];
        created?: string;
      };
    }>;
  }>(
    'search Jira issues',
    `/rest/api/3/search/jql?jql=${encodeURIComponent(jql)}&fields=${encodeURIComponent(fields)}&maxResults=${maxResults}`,
  );
  return (data.issues ?? [])
    .filter((issue) => issue.key)
    .map((issue) => {
      const origin = issue.self?.match(/^(https?:\/\/[^/]+)/i)?.[1];
      return {
        key: String(issue.key),
        summary: issue.fields?.summary ?? String(issue.key),
        status: issue.fields?.status?.name ?? 'Open',
        labels: issue.fields?.labels ?? [],
        created: issue.fields?.created,
        issueUrl: origin ? `${origin}/browse/${issue.key}` : undefined,
      };
    });
}
