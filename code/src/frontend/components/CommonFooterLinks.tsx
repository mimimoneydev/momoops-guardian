import React from 'react';
import { Inline, Link, Text } from '@forge/react';

export const CommonFooterLinks = ({
  policyPageUrl,
  auditLogPageUrl,
}: {
  policyPageUrl?: string;
  auditLogPageUrl?: string;
}) => (
  <Inline space="space.150" shouldWrap>
    {policyPageUrl ? (
      <Text size="small">
        <Link href={policyPageUrl} openNewTab>
          East Africa Mobile Money Reversal &amp; AML SOP 2026
        </Link>
      </Text>
    ) : null}
    {auditLogPageUrl ? (
      <Text size="small">
        <Link href={auditLogPageUrl} openNewTab>
          MoMoOps Reconciliation Audit Log 2026
        </Link>
      </Text>
    ) : null}
  </Inline>
);
