import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { RecurringSchedule } from '../../types/finance.types';

export async function getSchedules(entityId: string): Promise<ApiResult<RecurringSchedule[]>> {
  return mockApiCall(() => appStore.recurringSchedules.filter(r => r.entityId === entityId));
}
export async function createSchedule(data: Omit<RecurringSchedule, 'id'>): Promise<ApiResult<RecurringSchedule>> {
  return mockApiCall(() => appStore.createRecurringSchedule(data));
}
export async function updateSchedule(id: string, data: Partial<RecurringSchedule>): Promise<ApiResult<RecurringSchedule>> {
  return mockApiCall(() => { const r = appStore.updateRecurringSchedule(id, data); if (!r) throw new Error('Not found'); return r; });
}
export async function deleteSchedule(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { if (!appStore.deleteRecurringSchedule(id)) throw new Error('Not found'); return true; });
}
export async function toggleSchedule(id: string): Promise<ApiResult<RecurringSchedule>> {
  return mockApiCall(() => { const r = appStore.toggleRecurringSchedule(id); if (!r) throw new Error('Not found'); return r; });
}
