import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { BankAccount, BankTransaction, ReconciliationRule, BankTransfer } from '../../types/finance.types';

export async function getBankAccounts(entityId: string): Promise<ApiResult<BankAccount[]>> {
  return mockApiCall(() => appStore.bankAccounts.filter(ba => ba.entityId === entityId));
}
export async function getBankTransactions(bankAccountId: string): Promise<ApiResult<BankTransaction[]>> {
  return mockApiCall(() => appStore.bankTransactions.filter(bt => bt.bankAccountId === bankAccountId));
}
export async function reconcileTransaction(id: string): Promise<ApiResult<BankTransaction>> {
  return mockApiCall(() => { const r = appStore.reconcileTransaction(id); if (!r) throw new Error('Not found'); return r; });
}
export async function excludeTransaction(id: string): Promise<ApiResult<BankTransaction>> {
  return mockApiCall(() => { const r = appStore.excludeTransaction(id); if (!r) throw new Error('Not found'); return r; });
}
export async function getReconciliationRules(entityId: string): Promise<ApiResult<ReconciliationRule[]>> {
  return mockApiCall(() => appStore.reconciliationRules.filter(r => r.entityId === entityId));
}
export async function createReconciliationRule(data: Omit<ReconciliationRule, 'id'>): Promise<ApiResult<ReconciliationRule>> {
  return mockApiCall(() => appStore.createReconciliationRule(data));
}
export async function toggleReconciliationRule(id: string): Promise<ApiResult<ReconciliationRule>> {
  return mockApiCall(() => { const r = appStore.toggleReconciliationRule(id); if (!r) throw new Error('Not found'); return r; });
}
export async function createTransfer(data: Omit<BankTransfer, 'id'>): Promise<ApiResult<BankTransfer>> {
  return mockApiCall(() => appStore.createTransfer(data));
}
export async function matchTransaction(bankTxnId: string, matchedTxnId: string): Promise<ApiResult<BankTransaction>> {
  return mockApiCall(() => { const r = appStore.matchBankTransaction(bankTxnId, matchedTxnId); if (!r) throw new Error('Not found'); return r; });
}