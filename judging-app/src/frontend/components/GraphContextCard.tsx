import React from 'react';
import { Inline, Link, Lozenge, Stack, Tag, Text } from '@forge/react';
import type { TeamworkGraphContext } from '../../shared/types';
import { SectionCard } from './Common';
import { formatDateTime } from '../ui/utils';

export const GraphContextCard = ({
  graph,
  title = 'Teamwork Graph context',
}: {
  graph: TeamworkGraphContext;
  title?: string;
}) => {
  const isGraph = graph.source === 'teamwork-graph';
  return (
    <SectionCard
      title={title}
      tag={
        <Lozenge appearance={isGraph ? 'success' : 'information'}>
          {isGraph ? 'Teamwork Graph API' : 'Jira + Confluence fallback'}
        </Lozenge>
      }
    >
      <Stack space="space.150">
        {graph.notes.map((note, index) => (
          <Text key={`note-${index}`} size="small" color="color.text.subtle">
            {note}
          </Text>
        ))}

        <Stack space="space.075">
          <Text weight="medium">Related active corridor incidents</Text>
          {graph.relatedIncidents.length === 0 ? (
            <Text size="small" color="color.text.subtle">
              No other active mobile money incidents were linked for this corridor or error code.
            </Text>
          ) : (
            graph.relatedIncidents.map((incident) => (
              <Stack key={`${incident.source}-${incident.issueKey}`} space="space.025">
                <Inline space="space.075" alignBlock="center" shouldWrap>
                  <Text weight="bold">{incident.issueKey}</Text>
                  {incident.corridor ? <Tag text={incident.corridor} color="blue" /> : null}
                  <Lozenge appearance="information">{incident.status}</Lozenge>
                  {incident.errorCode ? (
                    <Text size="small" color="color.text.subtle">
                      {incident.errorCode}
                    </Text>
                  ) : null}
                  <Text size="small" color="color.text.subtle">
                    via {incident.source}
                  </Text>
                </Inline>
                <Text size="small">
                  {incident.url ? (
                    <Link href={incident.url} openNewTab>
                      {incident.title}
                    </Link>
                  ) : (
                    incident.title
                  )}
                </Text>
              </Stack>
            ))
          )}
        </Stack>

        <Stack space="space.075">
          <Text weight="medium">Governing Confluence policy pages</Text>
          {graph.policyPages.length === 0 ? (
            <Text size="small" color="color.text.subtle">
              No policy page is indexed yet. The cached SOP snapshot in Forge storage remains authoritative for this audit.
            </Text>
          ) : (
            graph.policyPages.map((page) => (
              <Text key={`${page.source}-${page.pageId ?? page.title}`} size="small">
                {page.url ? (
                  <Link href={page.url} openNewTab>
                    {page.title}
                  </Link>
                ) : (
                  page.title
                )}{' '}
                <Text as="span" color="color.text.subtle">
                  ({page.source})
                </Text>
              </Text>
            ))
          )}
        </Stack>

        <Stack space="space.075">
          <Text weight="medium">Recommended escalation owners</Text>
          {graph.escalationOwners.map((owner) => (
            <Stack key={`${owner.kind}-${owner.name}`} space="space.025">
              <Inline space="space.075" alignBlock="center" shouldWrap>
                <Text weight="medium">{owner.name}</Text>
                <Tag text={owner.kind === 'user' ? 'Named owner' : 'On-call role'} color={owner.kind === 'user' ? 'green' : 'purple'} />
                <Text size="small" color="color.text.subtle">
                  {owner.role}
                </Text>
              </Inline>
              <Text size="small">{owner.reason}</Text>
            </Stack>
          ))}
        </Stack>

        <Text size="small" color="color.text.subtle">
          Resolved {formatDateTime(graph.resolvedAt)} in {graph.latencyMs} ms · {graph.relatedIncidents.length} linked incident(s) ·{' '}
          {graph.policyPages.length} policy page(s)
        </Text>
      </Stack>
    </SectionCard>
  );
};
