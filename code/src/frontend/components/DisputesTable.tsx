import React from 'react';
import { DynamicTable, Link, Lozenge, Stack, Text } from '@forge/react';
import type { DisputeRow } from '../../shared/types';
import { formatMoney, formatSla, lozengeAppearance } from '../ui/utils';

const head = {
  cells: [
    { key: 'issue', content: 'Dispute', isSortable: true },
    { key: 'corridor', content: 'Corridor / amount', isSortable: true },
    { key: 'error', content: 'Error code', isSortable: true },
    { key: 'priority', content: 'Priority', isSortable: true },
    { key: 'confidence', content: 'Settlement confidence', isSortable: true },
    { key: 'sla', content: 'SLA', isSortable: true },
    { key: 'status', content: 'Status', isSortable: true },
    { key: 'ticket', content: 'Ticket', isSortable: false },
  ],
};

export const DisputesTable = ({ disputes, nowMs }: { disputes: DisputeRow[]; nowMs: number }) => {
  const rows = disputes.map((dispute) => {
    const sla = formatSla(dispute.slaDueAt, nowMs);
    const breached = sla.startsWith('Breached');
    return {
      key: dispute.issueKey,
      cells: [
        {
          key: `${dispute.issueKey}-issue`,
          content: (
            <Stack space="space.025">
              <Text weight="medium">{dispute.issueKey}</Text>
              <Text size="small" color="color.text.subtle">
                {dispute.transactionId}
              </Text>
            </Stack>
          ),
        },
        {
          key: `${dispute.issueKey}-corridor`,
          content: (
            <Stack space="space.025">
              <Text>{dispute.corridor}</Text>
              <Text size="small" color="color.text.subtle">
                {formatMoney(dispute.amount, dispute.corridor)}
              </Text>
            </Stack>
          ),
        },
        {
          key: `${dispute.issueKey}-error`,
          content: (
            <Text size="small">{dispute.errorCode}</Text>
          ),
        },
        {
          key: `${dispute.issueKey}-priority`,
          content: dispute.priority,
        },
        {
          key: `${dispute.issueKey}-confidence`,
          content: <Lozenge appearance={lozengeAppearance(dispute.confidence)}>{dispute.badgeLabel}</Lozenge>,
        },
        {
          key: `${dispute.issueKey}-sla`,
          content: (
            <Text size="small" weight={breached ? 'bold' : 'regular'}>
              {sla}
            </Text>
          ),
        },
        {
          key: `${dispute.issueKey}-status`,
          content: dispute.status,
        },
        {
          key: `${dispute.issueKey}-ticket`,
          content: dispute.url ? (
            <Text size="small">
              <Link href={dispute.url} openNewTab>
                Open {dispute.issueKey}
              </Link>
            </Text>
          ) : (
            <Text size="small" color="color.text.subtle">
              No link
            </Text>
          ),
        },
      ],
    };
  });

  return (
    <DynamicTable
      label="Active mobile money disputes"
      head={head}
      rows={rows}
      rowsPerPage={5}
      isFixedSize={false}
      emptyView={<Text>No mobile money disputes have been seeded yet.</Text>}
    />
  );
};
