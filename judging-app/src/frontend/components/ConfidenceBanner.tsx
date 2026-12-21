import React from 'react';
import {
  Box,
  Button,
  Heading,
  Inline,
  Link,
  Lozenge,
  SectionMessage,
  Stack,
  Text,
} from '@forge/react';
import type { AuditRecord, ComplianceAssessment } from '../../shared/types';
import { uiStyles } from '../ui/styles';
import { confidenceWord, lozengeAppearance, shortHash } from '../ui/utils';

export const ConfidenceBanner = ({
  assessment,
  policyPageUrl,
  approvalRecord,
  alreadyApproved,
  confirming,
  busy,
  onConfirm,
  onCancel,
}: {
  assessment: ComplianceAssessment;
  policyPageUrl?: string;
  approvalRecord?: AuditRecord;
  alreadyApproved: boolean;
  confirming: boolean;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  const bannerStyle =
    assessment.confidence === 'GREEN'
      ? uiStyles.bannerGreen
      : assessment.confidence === 'AMBER'
        ? uiStyles.bannerAmber
        : uiStyles.bannerRed;
  const isTreasury = assessment.recommendedAction === 'TREASURY_TOPUP';

  return (
    <Box xcss={bannerStyle}>
      <Stack space="space.150">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Lozenge appearance={lozengeAppearance(assessment.confidence)}>{assessment.badgeLabel}</Lozenge>
          <Text size="small" weight="medium">
            Settlement confidence · {confidenceWord(assessment.confidence)}
          </Text>
          {policyPageUrl ? (
            <Text size="small">
              <Link href={policyPageUrl} openNewTab>
                Governing Confluence SOP v{assessment.citations[0]?.policyVersion ?? ''}
              </Link>
            </Text>
          ) : (
            <Text size="small">Governing SOP v{assessment.citations[0]?.policyVersion ?? ''} (cached snapshot)</Text>
          )}
        </Inline>

        <Heading size="small">{assessment.headline}</Heading>
        <Text>{assessment.rationale}</Text>

        {alreadyApproved && approvalRecord ? (
          <SectionMessage appearance="success" title="Reversal approved and logged">
            <Text>
              Audit record #{approvalRecord.sequence} was written by {approvalRecord.actorName} ({approvalRecord.actorRole}) at{' '}
              {approvalRecord.createdAt}. Hash {shortHash(approvalRecord.recordHash, 20)}. Confluence row:{' '}
              {approvalRecord.confluenceRowAppended ? 'appended' : 'not synced'}; Jira internal note:{' '}
              {approvalRecord.jiraCommentPosted ? 'posted' : 'not posted'}. Further approvals are blocked to prevent a double
              payout.
            </Text>
          </SectionMessage>
        ) : null}

        {assessment.decision === 'BLOCKED' && !alreadyApproved ? (
          <SectionMessage appearance="error" title="Reversal blocked under SOP-5.1">
            <Text>
              This transaction is already settled or linked to a settled duplicate. Do not re-credit the customer. Escalate
              to Financial Crime Investigations as a potential double-payout fraud case.
            </Text>
          </SectionMessage>
        ) : null}

        {confirming && !alreadyApproved && assessment.decision === 'COMPLIANCE_REVIEW_REQUIRED' ? (
          <Box xcss={uiStyles.noticeCard}>
            <Stack space="space.100">
              <Heading size="xsmall">
                {isTreasury ? 'Confirm human Treasury authorization' : 'Confirm human Compliance Officer sign-off'}
              </Heading>
              <Text>
                {isTreasury
                  ? 'By confirming, you record a named human authorization to top up the corridor super-agent float and release this settlement under SOP-4.3. No customer re-credit is created by this action.'
                  : 'By confirming, you record a named human Compliance Officer sign-off for this KYC Tier-1 hold under SOP-4.2 and authorize the manual reversal. The Rovo Agent cannot perform this step.'}
              </Text>
              <Text size="small" color="color.text.subtle">
                Your Atlassian account will be stored as the approver in the hash-chained audit record and the Jira internal
                note.
              </Text>
              <Inline space="space.100">
                <Button appearance="warning" isDisabled={busy} onClick={onConfirm}>
                  {busy ? 'Logging sign-off...' : isTreasury ? 'Confirm Treasury Sign-Off' : 'Confirm Compliance Sign-Off'}
                </Button>
                <Button appearance="subtle" isDisabled={busy} onClick={onCancel}>
                  Cancel
                </Button>
              </Inline>
            </Stack>
          </Box>
        ) : null}
      </Stack>
    </Box>
  );
};
