import { makeResolver } from '@forge/resolver';
import type { ResolverDefs } from '../shared/types';
import * as engine from '../services/momoEngine';
import * as panel from '../services/panelService';

export const handler = makeResolver<ResolverDefs>({
  async getIssuePanelData(request) {
    return panel.getPanelData(request.payload.issueKey, request.context.accountId, request.payload.siteUrl);
  },

  async runComplianceAudit(request) {
    return panel.runAuditAndGetPanelData(request.payload.issueKey, request.context.accountId, request.payload.siteUrl);
  },

  async approveAndLogReversal(request) {
    return panel.approveAndGetPanelData(
      request.payload.issueKey,
      request.payload.confirmed,
      request.payload.note,
      request.context.accountId,
      request.payload.siteUrl,
    );
  },

  async seedDemoData(request) {
    return engine.seedDemoEnvironment({
      accountId: request.context.accountId,
      siteUrl: request.payload.siteUrl,
    });
  },

  async getCommandCenterData(request) {
    return panel.getCommandCenter(request.context.accountId);
  },
});
