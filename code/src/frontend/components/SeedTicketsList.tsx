import React from 'react';
import { Inline, Link, Stack, Tag, Text } from '@forge/react';
import type { SeededTicketRef } from '../../shared/types';
import { SectionCard } from './Common';

export const SeedTicketsList = ({
  tickets,
  policyPageUrl,
  auditLogPageUrl,
}: {
  tickets: SeededTicketRef[];
  policyPageUrl?: string;
  auditLogPageUrl?: string;
}) => (
  <SectionCard
    title="Seeded demo disputes"
    tag={
      <Text size="small" color="color.text.subtle">
        {tickets.length} linked ticket{tickets.length === 1 ? '' : 's'}
      </Text>
    }
  >
    <Stack space="space.150">
      {tickets.length === 0 ? (
        <Text size="small" color="color.text.subtle">
          No demo tickets have been created yet.
        </Text>
      ) : (
        tickets.map((ticket) => (
          <Stack key={ticket.issueKey} space="space.025">
            <Inline space="space.075" alignBlock="center" shouldWrap>
              <Text weight="bold">{ticket.issueKey}</Text>
              <Tag text={ticket.corridor} color="blue" />
              <Text size="small" color="color.text.subtle">
                {ticket.priority} · {ticket.errorCode} · {ticket.source === 'jsm' ? 'JSM request' : 'Jira issue'}
              </Text>
              {ticket.url ? (
                <Text size="small">
                  <Link href={ticket.url} openNewTab>
                    Open {ticket.issueKey}
                  </Link>
                </Text>
              ) : null}
            </Inline>
            <Text size="small">{ticket.summary}</Text>
          </Stack>
        ))
      )}
      {policyPageUrl || auditLogPageUrl ? (
        <Inline space="space.150" shouldWrap>
          {policyPageUrl ? (
            <Text size="small">
              <Link href={policyPageUrl} openNewTab>
                Open Confluence SOP
              </Link>
            </Text>
          ) : null}
          {auditLogPageUrl ? (
            <Text size="small">
              <Link href={auditLogPageUrl} openNewTab>
                Open reconciliation audit log
              </Link>
            </Text>
          ) : null}
        </Inline>
      ) : null}
    </Stack>
  </SectionCard>
);
