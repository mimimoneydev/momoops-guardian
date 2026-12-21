import {
  ERROR_CODE_LABELS,
  SUPPORTED_CURRENCIES,
  SUPPORTED_ERROR_CODES,
  getCorridorConfigs,
  getPolicyDocument,
} from '../shared/policy';
import type {
  ComplianceAssessment,
  CorridorConfig,
  CurrencyCode,
  DisputeRecord,
  ErrorCode,
  TransactionRecord,
} from '../shared/types';
import * as engine from '../services/momoEngine';
import * as store from '../services/store';

export interface McpToolResult {
  ok: boolean;
  [key: string]: unknown;
}

function normalizeCurrencyCode(value: unknown): CurrencyCode | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const code = value.trim().toUpperCase();
  return (SUPPORTED_CURRENCIES as string[]).includes(code) ? (code as CurrencyCode) : undefined;
}

function normalizeErrorCode(value: unknown): ErrorCode | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const code = value.trim().toUpperCase();
  return (SUPPORTED_ERROR_CODES as string[]).includes(code) ? (code as ErrorCode) : undefined;
}

function parseAmount(value: unknown): number | undefined {
  const amount = typeof value === 'number' ? value : typeof value === 'string' ? Number(value.replace(/,/g, '')) : NaN;
  return Number.isFinite(amount) && amount > 0 ? amount : undefined;
}

function round(value: number, digits = 0): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export async function getDisputeQueueStatus(payload: {
  currency?: string;
} = {}): Promise<McpToolResult> {
  const rawCurrency = payload.currency?.trim().toUpperCase();
  let filter: CurrencyCode | undefined;
  if (rawCurrency && rawCurrency !== 'ALL') {
    filter = normalizeCurrencyCode(rawCurrency);
    if (!filter) {
      return {
        ok: false,
        error: `Unsupported currency "${payload.currency}". Use UGX, KES, TZS, or ALL.`,
        supportedCurrencies: SUPPORTED_CURRENCIES,
      };
    }
  }

  const snapshot = await engine.getQueueSnapshot(filter);
  const policy = (await store.getPolicy()) ?? getPolicyDocument();
  if (!snapshot.seeded) {
    return {
      ok: false,
      error: 'The MoMoOps demo environment has not been seeded yet. Open the MoMoOps Guardian JSM issue panel or Confluence Command Center and click "Seed Live FinTech Demo Data".',
      seeded: false,
      generatedAt: snapshot.generatedAt,
    };
  }

  return {
    ok: true,
    tool: 'get_dispute_queue_status',
    generatedAt: snapshot.generatedAt,
    filterCurrency: snapshot.filterCurrency,
    scope: 'Open mobile money disputes with priority P1 or P2. Exposure totals cover all open disputes in scope.',
    openHighPriorityDisputes: snapshot.openHighPriorityDisputes.map((row) => ({
      issueKey: row.issueKey,
      transactionId: row.transactionId,
      corridor: row.corridor,
      amount: row.amount,
      currency: row.corridor,
      errorCode: row.errorCode,
      priority: row.priority,
      decision: row.decision,
      badgeLabel: row.badgeLabel,
      slaMinutesRemaining: row.slaMinutesRemaining,
      status: row.status,
      url: row.url,
    })),
    totalExposureByCurrency: snapshot.totalExposureByCurrency,
    totalOpenExposureUsd: snapshot.totalOpenExposureUsd,
    totalOpenDisputes: snapshot.totalOpenDisputes,
    governingPolicy: {
      title: policy.title,
      version: policy.version,
      pageUrl: policy.pageUrl,
    },
    note: 'Exposure is indicative; USD equivalents use fixed demo FX rates stored in the corridor policy snapshot.',
  };
}

export async function validateReversalThreshold(payload: {
  amount?: number | string;
  currency?: string;
  errorCode?: string;
  transactionId?: string;
}): Promise<McpToolResult> {
  const amount = parseAmount(payload.amount);
  if (amount === undefined) {
    return {
      ok: false,
      error: 'amount must be a positive number.',
      example: { amount: 480000, currency: 'UGX', errorCode: 'ERR_TELCO_TIMEOUT_504' },
    };
  }
  const currency = normalizeCurrencyCode(payload.currency);
  if (!currency) {
    return {
      ok: false,
      error: `Unsupported currency "${payload.currency ?? ''}". Use UGX, KES, or TZS.`,
      supportedCurrencies: SUPPORTED_CURRENCIES,
    };
  }
  const errorCode = normalizeErrorCode(payload.errorCode);
  if (!errorCode) {
    return {
      ok: false,
      error: `Unsupported errorCode "${payload.errorCode ?? ''}".`,
      supportedErrorCodes: SUPPORTED_ERROR_CODES,
      errorCodeMeanings: ERROR_CODE_LABELS,
    };
  }

  const storedCorridors = await store.getCorridors();
  const corridors = storedCorridors ?? getCorridorConfigs();
  const policy = (await store.getPolicy()) ?? getPolicyDocument();
  const corridor = corridors[currency]!;
  const now = new Date().toISOString();
  const transactionId = payload.transactionId?.trim().toUpperCase() || `PREVIEW-${currency}-${Math.round(amount)}`;
  const isSettledDuplicate = errorCode === 'STATUS_SETTLED_DUP';

  const transaction: TransactionRecord = {
    transactionId,
    telcoReference: isSettledDuplicate ? 'SETTLED-REGISTRY-MATCH' : 'VALIDATION-ONLY',
    corridor: currency,
    provider: corridor.providers[0] ?? `${currency} mobile money provider`,
    amount,
    fee: 0,
    customerName: 'Policy validation preview',
    merchantName: 'Policy validation preview',
    errorCode,
    walletDebited: true,
    settled: isSettledDuplicate,
    status: isSettledDuplicate
      ? 'SETTLED'
      : errorCode === 'ERR_KYC_TIER_LIMIT'
        ? 'KYC_HOLD'
        : errorCode === 'ERR_AGENT_FLOAT_LOW'
          ? 'AGENT_FLOAT_PENDING'
          : 'TELCO_SETTLEMENT_PENDING',
    createdAt: now,
    ...(isSettledDuplicate ? { settledAt: now } : {}),
  };

  const dispute: DisputeRecord = {
    issueKey: transactionId.startsWith('UNLINKED-') ? transactionId : `PREVIEW-${transactionId.slice(-6)}`,
    transactionId,
    corridor: currency,
    errorCode,
    priority: 'P2',
    summary: `Threshold validation for ${transactionId}`,
    createdAt: now,
    slaDueAt: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
    source: 'jira',
    status: 'OPEN',
  };

  const assessment: ComplianceAssessment = engine.assessDispute(dispute, transaction, policy, corridors);

  return {
    ok: true,
    tool: 'validate_reversal_threshold',
    input: {
      amount,
      currency,
      errorCode,
      transactionId: payload.transactionId,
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
    automatedReversalPermitted: assessment.autoReversalAllowed,
    decision: assessment.decision,
    badgeLabel: assessment.badgeLabel,
    recommendedAction: assessment.recommendedAction,
    requiresHumanSignOff: assessment.requiresHumanSignOff,
    duplicateRisk: assessment.duplicateRisk,
    headline: assessment.headline,
    rationale: assessment.rationale,
    checks: assessment.checks,
    policyCitations: assessment.citations,
    resolutionSummary: assessment.resolutionSummary,
    governingPolicy: {
      title: policy.title,
      version: policy.version,
      pageUrl: policy.pageUrl,
    },
    disclaimer: 'Policy pre-check only. This tool does not move funds. Verify the live transaction and settlement state before approving; STATUS_SETTLED_DUP always blocks reversal.',
  };
}

export async function checkCorridorLiquidity(payload: {
  currency?: string;
} = {}): Promise<McpToolResult> {
  const rawCurrency = payload.currency?.trim().toUpperCase();
  let filter: CurrencyCode | undefined;
  if (rawCurrency && rawCurrency !== 'ALL') {
    filter = normalizeCurrencyCode(rawCurrency);
    if (!filter) {
      return {
        ok: false,
        error: `Unsupported currency "${payload.currency}". Use UGX, KES, TZS, or ALL.`,
        supportedCurrencies: SUPPORTED_CURRENCIES,
      };
    }
  }

  const stored = await store.getCorridors();
  const corridors: Record<CurrencyCode, CorridorConfig> = stored ?? getCorridorConfigs();
  const policy = (await store.getPolicy()) ?? getPolicyDocument();
  const { rows, seed } = await engine.getDisputeRows();
  const selected = SUPPORTED_CURRENCIES.filter((code) => !filter || code === filter);

  const views = selected.map((code) => {
    const corridor = corridors[code];
    const openForCorridor = rows.filter((row) => row.corridor === code && row.status === 'OPEN');
    const coveragePct = round((corridor.floatBalance / corridor.minAgentFloat) * 100);
    const shortfall = Math.max(0, corridor.minAgentFloat - corridor.floatBalance);
    const alert =
      corridor.health === 'CRITICAL'
        ? `${code} float is critically below minimum: ${round(coveragePct)}% coverage, shortfall ${code} ${shortfall.toLocaleString('en-US')}.`
        : corridor.health === 'WATCH'
          ? `${code} float is approaching the minimum threshold: ${round(coveragePct)}% coverage.`
          : undefined;
    return {
      currency: code,
      country: corridor.country,
      providers: corridor.providers,
      health: corridor.health,
      floatBalance: corridor.floatBalance,
      minAgentFloat: corridor.minAgentFloat,
      targetAgentFloat: corridor.targetAgentFloat,
      coveragePct,
      shortfall,
      autoReversalLimit: corridor.autoReversalLimit,
      tier1DailyLimit: corridor.tier1DailyLimit,
      openDisputes: openForCorridor.length,
      openExposure: openForCorridor.reduce((sum, row) => sum + row.amount, 0),
      alert,
      healthReason: corridor.healthReason,
    };
  });

  const alerts = views.filter((view) => view.health !== 'HEALTHY').map((view) => view.alert ?? view.healthReason);

  return {
    ok: true,
    tool: 'check_corridor_liquidity',
    generatedAt: new Date().toISOString(),
    seeded: Boolean(seed),
    filterCurrency: filter ?? 'ALL',
    allCorridorsHealthy: views.every((view) => view.health === 'HEALTHY'),
    corridors: views,
    alerts,
    recommendedAction: alerts.length > 0
      ? 'Treasury should authorize a super-agent float top-up for any CRITICAL corridor before releasing pending settlements (SOP-4.3).'
      : 'No corridor liquidity action required.',
    governingPolicy: {
      title: policy.title,
      version: policy.version,
      pageUrl: policy.pageUrl,
      clause: 'SOP-4.3',
    },
  };
}
