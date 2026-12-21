import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  EmptyState,
  Heading,
  Inline,
  Link,
  SectionMessage,
  Stack,
  Text,
  useProductContext,
} from '@forge/react';
import { makeInvoke, rovo } from '@forge/bridge';
import { AGENT_KEY, AGENT_NAME } from '../shared/policy';
import type { CommandCenterData, PanelActionNotice, ResolverDefs } from '../shared/types';
import { AuditLogsTable } from './components/AuditLogsTable';
import { CorridorHealthCard } from './components/CorridorHealthCard';
import { DisputesTable } from './components/DisputesTable';
import { GraphContextCard } from './components/GraphContextCard';
import { KpiCard } from './components/KpiCard';
import { LoadingView, NoticeMessage, SectionCard } from './components/Common';
import { uiStyles } from './ui/styles';
import { formatDateTime, formatNumber, formatUsd, toErrorMessage, type ProductContextLike } from './ui/utils';

const invoke = makeInvoke<ResolverDefs>();

const CommandCenterApp = () => {
  const productContext = useProductContext();
  const siteUrl = (productContext as unknown as ProductContextLike | undefined)?.siteUrl;

  const [data, setData] = useState<CommandCenterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'seed' | 'refresh' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<PanelActionNotice | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const refresh = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'initial') {
        setLoading(true);
      }
      try {
        const result = await invoke('getCommandCenterData', { siteUrl });
        setData(result);
        setError(null);
      } catch (loadError) {
        setError(toErrorMessage(loadError));
      } finally {
        if (mode === 'initial') {
          setLoading(false);
        }
      }
    },
    [siteUrl],
  );

  useEffect(() => {
    void refresh('initial');
  }, [refresh]);

  const handleRefresh = async () => {
    if (busy) {
      return;
    }
    setBusy('refresh');
    setLocalNotice(null);
    await refresh('refresh');
    setBusy(null);
  };

  const handleSeed = async () => {
    if (busy) {
      return;
    }
    setBusy('seed');
    setLocalNotice(null);
    try {
      const result = await invoke('seedDemoData', { siteUrl });
      const warningText = result.warnings.length > 0 ? ` Warnings: ${result.warnings.join(' | ')}` : '';
      const notice: PanelActionNotice = {
        type: 'seed',
        message: `${result.message}${warningText}`,
        severity: result.warnings.length > 0 ? 'warning' : 'success',
      };
      const refreshed = await invoke('getCommandCenterData', { siteUrl });
      setData({ ...refreshed, kpis: refreshed.kpis });
      setLocalNotice(notice);
      setError(null);
    } catch (seedError) {
      setLocalNotice({
        type: 'seed',
        message: `Seeding failed: ${toErrorMessage(seedError)}`,
        severity: 'error',
      });
    } finally {
      setBusy(null);
    }
  };

  const handleOpenRovo = async () => {
    try {
      const enabled = await rovo.isEnabled();
      if (!enabled) {
        setLocalNotice({
          type: 'refresh',
          message:
            'Rovo is not enabled on this site. Ask an organisation admin to activate Rovo, then open Rovo chat and select "MoMo Compliance Triage Officer".',
          severity: 'warning',
        });
        return;
      }
      await rovo.open({
        type: 'forge',
        agentName: AGENT_NAME,
        agentKey: AGENT_KEY,
        prompt:
          'Summarize the open mobile money dispute queue and corridor liquidity for the executive Command Center. Cite the exact Confluence policy clauses and flag any corridor that needs a Treasury top-up.',
      });
    } catch (rovoError) {
      setLocalNotice({
        type: 'refresh',
        message: `Rovo chat could not be opened from this page (${toErrorMessage(rovoError)}). Open Rovo chat and select "${AGENT_NAME}" instead.`,
        severity: 'info',
      });
    }
  };

  const notice = localNotice ?? null;

  return (
    <Box xcss={uiStyles.root}>
      <Stack space="space.300">
        <Box xcss={uiStyles.hero}>
          <Stack space="space.150">
            <Inline spread="space-between" alignBlock="center" alignInline="start" space="space.200" shouldWrap>
              <Stack space="space.050">
                <Heading size="xlarge">MoMoOps Command Center</Heading>
                <Text>
                  Executive Operations &amp; Compliance dashboard for African mobile money corridors · UGX Uganda · KES
                  Kenya · TZS Tanzania
                </Text>
              </Stack>
              <Inline space="space.100" shouldWrap>
                {data?.seeded ? (
                  <Button appearance="primary" isDisabled={busy !== null} onClick={handleSeed}>
                    {busy === 'seed' ? 'Verifying demo data...' : 'Seed Live FinTech Demo Data'}
                  </Button>
                ) : null}
                <Button appearance="default" isDisabled={busy !== null} onClick={handleOpenRovo}>
                  Open Rovo Agent
                </Button>
                <Button appearance="subtle" isDisabled={busy !== null} onClick={handleRefresh}>
                  {busy === 'refresh' ? 'Refreshing...' : 'Refresh'}
                </Button>
              </Inline>
            </Inline>
            {data?.policy ? (
              <Text size="small">
                Governing policy: {data.policy.title} · v{data.policy.version} · effective {data.policy.effectiveDate} ·{' '}
                {data.policy.owner}
              </Text>
            ) : (
              <Text size="small">
                Governing policy: East Africa Mobile Money Reversal &amp; AML SOP 2026 · one-click seed creates the
                Confluence page and live dispute data.
              </Text>
            )}
          </Stack>
        </Box>

        {notice ? <NoticeMessage notice={notice} /> : null}

        {error ? (
          <SectionMessage appearance="error" title="MoMoOps Command Center could not load data">
            <Text>{error}</Text>
          </SectionMessage>
        ) : null}

        {loading && !data ? <LoadingView message="Loading corridor liquidity, disputes and audit records..." /> : null}

        {!loading && data && !data.seeded ? (
          <Stack space="space.200">
            <EmptyState
              header="Seed the live FinTech demo environment"
              description="One click creates the Confluence 'East Africa Mobile Money Reversal & AML SOP 2026' policy page, the reconciliation audit log, and three JSM dispute tickets: a UGX telco timeout, a KES KYC Tier-1 hold, and a TZS super-agent float delay. Teamwork Graph immediately links the tickets to the SOP."
              primaryAction={
                <Button appearance="primary" isDisabled={busy !== null} onClick={handleSeed}>
                  {busy === 'seed' ? 'Seeding live FinTech data...' : 'Seed Live FinTech Demo Data'}
                </Button>
              }
              width="wide"
            />
            <SectionCard title="What the one-click seeder creates">
              <Stack space="space.075">
                <Text>
                  <Text as="span" weight="bold">
                    Confluence SOP:
                  </Text>{' '}
                  East Africa Mobile Money Reversal &amp; AML SOP 2026, with corridor limits (UGX 1,000,000 / KES 35,000
                  / TZS 650,000 auto-reversal thresholds), error-code matrix and clauses SOP-4.1 to SOP-7.1.
                </Text>
                <Text>
                  <Text as="span" weight="bold">
                    UGX dispute:
                  </Text>{' '}
                  MOMO-UGX-8F2A41 — MTN MoMo Uganda timeout, wallet debited, merchant unsettled, eligible for automated
                  reversal under SOP-4.1.
                </Text>
                <Text>
                  <Text as="span" weight="bold">
                    KES dispute:
                  </Text>{' '}
                  MOMO-KES-3C9D17 — M-Pesa KYC Tier-1 hold above the KES 150,000 daily limit, requiring named Compliance
                  Officer sign-off under SOP-4.2.
                </Text>
                <Text>
                  <Text as="span" weight="bold">
                    TZS dispute:
                  </Text>{' '}
                  MOMO-TZS-5E7B02 — super-agent float delay while the TZS corridor float is at 46% of minimum, requiring
                  Treasury top-up under SOP-4.3.
                </Text>
                <Text>
                  <Text as="span" weight="bold">
                    Reconciliation audit log:
                  </Text>{' '}
                  MoMoOps Reconciliation Audit Log 2026 — append-only rows hash-chained in Forge storage and versioned in
                  Confluence.
                </Text>
              </Stack>
            </SectionCard>
          </Stack>
        ) : null}

        {data?.seeded ? (
          <Stack space="space.300">
            <Inline space="space.150" shouldWrap alignBlock="stretch">
              <KpiCard
                label="Open disputes"
                value={`${data.kpis.openDisputes} / ${data.kpis.totalDisputes}`}
                hint={`${data.kpis.blockedOrEscalated} blocked or escalated · P1/P2 triage active`}
              />
              <KpiCard
                label="Open disputed volume"
                value={formatUsd(data.kpis.totalExposureUsd)}
                hint={
                  data.kpis.exposureByCurrency.some((item) => item.count > 0)
                    ? `Indicative USD equivalent · ${data.kpis.exposureByCurrency
                        .filter((item) => item.count > 0)
                        .map((item) => `${item.currency} ${formatNumber(item.amount)}`)
                        .join(' · ')}`
                    : 'No open disputed exposure across UGX, KES or TZS'
                }
              />
              <KpiCard
                label="SLA compliance"
                value={`${data.kpis.slaCompliancePct}%`}
                hint={`${data.kpis.slaMet} of ${data.kpis.slaTotal} disputes resolved or on track within P1 4h / P2 8h SLA`}
              />
              <KpiCard
                label="Reconciliation audit records"
                value={`${data.kpis.auditRecords}`}
                hint={`${data.kpis.approvedReversals} approved reversal(s) · ${data.kpis.autoReversalRatePct}% auto-resolution rate`}
              />
            </Inline>

            <Stack space="space.150">
              <Heading size="medium">Corridor liquidity health</Heading>
              <Inline space="space.150" shouldWrap alignBlock="stretch">
                {data.corridors.map((corridor) => (
                  <CorridorHealthCard key={corridor.code} corridor={corridor} />
                ))}
              </Inline>
            </Stack>

            <Stack space="space.150">
              <Heading size="medium">Active mobile money disputes</Heading>
              <Text size="small" color="color.text.subtle">
                Open and resolved disputes created by the demo seeder, ranked by status, priority and SLA due time.
              </Text>
              <Box xcss={uiStyles.card}>
                <DisputesTable disputes={data.disputes} nowMs={nowMs} />
              </Box>
            </Stack>

            <Stack space="space.150">
              <Heading size="medium">Immutable reconciliation audit logs</Heading>
              <Text size="small" color="color.text.subtle">
                Every Rovo audit, approval, rejection and escalation appends one hash-chained record. Rows are never
                edited or deleted; Confluence page history and Forge storage provide two independent audit trails.
              </Text>
              <Box xcss={uiStyles.card}>
                <AuditLogsTable logs={data.auditLogs} />
              </Box>
            </Stack>

            {data.graph ? <GraphContextCard graph={data.graph} title="Teamwork Graph executive context" /> : null}

            <SectionCard title="Demo environment assets">
              <Stack space="space.100">
                <Inline space="space.150" shouldWrap>
                  {data.seed?.policyPageUrl ? (
                    <Text size="small">
                      <Link href={data.seed.policyPageUrl} openNewTab>
                        Open Confluence SOP
                      </Link>
                    </Text>
                  ) : (
                    <Text size="small" color="color.text.subtle">
                      Confluence SOP page not created; cached SOP snapshot active.
                    </Text>
                  )}
                  {data.seed?.auditLogPageUrl ? (
                    <Text size="small">
                      <Link href={data.seed.auditLogPageUrl} openNewTab>
                        Open reconciliation audit log
                      </Link>
                    </Text>
                  ) : (
                    <Text size="small" color="color.text.subtle">
                      Confluence audit log page not created; Forge hash chain active.
                    </Text>
                  )}
                </Inline>
                {data.seed?.warnings && data.seed.warnings.length > 0 ? (
                  <SectionMessage appearance="warning" title="Seeder warnings">
                    <Stack space="space.050">
                      {data.seed.warnings.map((warning, index) => (
                        <Text key={`warning-${index}`} size="small">
                          {warning}
                        </Text>
                      ))}
                    </Stack>
                  </SectionMessage>
                ) : null}
                <Text size="small" color="color.text.subtle">
                  Seeded by {data.seed?.seededByName ?? 'demo operator'} at {formatDateTime(data.seed?.seededAt)} ·{' '}
                  {data.seed?.tickets.length ?? 0} linked disputes · site {data.seed?.siteUrl ?? 'current site'}
                </Text>
              </Stack>
            </SectionCard>

            <Text size="small" color="color.text.subtle">
              Generated {formatDateTime(data.generatedAt)} · Simulation data for Codegeist 2026 evaluation · Indicative USD
              equivalents use fixed demo FX rates (UGX 3,680 / KES 129 / TZS 2,640 per USD).
            </Text>
          </Stack>
        ) : null}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <CommandCenterApp />
  </React.StrictMode>,
);
