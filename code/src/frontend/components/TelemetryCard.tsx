import React from 'react';
import { Inline, Lozenge, Stack, Tag, Text } from '@forge/react';
import type {
  CorridorConfig,
  DisputeRecord,
  TransactionRecord,
  TransactionStatus,
} from '../../shared/types';
import { KeyValue, SectionCard } from './Common';
import { errorCodeTone, formatMoney, formatSla } from '../ui/utils';

const STATUS_LABELS: Record<TransactionStatus, string> = {
  TELCO_SETTLEMENT_PENDING: 'Telco settlement pending',
  KYC_HOLD: 'KYC compliance hold',
  AGENT_FLOAT_PENDING: 'Super-agent float pending',
  SETTLEMENT_RELEASE_QUEUED: 'Settlement release queued',
  SETTLED: 'Settled',
  REVERSED: 'Reversed / re-credited',
};

export const TelemetryCard = ({
  dispute,
  transaction,
  corridor,
  nowMs,
}: {
  dispute: DisputeRecord;
  transaction: TransactionRecord;
  corridor: CorridorConfig;
  nowMs: number;
}) => {
  const sla = formatSla(dispute.slaDueAt, nowMs);
  const slaBreached = sla.startsWith('Breached');
  return (
    <SectionCard title="Transaction telemetry" tag={<Tag text={`${corridor.code} · ${corridor.country}`} color="blue" />}>
      <Inline space="space.100" shouldWrap>
        <KeyValue label="Transaction ID" value={transaction.transactionId} />
        <KeyValue label="Telco reference" value={transaction.telcoReference} />
        <KeyValue label="Corridor" value={`${corridor.code} · ${corridor.providers.join(' / ')}`} />
        <KeyValue
          label="Amount"
          value={
            <Stack space="space.025">
              <Text weight="bold">{formatMoney(transaction.amount, transaction.corridor)}</Text>
              <Text size="small" color="color.text.subtle">
                Fee {formatMoney(transaction.fee, transaction.corridor)}
              </Text>
            </Stack>
          }
        />
        <KeyValue
          label="Wallet debit vs merchant settlement"
          value={
            <Inline space="space.050" shouldWrap>
              <Lozenge appearance={transaction.walletDebited ? 'success' : 'neutral'}>
                {transaction.walletDebited ? 'Wallet debited' : 'Not debited'}
              </Lozenge>
              <Lozenge appearance={transaction.settled ? 'danger' : 'success'}>
                {transaction.settled ? 'Settled' : 'Unsettled'}
              </Lozenge>
            </Inline>
          }
        />
        <KeyValue label="Ledger state" value={STATUS_LABELS[transaction.status]} />
        <KeyValue
          label="SLA countdown"
          value={
            <Text weight="medium" color={slaBreached ? 'color.text.danger' : 'color.text'}>
              {sla}
            </Text>
          }
        />
        <KeyValue label="Priority" value={`${dispute.priority} · due ${dispute.slaDueAt.slice(11, 16)} UTC`} />
        <KeyValue label="Error code" value={`${errorCodeTone(dispute.errorCode)} (${dispute.errorCode})`} />
        <KeyValue label="Customer" value={transaction.customerName} />
        <KeyValue label="Merchant" value={transaction.merchantName} />
        {transaction.agentName ? <KeyValue label="Super-agent" value={transaction.agentName} /> : null}
        {transaction.duplicateOf ? <KeyValue label="Duplicate of" value={transaction.duplicateOf} /> : null}
      </Inline>
    </SectionCard>
  );
};
