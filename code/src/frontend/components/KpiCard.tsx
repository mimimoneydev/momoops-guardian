import React from 'react';
import { Box, Heading, Stack, Text } from '@forge/react';
import { uiStyles } from '../ui/styles';

export const KpiCard = ({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) => (
  <Box xcss={uiStyles.kpiCard}>
    <Stack space="space.050">
      <Text size="small" color="color.text.subtle" weight="medium">
        {label}
      </Text>
      <Heading size="large">{value}</Heading>
      <Text size="small" color="color.text.subtle">
        {hint}
      </Text>
    </Stack>
  </Box>
);
