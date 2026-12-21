import React from 'react';
import { Inline, Link, Lozenge, Stack, Text } from '@forge/react';
import type { ComplianceAssessment } from '../../shared/types';
import { SectionCard } from './Common';

export const ComplianceChecksCard = ({
  assessment,
  policyPageUrl,
}: {
  assessment: ComplianceAssessment;
  policyPageUrl?: string;
}) => {
  const pendingAppearance = assessment.confidence === 'RED' ? 'danger' : 'warning';
  return (
    <SectionCard
      title="Rovo policy checks"
      tag={
        <Text size="small" color="color.text.subtle">
          {assessment.citations[0]?.policyTitle ?? 'Confluence SOP'} · v{assessment.citations[0]?.policyVersion ?? ''}
        </Text>
      }
    >
      <Stack space="space.100">
        {assessment.checks.map((check) => (
          <Inline key={check.id} space="space.100" alignBlock="start">
            <Lozenge appearance={check.passed ? 'success' : pendingAppearance}>
              {check.passed ? 'PASS' : 'ACTION'}
            </Lozenge>
            <Text>
              <Text as="span" weight="medium">
                {check.label}:
              </Text>{' '}
              {check.detail}{' '}
              <Text as="span" color="color.text.subtle">
                ({check.clause})
              </Text>
            </Text>
          </Inline>
        ))}
      </Stack>

      <Stack space="space.075">
        <Text weight="medium">Policy citations</Text>
        {assessment.citations.map((citation) => (
          <Stack key={citation.clause} space="space.025">
            <Text>
              <Text as="span" weight="bold">
                {citation.clause} — {citation.title}.
              </Text>{' '}
              {citation.summary}
            </Text>
            {policyPageUrl ? (
              <Text size="small">
                <Link href={policyPageUrl} openNewTab>
                  Open {citation.policyTitle} v{citation.policyVersion} in Confluence
                </Link>
              </Text>
            ) : null}
          </Stack>
        ))}
      </Stack>
    </SectionCard>
  );
};
