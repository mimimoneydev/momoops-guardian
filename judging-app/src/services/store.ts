import { kvs } from '@forge/kvs';
import type {
  AuditRecord,
  CorridorConfig,
  CurrencyCode,
  DisputeRecord,
  PolicyDocument,
  SeedState,
  TransactionRecord,
} from '../shared/types';

export const STORE_KEYS = {
  seed: 'momo:seed:v1',
  policy: 'momo:policy:v1',
  corridors: 'momo:corridors:v1',
  auditIndex: 'momo:audit:index:v1',
  auditRecordPrefix: 'momo:audit:rec:v1:',
  disputePrefix: 'momo:dispute:v1:',
  transactionPrefix: 'momo:tx:v1:',
  settledRegistry: 'momo:settled-registry:v1',
} as const;

export function auditRecordKey(id: string): string {
  return `${STORE_KEYS.auditRecordPrefix}${id}`;
}

export function disputeKey(issueKey: string): string {
  return `${STORE_KEYS.disputePrefix}${issueKey.toUpperCase()}`;
}

export function transactionKey(transactionId: string): string {
  return `${STORE_KEYS.transactionPrefix}${transactionId.toUpperCase()}`;
}

async function getValue<T>(key: string): Promise<T | undefined> {
  const value = await kvs.get(key);
  return value as T | undefined;
}

async function setValue<T extends object>(key: string, value: T): Promise<void> {
  await kvs.set(key, value);
}

export async function getSeedState(): Promise<SeedState | undefined> {
  return getValue<SeedState>(STORE_KEYS.seed);
}

export async function saveSeedState(state: SeedState): Promise<void> {
  await setValue(STORE_KEYS.seed, state);
}

export async function getPolicy(): Promise<PolicyDocument | undefined> {
  return getValue<PolicyDocument>(STORE_KEYS.policy);
}

export async function savePolicy(policy: PolicyDocument): Promise<void> {
  await setValue(STORE_KEYS.policy, policy);
}

export async function getCorridors(): Promise<Record<CurrencyCode, CorridorConfig> | undefined> {
  return getValue<Record<CurrencyCode, CorridorConfig>>(STORE_KEYS.corridors);
}

export async function saveCorridors(corridors: Record<CurrencyCode, CorridorConfig>): Promise<void> {
  await setValue(STORE_KEYS.corridors, corridors);
}

export async function getAuditIndex(): Promise<string[]> {
  const index = await getValue<string[]>(STORE_KEYS.auditIndex);
  return Array.isArray(index) ? index : [];
}

export async function saveAuditIndex(index: string[]): Promise<void> {
  await setValue(STORE_KEYS.auditIndex, index);
}

export async function getAuditRecord(id: string): Promise<AuditRecord | undefined> {
  return getValue<AuditRecord>(auditRecordKey(id));
}

export async function saveAuditRecord(record: AuditRecord): Promise<void> {
  await setValue(auditRecordKey(record.id), record);
}

export async function getAllAuditRecords(): Promise<AuditRecord[]> {
  const index = await getAuditIndex();
  if (index.length === 0) {
    return [];
  }
  const records = await Promise.all(index.map((id) => getAuditRecord(id)));
  return records
    .filter((record): record is AuditRecord => Boolean(record))
    .sort((a, b) => a.sequence - b.sequence);
}

export async function getDispute(issueKey: string): Promise<DisputeRecord | undefined> {
  return getValue<DisputeRecord>(disputeKey(issueKey));
}

export async function saveDispute(dispute: DisputeRecord): Promise<void> {
  await setValue(disputeKey(dispute.issueKey), dispute);
}

export async function getTransaction(transactionId: string): Promise<TransactionRecord | undefined> {
  return getValue<TransactionRecord>(transactionKey(transactionId));
}

export async function saveTransaction(transaction: TransactionRecord): Promise<void> {
  await setValue(transactionKey(transaction.transactionId), transaction);
}

export async function getSettledRegistry(): Promise<string[]> {
  const registry = await getValue<string[]>(STORE_KEYS.settledRegistry);
  return Array.isArray(registry) ? registry : [];
}

export async function saveSettledRegistry(registry: string[]): Promise<void> {
  await setValue(STORE_KEYS.settledRegistry, registry);
}
