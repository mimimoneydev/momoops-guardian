import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Inline,
  SectionMessage,
  Stack,
  Text,
  useProductContext,
} from '@forge/react';
import { makeInvoke, rovo } from '@forge/bridge';
import { AGENT_KEY, AGENT_NAME } from '../shared/policy';
import type { PanelActionNotice, PanelData, ResolverDefs } from '../shared/types';
import { AuditTrailCard } from './components/AuditTrailCard';
import { CommonFooterLinks } from './components/CommonFooterLinks';
import { ComplianceChecksCard } from './components/ComplianceChecksCard';
import { ConfidenceBanner } from './components/ConfidenceBanner';
import { GraphContextCard } from './components/GraphContextCard';
import { LoadingView, NoticeMessage, SectionCard } from './components/Common';
import { SeedTicketsList } from './components/SeedTicketsList';
import { TelemetryCard } from './components/TelemetryCard';
import { uiStyles } from './ui/styles';
import { extractIssueKey, toErrorMessage, type ProductContextLike } from './ui/utils';

const invoke = makeInvoke<ResolverDefs>();

const IssuePanelApp = () => {
  const productContext = useProductContext();
  const issueKey = extractIssueKey(productContext as unknown as ProductContextLike | undefined);
  const siteUrl = (productContext as unknown as ProductContextLike | undefined)?.siteUrl;

  const [data, setData] = useState<PanelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'seed' | 'audit' | 'approve' | 'refresh' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<PanelActionNotice | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const refresh = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (!issueKey) {
        setLoading(false);
        return;
      }
      if (mode === 'initial') {
        setLoading(true);
      }
      try {
        const result = await invoke('getIssuePanelData', { issueKey, siteUrl });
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
    [issueKey, siteUrl],
  );

  useEffect(() => {
    setData(null);
    setConfirming(false);
    setLocalNotice(null);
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
      if (issueKey) {
        const refreshed = await invoke('getIssuePanelData', { issueKey, siteUrl });
        setData({ ...refreshed, lastAction: notice });
        setError(null);
      } else {
        setLocalNotice(notice);
      }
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

  const handleAudit = async () => {
    if (!issueKey || busy) {
      return;
    }
    setBusy('audit');
    setLocalNotice(null);
    setConfirming(false);
    try {
      const result = await invoke('runComplianceAudit', { issueKey, siteUrl });
      setData(result);
      setError(null);
    } catch (auditError) {
      setLocalNotice({
        type: 'audit',
        message: `Rovo compliance audit failed: ${toErrorMessage(auditError)}`,
        severity: 'error',
      });
    } finally {
      setBusy(null);
    }
  };

  const runApproval = async (confirmed: boolean) => {
    if (!issueKey || busy) {
      return;
    }
    setBusy('approve');
    setLocalNotice(null);
    try {
      const result = await invoke('approveAndLogReversal', { issueKey, siteUrl, confirmed });
      setData(result);
      setError(null);
      setConfirming(false);
    } catch (approvalError) {
      setLocalNotice({
        type: 'approve',
        message: `Approval failed: ${toErrorMessage(approvalError)}`,
        severity: 'error',
      });
    } finally {
      setBusy(null);
    }
  };

  const handleApproveClick = () => {
    if (!data?.assessment || busy || data.alreadyApproved || data.assessment.decision === 'BLOCKED') {
      return;
    }
    if (data.assessment.decision === 'COMPLIANCE_REVIEW_REQUIRED') {
      setConfirming(true);
      return;
    }
    void runApproval(false);
  };

  const handleOpenRovo = async () => {
    try {
      const enabled = await rovo.isEnabled();
      if (!enabled) {
        setLocalNotice({
          type: 'refresh',
          message:
            'Rovo is not enabled on this site. Ask an organisation admin to activate Rovo, then open the Rovo chat panel and select "MoMo Compliance Triage Officer".',
          severity: 'warning',
        });
        return;
      }
      await rovo.open({
        type: 'forge',
        agentName: AGENT_NAME,
        agentKey: AGENT_KEY,
        prompt: `Audit Jira issue ${issueKey || 'in the current context'} and tell me if we can reverse it. Call verify-momo-transaction and audit-compliance-policy first, and cite the exact Confluence policy clauses before recommending any reversal.`,
      });
    } catch (rovoError) {
      setLocalNotice({
        type: 'refresh',
        message: `Rovo chat could not be opened from this panel (${toErrorMessage(rovoError)}). Open Rovo chat and select "${AGENT_NAME}" instead.`,
        severity: 'info',
      });
    }
  };

  if (!productContext) {
    return (
      <Box xcss={uiStyles.root}>
        <LoadingView message="Loading MoMoOps Guardian context..." />
      </Box>
    );
  }

  if (!issueKey) {
    return (
      <Box xcss={uiStyles.root}>
        <SectionMessage appearance="error" title="Jira issue context unavailable">
          <Text>
            MoMoOps Guardian could not determine the current issue key. Refresh the issue and reopen the panel.
          </Text>
        </SectionMessage>
      </Box>
    );
  }

  const notice = localNotice ?? data?.lastAction ?? null;
  const assessment = data?.assessment;
  const dispute = data?.dispute;
  const transaction = data?.transaction;
  const corridor = data?.corridor;
  const linked = Boolean(data?.linked && assessment && dispute && transaction && corridor);

  const approveLabel = data?.alreadyApproved
    ? 'Reversal Already Logged'
    : assessment?.decision === 'BLOCKED'
      ? 'Blocked — Cannot Reverse'
      : busy === 'approve'
        ? 'Logging reconciliation record...'
        : assessment?.decision === 'COMPLIANCE_REVIEW_REQUIRED'
          ? assessment.recommendedAction === 'TREASURY_TOPUP'
            ? 'Review & Sign Off Top-Up'
            : 'Review & Sign Off Reversal'
          : 'Approve & Log Reversal to Confluence';

  const actionHelp = data?.alreadyApproved
    ? 'This dispute already has a recorded approval. A second approval is rejected to prevent a double payout.'
    : assessment?.decision === 'READY_TO_REVERSE'
      ? 'Automated reversal is permitted under SOP-4.1. Approving appends one hash-chained audit row to Confluence and posts an internal note on this ticket.'
      : assessment?.decision === 'COMPLIANCE_REVIEW_REQUIRED'
        ? 'A named human Compliance Officer or Treasury approver must sign off. The Rovo Agent can audit and escalate but cannot self-approve amber disputes.'
        : 'SOP-5.1 blocks reversal of a settled or duplicate transaction. No approval action is available; escalate to AML Compliance.';

  return (
    <Box xcss={uiStyles.root}>
      <Stack space="space.200">
        <Inline spread="space-between" alignBlock="center" alignInline="start" space="space.100" shouldWrap>
          <Stack space="space.025">
            <Heading size="medium">MoMoOps Guardian</Heading>
            <Text size="small" color="color.text.subtle">
              Dispute, Liquidity &amp; Compliance Command Center · {issueKey}
            </Text>
          </Stack>
          <Inline space="space.100" shouldWrap>
            <Button appearance="subtle" isDisabled={busy !== null} onClick={handleOpenRovo}>
              Open Rovo Agent
            </Button>
            <Button appearance="subtle" isDisabled={busy !== null} onClick={handleRefresh}>
              {busy === 'refresh' ? 'Refreshing...' : 'Refresh'}
            </Button>
          </Inline>
        </Inline>

        {notice ? <NoticeMessage notice={notice} /> : null}

        {error ? (
          <SectionMessage appearance="error" title="MoMoOps could not load this panel">
            <Text>{error}</Text>
          </SectionMessage>
        ) : null}

        {loading && !data ? <LoadingView message="Loading transaction telemetry and Teamwork Graph context..." /> : null}

        {!loading && data && !linked ? (
          <Stack space="space.200">
            <SectionCard title="Dispute linkage">
              <Stack space="space.150">
                <Text>{data.message}</Text>
                {!data.seeded ? (
                  <Text size="small" color="color.text.subtle">
                    The one-click seeder creates the Confluence "East Africa Mobile Money Reversal &amp; AML SOP 2026"
                    page, the reconciliation audit log, and three JSM dispute tickets: a UGX telco timeout, a KES KYC
                    Tier-1 hold, and a TZS super-agent float delay.
                  </Text>
                ) : (
                  <Text size="small" color="color.text.subtle">
                    Open one of the seeded demo tickets below to see transaction telemetry, Teamwork Graph context and
                    one-click compliance actions. To test duplicate-payout detection, create a ticket whose summary
                    mentions MOMO-UGX-2B8E19.
                  </Text>
                )}
                <Inline space="space.100" shouldWrap>
                  <Button appearance="primary" isDisabled={busy !== null} onClick={handleSeed}>
                    {busy === 'seed' ? 'Seeding live FinTech data...' : 'Seed Live FinTech Demo Data'}
                  </Button>
                  <Button appearance="subtle" isDisabled={busy !== null} onClick={handleOpenRovo}>
                    Open Rovo Agent
                  </Button>
                </Inline>
              </Stack>
            </SectionCard>

            {data.seededTickets.length > 0 ? (
              <SeedTicketsList
                tickets={data.seededTickets}
                policyPageUrl={data.policyPageUrl}
                auditLogPageUrl={data.auditLogPageUrl}
              />
            ) : null}
          </Stack>
        ) : null}

        {linked && data && assessment && dispute && transaction && corridor ? (
          <Stack space="space.200">
            <ConfidenceBanner
              assessment={assessment}
              policyPageUrl={data.policyPageUrl}
              approvalRecord={data.approvalRecord}
              alreadyApproved={data.alreadyApproved}
              confirming={confirming}
              busy={busy !== null}
              onConfirm={() => void runApproval(true)}
              onCancel={() => setConfirming(false)}
            />

            <TelemetryCard dispute={dispute} transaction={transaction} corridor={corridor} nowMs={nowMs} />

            <ComplianceChecksCard assessment={assessment} policyPageUrl={data.policyPageUrl} />

            <SectionCard title="Actions">
              <Stack space="space.100">
                <Inline space="space.100" shouldWrap>
                  <Button appearance="primary" isDisabled={busy !== null} onClick={handleAudit}>
                    {busy === 'audit' ? 'Running Rovo audit...' : 'Run Rovo Compliance Audit'}
                  </Button>
                  <Button
                    appearance={assessment.decision === 'COMPLIANCE_REVIEW_REQUIRED' ? 'warning' : 'primary'}
                    isDisabled={busy !== null || data.alreadyApproved || assessment.decision === 'BLOCKED'}
                    onClick={handleApproveClick}
                  >
                    {approveLabel}
                  </Button>
                  <Button appearance="subtle" isDisabled={busy !== null} onClick={handleSeed}>
                    {busy === 'seed' ? 'Seeding demo data...' : 'Seed Demo Data'}
                  </Button>
                  <Button appearance="subtle" isDisabled={busy !== null} onClick={handleOpenRovo}>
                    Open Rovo Agent
                  </Button>
                </Inline>
                <Text size="small" color="color.text.subtle">
                  {actionHelp}
                </Text>
              </Stack>
            </SectionCard>

            {data.graph ? <GraphContextCard graph={data.graph} /> : null}

            <AuditTrailCard records={data.auditTrail} auditLogPageUrl={data.auditLogPageUrl} />

            <CommonFooterLinks policyPageUrl={data.policyPageUrl} auditLogPageUrl={data.auditLogPageUrl} />
          </Stack>
        ) : null}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <IssuePanelApp />
  </React.StrictMode>,
);
