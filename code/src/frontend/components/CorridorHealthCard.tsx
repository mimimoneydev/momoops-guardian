import React from 'react';
import {
  Box,
  Heading,
  Inline,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Stack,
  Text,
} from '@forge/react';
import type { CorridorHealthView } from '../../shared/types';
import { uiStyles } from '../ui/styles';
import { formatMoney } from '../ui/utils';

export const CorridorHealthCard = ({ corridor }: { corridor: CorridorHealthView }) => {
  const shortfall = Math.max(0, corridor.minAgentFloat - corridor.floatBalance);
  const appearance =
    corridor.health === 'HEALTHY' ? 'success' : corridor.health === 'WATCH' ? 'warning' : 'danger';
  const progressAppearance = corridor.health === 'HEALTHY' ? 'success' : 'default';
  return (
    <Box xcss={uiStyles.corridorCard}>
      <Stack space="space.100">
        <Inline spread="space-between" alignBlock="center" space="space.100">
          <Heading size="xsmall">
            {corridor.code} · {corridor.country}
          </Heading>
          <Lozenge appearance={appearance}>{corridor.health}</Lozenge>
        </Inline>
        <Text size="small" color="color.text.subtle">
          {corridor.providers.join(' · ')}
        </Text>
        <Stack space="space.025">
          <Text weight="medium">Float balance {formatMoney(corridor.floatBalance, corridor.code)}</Text>
          <Text size="small" color="color.text.subtle">
            Minimum {formatMoney(corridor.minAgentFloat, corridor.code)} · Target{' '}
            {formatMoney(corridor.targetAgentFloat, corridor.code)} · Coverage {corridor.coveragePct}% of minimum
          </Text>
        </Stack>
        <ProgressBar
          value={Math.min(1, Math.max(0, corridor.coveragePct / 100))}
          appearance={progressAppearance}
          ariaLabel={`${corridor.code} float coverage ${corridor.coveragePct}% of minimum`}
        />
        <Text size="small">{corridor.healthReason}</Text>
        <Text size="small" color="color.text.subtle">
          Open disputes: {corridor.openDisputes} · Open exposure: {formatMoney(corridor.exposure, corridor.code)} ·
          Auto-reversal limit: {formatMoney(corridor.autoReversalLimit, corridor.code)} · Tier-1 daily limit:{' '}
          {formatMoney(corridor.tier1DailyLimit, corridor.code)}
        </Text>
        {corridor.health !== 'HEALTHY' ? (
          <SectionMessage
            appearance={corridor.health === 'CRITICAL' ? 'error' : 'warning'}
            title={corridor.health === 'CRITICAL' ? 'Treasury float top-up required' : 'Float watch'}
          >
            <Text size="small">
              Shortfall {formatMoney(shortfall, corridor.code)} against the minimum float. SOP-4.3 requires a named human
              Treasury approver to authorize a super-agent top-up before pending settlements are released.
            </Text>
          </SectionMessage>
        ) : null}
      </Stack>
    </Box>
  );
};
