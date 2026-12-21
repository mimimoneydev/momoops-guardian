import React from 'react';
import { DynamicTable, Link, Lozenge, Stack, Text } from '@forge/react';
import type { AuditRecord } from '../../shared/types';
import { actionLabel, decisionShortLabel, formatDateTime, formatMoney, shortHash } from '../ui/utils';

const head = {
  cells: [
    { key: 'seq', content: 'Seq', isSortable: true },
    { key: 'time', content: 'Time (UTC)', isSortable: true },
    { key: 'dispute', content: 'Dispute', isSortable: true },
    { key: 'corridor', content: 'Corridor / amount', isSortable: true },
    { key: 'decision', content: 'Decision / action', isSortable: true },
    { key: 'policy', content: 'Policy clauses', isSortable: false },
    { key: 'actor', content: 'Actor', isSortable: true },
    { key: 'hash', content: 'Record hash', isSortable: false },
    { key: 'sync', content: 'Confluence / Jira sync', isSortable: false },
  ],
};

function actionAppearance(action: AuditRecord['action']): 'success' | 'warning' | 'danger' | 'information' | 'discovery' {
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

export const AuditLogsTable = ({ logs }: { logs: AuditRecord[] }) => {
  const rows = logs.map((record) => ({
    key: record.id,
    cells: [
      { key: `${record.id}-seq`, content: `#${record.sequence}` },
      { key: `${record.id}-time`, content: <Text size="small">{formatDateTime(record.createdAt)}</Text> },
      {
        key: `${record.id}-dispute`,
        content: (
          <Stack space="space.025">
            <Text weight="medium">{record.issueKey}</Text>
            <Text size="small" color="color.text.subtle">
              {record.transactionId}
            </Text>
          </Stack>
        ),
      },
      {
        key: `${record.id}-corridor`,
        content: `${record.corridor} · ${formatMoney(record.amount, record.currency)}`,
      },
      {
        key: `${record.id}-decision`,
        content: (
            <Stack space="space.050">
              <Lozenge appearance={actionAppearance(record.action)}>{actionLabel(record.action)}</Lozenge>
              <Text size="small" color="color.text.subtle">
                {decisionShortLabel(record.decision)}
              </Text>
            </Stack>
        ),
      },
      {
        key: `${record.id}-policy`,
        content: <Text size="small">{record.policyClauses.join(', ')}</Text>,
      },
      {
        key: `${record.id}-actor`,
        content: (
          <Stack space="space.025">
            <Text size="small">{record.actorName}</Text>
            <Text size="small" color="color.text.subtle">
              {record.actorRole}
            </Text>
          </Stack>
        ),
      },
      {
        key: `${record.id}-hash`,
        content: <Text size="small">{shortHash(record.recordHash)}</Text>,
      },
      {
        key: `${record.id}-sync`,
        content: (
          <Stack space="space.025">
            <Text size="small">Confluence row: {record.confluenceRowAppended ? 'appended' : 'not synced'}</Text>
            <Text size="small">Jira note: {record.jiraCommentPosted ? 'posted' : 'not posted'}</Text>
            {record.confluencePageUrl ? (
              <Text size="small">
                <Link href={record.confluencePageUrl} openNewTab>
                  Open audit page
                </Link>
              </Text>
            ) : null}
          </Stack>
        ),
      },
    ],
  }));

  return (
    <DynamicTable
      label="Immutable reconciliation audit logs"
      head={head}
      rows={rows}
      rowsPerPage={5}
      isFixedSize={false}
      emptyView={
        <Text>
          No reconciliation records yet. Run the Rovo compliance audit or approve a dispute from the JSM issue panel.
        </Text>
      }
    />
  );
};
