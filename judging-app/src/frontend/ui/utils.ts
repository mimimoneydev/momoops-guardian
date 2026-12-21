import type {
  AuditAction,
  ConfidenceLevel,
  CurrencyCode,
  PanelActionNotice,
} from '../../shared/types';

export interface ProductContextLike {
  extension?: unknown;
  siteUrl?: string;
  accountId?: string;
  [key: string]: unknown;
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  return `${currency} ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(amount)}`;
}

export function formatUsd(amount: number): string {
  return `$${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(amount)}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value);
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) {
    return '—';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return `${date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  })} UTC`;
}

function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  return `${mins}m`;
}

export function formatSla(slaDueAt: string, nowMs: number): string {
  const dueMs = Date.parse(slaDueAt);
  if (Number.isNaN(dueMs)) {
    return 'SLA unavailable';
  }
  const diffMinutes = Math.round((dueMs - nowMs) / 60_000);
  if (diffMinutes <= 0) {
    return `Breached by ${formatDuration(-diffMinutes)}`;
  }
  return `${formatDuration(diffMinutes)} left`;
}

export function lozengeAppearance(confidence: ConfidenceLevel): 'success' | 'warning' | 'danger' {
  if (confidence === 'GREEN') {
    return 'success';
  }
  if (confidence === 'AMBER') {
    return 'warning';
  }
  return 'danger';
}

export function confidenceWord(confidence: ConfidenceLevel): string {
  if (confidence === 'GREEN') {
    return 'Green';
  }
  if (confidence === 'AMBER') {
    return 'Amber';
  }
  return 'Red';
}

export function noticeAppearance(severity: PanelActionNotice['severity']): 'success' | 'warning' | 'error' | 'information' {
  switch (severity) {
    case 'success':
      return 'success';
    case 'warning':
      return 'warning';
    case 'error':
      return 'error';
    default:
      return 'information';
  }
}

export function actionLabel(action: AuditAction): string {
  switch (action) {
    case 'ROVO_AUDIT':
      return 'Rovo audit';
    case 'REVERSAL_APPROVED':
      return 'Reversal approved';
    case 'REVERSAL_REJECTED':
      return 'Reversal rejected';
    case 'ESCALATED':
      return 'Escalated';
    case 'BLOCKED_ATTEMPT':
      return 'Blocked attempt';
    default:
      return action;
  }
}

export function decisionShortLabel(decision: string): string {
  switch (decision) {
    case 'READY_TO_REVERSE':
      return 'Ready to reverse';
    case 'COMPLIANCE_REVIEW_REQUIRED':
      return 'Compliance review required';
    case 'BLOCKED':
      return 'Blocked';
    default:
      return decision;
  }
}

export function shortHash(hash: string | undefined, length = 16): string {
  if (!hash) {
    return '—';
  }
  return `${hash.slice(0, length)}…`;
}

export function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

export function extractIssueKey(context: ProductContextLike | undefined): string {
  if (!context) {
    return '';
  }
  const extension = (context.extension ?? {}) as Record<string, unknown>;
  const issue = (extension.issue ?? {}) as Record<string, unknown>;
  const candidate =
    issue.key ??
    extension.issueKey ??
    (context as Record<string, unknown>).issueKey ??
    ((context as Record<string, unknown>).issue as Record<string, unknown> | undefined)?.key;
  return typeof candidate === 'string' ? candidate : '';
}

export function errorCodeTone(code: string): string {
  switch (code) {
    case 'ERR_TELCO_TIMEOUT_504':
      return 'Telco timeout';
    case 'ERR_KYC_TIER_LIMIT':
      return 'KYC hold';
    case 'ERR_AGENT_FLOAT_LOW':
      return 'Agent float';
    case 'STATUS_SETTLED_DUP':
      return 'Settled duplicate';
    default:
      return code;
  }
}
