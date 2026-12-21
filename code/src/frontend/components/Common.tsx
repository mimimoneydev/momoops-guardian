import React, { type ReactNode } from 'react';
import {
  Box,
  Heading,
  Inline,
  SectionMessage,
  Spinner,
  Stack,
  Text,
} from '@forge/react';
import type { PanelActionNotice } from '../../shared/types';
import { uiStyles } from '../ui/styles';
import { noticeAppearance } from '../ui/utils';

export const SectionCard = ({
  title,
  tag,
  children,
}: {
  title: string;
  tag?: ReactNode;
  children: ReactNode;
}) => (
  <Box xcss={uiStyles.card}>
    <Stack space="space.150">
      <Inline spread="space-between" alignBlock="center" space="space.100">
        <Heading size="small">{title}</Heading>
        {tag ?? null}
      </Inline>
      {children}
    </Stack>
  </Box>
);

export const KeyValue = ({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) => (
  <Box xcss={uiStyles.metricBox}>
    <Stack space="space.050">
      <Text size="small" color="color.text.subtle" weight="medium">
        {label}
      </Text>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text weight="medium">{value}</Text>
      ) : (
        value
      )}
    </Stack>
  </Box>
);

export const LoadingView = ({ message }: { message: string }) => (
  <Box xcss={uiStyles.card}>
    <Stack space="space.100" alignInline="center">
      <Spinner />
      <Text color="color.text.subtle">{message}</Text>
    </Stack>
  </Box>
);

export const NoticeMessage = ({ notice }: { notice: PanelActionNotice }) => (
  <SectionMessage appearance={noticeAppearance(notice.severity)} title="MoMoOps update">
    <Text>{notice.message}</Text>
  </SectionMessage>
);
