import React from 'react';
import { Inline, Link, Lozenge, Stack, Text } from '@forge/react';
import type { AuditAction, AuditRecord } from '../../shared/types';
import { SectionCard } from './Common';
import { actionLabel, decisionShortLabel, formatDateTime, shortHash } from '../ui/utils';

function actionAppearance(action: AuditAction): 'success' | 'warning' | 'danger' | 'information' | 'discovery' {
  switch (action) {
    case 'REVERSAL_APPROVED':
      return 'success';
    case 'ESCALATED':
      return 'warning';
    case 'REVERSAL_REJECTED':
    case 'BLOCKED_ATTEMPT':
      return 'danger';
    case 'ROVO_AUDIT':
      return 'information';
    default:
      return 'discovery';
  }
}

export const AuditTrailCard = ({
  records,
  auditLogPageUrl,
  limit = 6,
}: {
  records: AuditRecord[];
  auditLogPageUrl?: string;
  limit?: number;
}) => {
  const visible = records.slice(0, limit);
  return (
    <SectionCard
      title="Reconciliation audit trail"
      tag={
        <Text size="small" color="color.text.subtle">
          {records.length} record{records.length === 1 ? '' : 's'} · newest first
        </Text>
      }
    >
      <Stack space="space.100">
        <Text size="small" color="color.text.subtle">
          Append-only and hash-chained in Forge storage; each record also appends a row to the Confluence reconciliation log
          and posts an internal note on the JSM ticket when those services are reachable.
        </Text>
        {auditLogPageUrl ? (
          <Text size="small">
            <Link href={auditLogPageUrl} openNewTab>
              Open the Confluence reconciliation audit log
            </Link>
          </Text>
        ) : (
          <Text size="small" color="color.text.subtle">
            Confluence audit log page is not available; records remain hash-chained in Forge storage.
          </Text>
        )}
        {visible.length === 0 ? (
          <Text size="small" color="color.text.subtle">
            No audit records yet. Run the Rovo compliance audit or log an approval to create the first record.
          </Text>
        ) : (
          visible.map((record) => (
            <Stack key={record.id} space="space.050">
              <Inline space="space.075" alignBlock="center" shouldWrap>
                <Lozenge appearance={actionAppearance(record.action)}>{actionLabel(record.action)}</Lozenge>
                <Text weight="medium">
                  #{record.sequence} · {decisionShortLabel(record.decision)}
                </Text>
                <Text size="small" color="color.text.subtle">
                  {formatDateTime(record.createdAt)}
                </Text>
              </Inline>
              <Text size="small">{record.resolutionSummary}</Text>
              <Text size="small" color="color.text.subtle">
                Actor: {record.actorName} ({record.actorRole}) · hash {shortHash(record.recordHash)} · Confluence row{' '}
                {record.confluenceRowAppended ? 'appended' : 'not synced'} · Jira note{' '}
                {record.jiraCommentPosted ? 'posted' : 'not posted'}
              </Text>
            </Stack>
          ))
        )}
        {records.length > limit ? (
          <Text size="small" color="color.text.subtle">
            Showing the latest {limit} of {records.length} records. Open the Command Center for the full audit log.
          </Text>
        ) : null}
      </Stack>
    </SectionCard>
  );
};
