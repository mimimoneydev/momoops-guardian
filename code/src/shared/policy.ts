import type {
  AuditRecord,
  ComplianceAssessment,
  CorridorConfig,
  CurrencyCode,
  ErrorCode,
  PolicyClause,
  PolicyDocument,
  TicketPriority,
  TransactionRecord,
} from './types';

export const AGENT_KEY = 'momo-triage-officer';
export const AGENT_NAME = 'MoMo Compliance Triage Officer';
export const POLICY_TITLE = 'East Africa Mobile Money Reversal & AML SOP 2026';
export const POLICY_VERSION = '2026.12';
export const POLICY_EFFECTIVE_DATE = '2026-12-01';
export const POLICY_OWNER = 'Regional Treasury & AML Compliance';
export const AUDIT_LOG_TITLE = 'MoMoOps Reconciliation Audit Log 2026';

export const SUPPORTED_CURRENCIES: CurrencyCode[] = ['UGX', 'KES', 'TZS'];
export const SUPPORTED_ERROR_CODES: ErrorCode[] = [
  'ERR_TELCO_TIMEOUT_504',
  'ERR_KYC_TIER_LIMIT',
  'ERR_AGENT_FLOAT_LOW',
  'STATUS_SETTLED_DUP',
];

export const ERROR_CODE_LABELS: Record<ErrorCode, string> = {
  ERR_TELCO_TIMEOUT_504: 'Telco gateway timeout — wallet debited, merchant settlement pending',
  ERR_KYC_TIER_LIMIT: 'KYC Tier-1 daily wallet limit exceeded — compliance hold',
  ERR_AGENT_FLOAT_LOW: 'Super-agent float below minimum — settlement top-up delayed',
  STATUS_SETTLED_DUP: 'Duplicate dispute for an already-settled transaction — double-payout risk',
};

export const CORRIDOR_POLICIES: Record<CurrencyCode, CorridorConfig> = {
  UGX: {
    code: 'UGX',
    country: 'Uganda',
    currencyName: 'Ugandan Shilling',
    currencySymbol: 'USh',
    providers: ['MTN MoMo Uganda', 'Airtel Money Uganda'],
    autoReversalLimit: 1_000_000,
    tier1DailyLimit: 5_000_000,
    minAgentFloat: 300_000_000,
    targetAgentFloat: 500_000_000,
    floatBalance: 642_500_000,
    usdRate: 3_680,
    health: 'HEALTHY',
    healthReason: 'Float coverage is 214% of the regulatory minimum; both telco gateways settling within SLA.',
  },
  KES: {
    code: 'KES',
    country: 'Kenya',
    currencyName: 'Kenyan Shilling',
    currencySymbol: 'KSh',
    providers: ['M-Pesa Safaricom', 'Airtel Money Kenya'],
    autoReversalLimit: 35_000,
    tier1DailyLimit: 150_000,
    minAgentFloat: 4_000_000,
    targetAgentFloat: 7_000_000,
    floatBalance: 6_840_000,
    usdRate: 129,
    health: 'HEALTHY',
    healthReason: 'Float coverage is 171% of the minimum; M-Pesa settlement queue is normal.',
  },
  TZS: {
    code: 'TZS',
    country: 'Tanzania',
    currencyName: 'Tanzanian Shilling',
    currencySymbol: 'TSh',
    providers: ['M-Pesa Vodacom', 'Tigo Pesa'],
    autoReversalLimit: 650_000,
    tier1DailyLimit: 1_000_000,
    minAgentFloat: 400_000_000,
    targetAgentFloat: 650_000_000,
    floatBalance: 182_400_000,
    usdRate: 2_640,
    health: 'CRITICAL',
    healthReason: 'Float coverage is 46% of the minimum; super-agent top-ups are delayed in Dodoma and Mwanza.',
  },
};

export const POLICY_CLAUSES: PolicyClause[] = [
  {
    clause: 'SOP-1.1',
    title: 'Purpose and corridor scope',
    summary:
      'This SOP governs dispute triage, reversal authorization, duplicate-payout prevention, liquidity escalation and reconciliation logging for UGX, KES and TZS mobile money corridors.',
    appliesTo: [
      'ERR_TELCO_TIMEOUT_504',
      'ERR_KYC_TIER_LIMIT',
      'ERR_AGENT_FLOAT_LOW',
      'STATUS_SETTLED_DUP',
    ],
  },
  {
    clause: 'SOP-4.1',
    title: 'Telco timeout auto-reversal limit',
    summary:
      'When the customer wallet is debited, the merchant is not settled, the error is ERR_TELCO_TIMEOUT_504 and the amount is within the corridor auto-reversal limit (UGX 1,000,000 / KES 35,000 / TZS 650,000), Operations may auto-reverse after confirming there is no settled duplicate.',
    appliesTo: ['ERR_TELCO_TIMEOUT_504'],
  },
  {
    clause: 'SOP-4.2',
    title: 'KYC Tier-1 limit holds',
    summary:
      'ERR_KYC_TIER_LIMIT is never auto-reversed. A named Compliance Officer must confirm the Tier-1 daily wallet limit breach and verify Tier-2 upgrade evidence before any manual reversal is recorded.',
    appliesTo: ['ERR_KYC_TIER_LIMIT'],
  },
  {
    clause: 'SOP-4.3',
    title: 'Super-agent float and Treasury top-ups',
    summary:
      'ERR_AGENT_FLOAT_LOW is a Treasury liquidity event. Treasury must authorize a super-agent float top-up before settlement release; customer reversal is not the default remedy while the corridor float is below minimum.',
    appliesTo: ['ERR_AGENT_FLOAT_LOW'],
  },
  {
    clause: 'SOP-5.1',
    title: 'Duplicate settlement block',
    summary:
      'Never reverse or re-credit a transaction that is already settled or linked to a settled duplicate. Flag the dispute as potential double-payout fraud and escalate to Compliance for investigation.',
    appliesTo: ['STATUS_SETTLED_DUP'],
  },
  {
    clause: 'SOP-6.1',
    title: 'Reconciliation audit record',
    summary:
      'Every audit, approval, rejection or escalation must append exactly one row to the MoMoOps Reconciliation Audit Log in Confluence with sequence, actor, decision, policy clause, rationale and tamper-evident hash.',
    appliesTo: [
      'ERR_TELCO_TIMEOUT_504',
      'ERR_KYC_TIER_LIMIT',
      'ERR_AGENT_FLOAT_LOW',
      'STATUS_SETTLED_DUP',
    ],
  },
  {
    clause: 'SOP-6.2',
    title: 'Segregation of duties',
    summary:
      'Amber decisions require a named human Compliance Officer or Treasury approver. The Rovo Agent may audit, explain and escalate, but it must never self-approve a KYC hold, float top-up or limit breach.',
    appliesTo: ['ERR_KYC_TIER_LIMIT', 'ERR_AGENT_FLOAT_LOW', 'ERR_TELCO_TIMEOUT_504'],
  },
  {
    clause: 'SOP-7.1',
    title: 'Dispute resolution SLA',
    summary:
      'P1 disputes target a 4-hour resolution SLA and P2 disputes target an 8-hour SLA. Open breaches and at-risk disputes are reported on the executive Command Center.',
    appliesTo: [
      'ERR_TELCO_TIMEOUT_504',
      'ERR_KYC_TIER_LIMIT',
      'ERR_AGENT_FLOAT_LOW',
      'STATUS_SETTLED_DUP',
    ],
  },
];

export function getPolicyDocument(): PolicyDocument {
  return {
    title: POLICY_TITLE,
    version: POLICY_VERSION,
    effectiveDate: POLICY_EFFECTIVE_DATE,
    owner: POLICY_OWNER,
    clauses: POLICY_CLAUSES.map((clause) => ({ ...clause, appliesTo: [...clause.appliesTo] })),
  };
}

export function getCorridorConfigs(): Record<CurrencyCode, CorridorConfig> {
  return {
    UGX: { ...CORRIDOR_POLICIES.UGX, providers: [...CORRIDOR_POLICIES.UGX.providers] },
    KES: { ...CORRIDOR_POLICIES.KES, providers: [...CORRIDOR_POLICIES.KES.providers] },
    TZS: { ...CORRIDOR_POLICIES.TZS, providers: [...CORRIDOR_POLICIES.TZS.providers] },
  };
}

export interface ScenarioSeed {
  key: string;
  transaction: Omit<TransactionRecord, 'createdAt' | 'settledAt'>;
  summary: string;
  descriptionLines: string[];
  priority: TicketPriority;
  slaHours: number;
  createdMinutesAgo: number;
  labels: string[];
}

export const SCENARIO_SEEDS: ScenarioSeed[] = [
  {
    key: 'ugx-telco-timeout',
    transaction: {
      transactionId: 'MOMO-UGX-8F2A41',
      telcoReference: 'MTN-UGX-7741-8F2A',
      corridor: 'UGX',
      provider: 'MTN MoMo Uganda',
      amount: 480_000,
      fee: 6_000,
      customerName: 'Nakato Traders Ltd',
      merchantName: 'Kampala Hardware Junction',
      errorCode: 'ERR_TELCO_TIMEOUT_504',
      walletDebited: true,
      settled: false,
      status: 'TELCO_SETTLEMENT_PENDING',
    },
    summary:
      '[MoMoOps] UGX 480,000 merchant settlement stuck — ERR_TELCO_TIMEOUT_504 (MOMO-UGX-8F2A41)',
    descriptionLines: [
      'MoMoOps Guardian demo dispute — Uganda corridor.',
      'Customer Nakato Traders Ltd paid Kampala Hardware Junction via MTN MoMo Uganda.',
      'The customer wallet was debited, but the telco gateway returned a 504 timeout before merchant settlement completed.',
      'Requested outcome: verify the telco reference, confirm no settled duplicate, and auto-reverse if the amount is within the UGX 1,000,000 SOP limit.',
    ],
    priority: 'P1',
    slaHours: 4,
    createdMinutesAgo: 192,
    labels: ['momo-dispute', 'corridor-ugx', 'error-err_telco_timeout_504', 'priority-p1'],
  },
  {
    key: 'kes-kyc-hold',
    transaction: {
      transactionId: 'MOMO-KES-3C9D17',
      telcoReference: 'MPESA-KES-5520-3C9D',
      corridor: 'KES',
      provider: 'M-Pesa Safaricom',
      amount: 185_000,
      fee: 1_200,
      customerName: 'Amina Wanjiku',
      merchantName: 'Nairobi Solar Works',
      errorCode: 'ERR_KYC_TIER_LIMIT',
      walletDebited: true,
      settled: false,
      status: 'KYC_HOLD',
    },
    summary:
      '[MoMoOps] KES 185,000 held for KYC Tier-1 limit — ERR_KYC_TIER_LIMIT (MOMO-KES-3C9D17)',
    descriptionLines: [
      'MoMoOps Guardian demo dispute — Kenya corridor.',
      'Customer Amina Wanjiku attempted a KES 185,000 payment to Nairobi Solar Works through M-Pesa Safaricom.',
      'The wallet was debited, then the transaction was placed on hold because it exceeds the KES 150,000 Tier-1 daily wallet limit.',
      'Requested outcome: Compliance Officer review of Tier-1 breach and Tier-2 upgrade evidence before any manual reversal.',
    ],
    priority: 'P1',
    slaHours: 4,
    createdMinutesAgo: 125,
    labels: ['momo-dispute', 'corridor-kes', 'error-err_kyc_tier_limit', 'priority-p1'],
  },
  {
    key: 'tzs-agent-float',
    transaction: {
      transactionId: 'MOMO-TZS-5E7B02',
      telcoReference: 'VODA-TZS-6308-5E7B',
      corridor: 'TZS',
      provider: 'M-Pesa Vodacom',
      amount: 420_000,
      fee: 3_500,
      customerName: 'Juma Mkwawa',
      merchantName: 'Dodoma Agro Supply',
      agentName: 'Dodoma Central Super-Agent',
      errorCode: 'ERR_AGENT_FLOAT_LOW',
      walletDebited: true,
      settled: false,
      status: 'AGENT_FLOAT_PENDING',
    },
    summary:
      '[MoMoOps] TZS 420,000 agent float delay — ERR_AGENT_FLOAT_LOW (MOMO-TZS-5E7B02)',
    descriptionLines: [
      'MoMoOps Guardian demo dispute — Tanzania corridor.',
      'Customer Juma Mkwawa paid Dodoma Agro Supply through the Dodoma Central Super-Agent on M-Pesa Vodacom.',
      'The customer wallet was debited, but the super-agent float top-up was delayed and the merchant settlement is pending.',
      'Requested outcome: Treasury review of TZS corridor liquidity and authorization of a super-agent float top-up before settlement release.',
    ],
    priority: 'P2',
    slaHours: 8,
    createdMinutesAgo: 310,
    labels: ['momo-dispute', 'corridor-tzs', 'error-err_agent_float_low', 'priority-p2'],
  },
];

export const SETTLED_REGISTRY_SEED: Omit<TransactionRecord, 'createdAt' | 'settledAt'> & {
  createdMinutesAgo: number;
  settledMinutesAgo: number;
} = {
  transactionId: 'MOMO-UGX-2B8E19',
  telcoReference: 'MTN-UGX-1102-2B8E',
  corridor: 'UGX',
  provider: 'MTN MoMo Uganda',
  amount: 250_000,
  fee: 3_000,
  customerName: 'Ssembatya Logistics',
  merchantName: 'Entebbe Fuel Stop',
  errorCode: 'STATUS_SETTLED_DUP',
  walletDebited: true,
  settled: true,
  status: 'SETTLED',
  createdMinutesAgo: 460,
  settledMinutesAgo: 452,
};

export function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(amount: number, corridor: CorridorConfig): string {
  return `${corridor.code} ${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

export function buildPolicyPageHtml(
  policy: PolicyDocument,
  corridors: Record<CurrencyCode, CorridorConfig>,
): string {
  const limitRows = SUPPORTED_CURRENCIES.map((code) => {
    const c = corridors[code];
    return `<tr>
      <td><strong>${escapeHtml(c.code)}</strong> — ${escapeHtml(c.country)}</td>
      <td>${escapeHtml(c.providers.join(', '))}</td>
      <td>${escapeHtml(formatMoney(c.autoReversalLimit, c))}</td>
      <td>${escapeHtml(formatMoney(c.tier1DailyLimit, c))}</td>
      <td>${escapeHtml(formatMoney(c.minAgentFloat, c))}</td>
      <td>${escapeHtml(formatMoney(c.targetAgentFloat, c))}</td>
    </tr>`;
  }).join('\n');

  const errorRows = SUPPORTED_ERROR_CODES.map((code) => {
    const clause = policy.clauses.find((item) => item.appliesTo.includes(code));
    return `<tr>
      <td><code>${escapeHtml(code)}</code></td>
      <td>${escapeHtml(ERROR_CODE_LABELS[code])}</td>
      <td>${escapeHtml(clause ? `${clause.clause} — ${clause.title}` : 'SOP-1.1')}</td>
    </tr>`;
  }).join('\n');

  const clauseBlocks = policy.clauses
    .map(
      (clause) => `<h3>${escapeHtml(clause.clause)} — ${escapeHtml(clause.title)}</h3>
<p>${escapeHtml(clause.summary)}</p>`,
    )
    .join('\n');

  return `<h1>${escapeHtml(policy.title)}</h1>
<p><strong>Version:</strong> ${escapeHtml(policy.version)} &nbsp;|&nbsp; <strong>Effective:</strong> ${escapeHtml(policy.effectiveDate)} &nbsp;|&nbsp; <strong>Control owner:</strong> ${escapeHtml(policy.owner)}</p>
<p>This page is the governing Confluence policy for MoMoOps Guardian. The Rovo Compliance Triage Officer and the JSM issue panel cite these clauses before recommending any mobile money reversal, Treasury top-up or rejection.</p>
<h2>1. Corridor limits</h2>
<table>
<thead>
<tr><th>Corridor</th><th>Mobile money providers</th><th>Auto-reversal limit</th><th>Tier-1 daily wallet limit</th><th>Minimum agent float</th><th>Target agent float</th></tr>
</thead>
<tbody>
${limitRows}
</tbody>
</table>
<h2>2. Error-code decision matrix</h2>
<table>
<thead>
<tr><th>Error code</th><th>Meaning</th><th>Governing clause</th></tr>
</thead>
<tbody>
${errorRows}
</tbody>
</table>
<h2>3. Decision rules</h2>
<ul>
<li><strong>GREEN — READY TO REVERSE:</strong> only for <code>ERR_TELCO_TIMEOUT_504</code> where the wallet was debited, the merchant is unsettled, the amount is within the corridor auto-reversal limit and no settled duplicate exists.</li>
<li><strong>AMBER — COMPLIANCE REVIEW REQUIRED:</strong> <code>ERR_KYC_TIER_LIMIT</code>, <code>ERR_AGENT_FLOAT_LOW</code>, and any telco timeout above the auto-reversal limit. A named human approver must sign off in the JSM issue panel.</li>
<li><strong>RED — BLOCKED:</strong> <code>STATUS_SETTLED_DUP</code> or any transaction already marked settled. Never re-credit; escalate as potential double-payout fraud.</li>
</ul>
<h2>4. Policy clauses</h2>
${clauseBlocks}
<h2>5. Reconciliation logging</h2>
<p>Every Rovo audit, approval, rejection and escalation appends one row to the <strong>${escapeHtml(AUDIT_LOG_TITLE)}</strong> page in this space. Rows are append-only and hash-chained in Forge storage; Confluence page history provides a second, independently versioned audit trail.</p>
<p><em>Demo note: thresholds, float balances and transaction records in this environment are deterministic simulation data for evaluation of MoMoOps Guardian.</em></p>`;
}

export function buildAuditLogPageHtml(): string {
  return `<h1>${escapeHtml(AUDIT_LOG_TITLE)}</h1>
<p><strong>Control owner:</strong> ${escapeHtml(POLICY_OWNER)} &nbsp;|&nbsp; <strong>Governing policy:</strong> ${escapeHtml(POLICY_TITLE)} (${escapeHtml(POLICY_VERSION)}) &nbsp;|&nbsp; <strong>Integrity:</strong> append-only rows, hash-chained in Forge storage and versioned in Confluence.</p>
<table>
<thead>
<tr>
<th>Seq</th>
<th>Timestamp (UTC)</th>
<th>Dispute</th>
<th>Transaction</th>
<th>Corridor / amount</th>
<th>Decision / action</th>
<th>Policy clauses</th>
<th>Actor</th>
<th>Record hash</th>
</tr>
</thead>
<tbody>
</tbody>
</table>
<p><em>Rows are appended by the MoMoOps Guardian Rovo Agent and the JSM issue panel. Do not edit rows manually.</em></p>`;
}

export function buildAuditRowHtml(record: AuditRecord): string {
  const amount = `${record.currency} ${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(record.amount)}`;
  return `<tr>
<td>${escapeHtml(record.sequence)}</td>
<td>${escapeHtml(record.createdAt)}</td>
<td>${escapeHtml(record.issueKey)}</td>
<td><code>${escapeHtml(record.transactionId)}</code></td>
<td>${escapeHtml(record.corridor)} / ${escapeHtml(amount)}</td>
<td><strong>${escapeHtml(record.decision)}</strong><br/>${escapeHtml(record.action)}</td>
<td>${escapeHtml(record.policyClauses.join(', '))}</td>
<td>${escapeHtml(record.actorName)}<br/><small>${escapeHtml(record.actorRole)}</small></td>
<td><code>${escapeHtml(record.recordHash.slice(0, 16))}…</code></td>
</tr>`;
}

export function appendAuditRowToHtml(existingHtml: string, record: AuditRecord): string {
  const row = buildAuditRowHtml(record);
  const closingIndex = existingHtml.toLowerCase().lastIndexOf('</tbody>');
  if (closingIndex >= 0) {
    return `${existingHtml.slice(0, closingIndex)}${row}\n${existingHtml.slice(closingIndex)}`;
  }
  return `${existingHtml}\n<table><thead><tr><th>Seq</th><th>Timestamp (UTC)</th><th>Dispute</th><th>Transaction</th><th>Corridor / amount</th><th>Decision / action</th><th>Policy clauses</th><th>Actor</th><th>Record hash</th></tr></thead><tbody>${row}</tbody></table>`;
}

export function buildResolutionComment(
  record: AuditRecord,
  assessment: ComplianceAssessment,
  extra: { auditLogPageUrl?: string } = {},
): string {
  const lines: string[] = [];
  const headingByAction: Record<AuditRecord['action'], string> = {
    ROVO_AUDIT: 'Rovo compliance audit completed — no funds moved',
    REVERSAL_APPROVED: 'Reversal / resolution approved and reconciliation logged',
    REVERSAL_REJECTED: 'Reversal rejected — reconciliation logged',
    ESCALATED: 'Escalated for human compliance / treasury sign-off',
    BLOCKED_ATTEMPT: 'Reversal blocked — duplicate / AML control',
  };
  lines.push(`MoMoOps Guardian — ${headingByAction[record.action]}`);
  lines.push(`Decision: ${assessment.badgeLabel}`);
  lines.push(`Transaction: ${record.transactionId} | Corridor: ${record.corridor} | Amount: ${record.currency} ${record.amount.toLocaleString('en-US')}`);
  lines.push(`Policy: ${record.policyTitle} (${record.policyClauses.join(', ')})`);
  lines.push(`Rationale: ${record.rationale}`);
  lines.push(`Resolution: ${record.resolutionSummary}`);
  lines.push(`Actor: ${record.actorName} (${record.actorRole})`);
  lines.push(`Audit record: #${record.sequence} | hash ${record.recordHash.slice(0, 24)}…`);
  if (extra.auditLogPageUrl) {
    lines.push(`Confluence audit log: ${extra.auditLogPageUrl}`);
  }
  return lines.join('\n');
}
