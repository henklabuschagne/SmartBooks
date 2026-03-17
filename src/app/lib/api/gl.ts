import { appStore } from '../appStore';
import { mockApiCall, errorResponse } from './config';
import type { ApiResult } from './types';
import type { Account, JournalEntry, FiscalPeriod } from '../../types/finance.types';

export async function getAccounts(entityId: string): Promise<ApiResult<Account[]>> {
  return mockApiCall(() => appStore.getAccountsByEntity(entityId));
}

export async function createAccount(data: Omit<Account, 'id'>): Promise<ApiResult<Account>> {
  if (!data.name.trim()) return errorResponse('VALIDATION_ERROR', 'Account name is required');
  if (!data.code.trim()) return errorResponse('VALIDATION_ERROR', 'Account code is required');
  return mockApiCall(() => appStore.createAccount(data));
}

export async function updateAccount(id: string, data: Partial<Account>): Promise<ApiResult<Account>> {
  return mockApiCall(() => {
    const result = appStore.updateAccount(id, data);
    if (!result) throw new Error(`Account ${id} not found`);
    return result;
  });
}

export async function getJournals(entityId: string): Promise<ApiResult<JournalEntry[]>> {
  return mockApiCall(() => appStore.journals.filter(j => j.entityId === entityId));
}

export async function createJournal(data: Omit<JournalEntry, 'id'>): Promise<ApiResult<JournalEntry>> {
  if (!data.description.trim()) return errorResponse('VALIDATION_ERROR', 'Description is required');
  const totalDebit = data.lines.reduce((s, l) => s + l.debit, 0);
  const totalCredit = data.lines.reduce((s, l) => s + l.credit, 0);
  if (Math.abs(totalDebit - totalCredit) > 0.01) return errorResponse('VALIDATION_ERROR', 'Journal must balance');
  return mockApiCall(() => appStore.createJournal(data));
}

export async function postJournal(id: string): Promise<ApiResult<JournalEntry>> {
  return mockApiCall(() => {
    const result = appStore.postJournal(id);
    if (!result) throw new Error(`Journal ${id} not found`);
    return result;
  });
}

export async function getPeriods(entityId: string): Promise<ApiResult<FiscalPeriod[]>> {
  return mockApiCall(() => appStore.periods.filter(p => p.entityId === entityId));
}

export async function reverseJournal(id: string): Promise<ApiResult<JournalEntry>> {
  return mockApiCall(() => {
    const result = appStore.reverseJournal(id);
    if (!result) throw new Error(`Journal ${id} not found`);
    return result;
  });
}

export async function updatePeriodStatus(id: string, status: FiscalPeriod['status']): Promise<ApiResult<FiscalPeriod>> {
  return mockApiCall(() => {
    const result = appStore.updatePeriodStatus(id, status);
    if (!result) throw new Error(`Period ${id} not found`);
    return result;
  });
}

export async function deleteAccount(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { if (!appStore.deleteAccount(id)) throw new Error('Not found'); return true; });
}