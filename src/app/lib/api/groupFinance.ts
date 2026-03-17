import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { IntercompanyTransaction, GroupCloseTask, Entity } from '../../types/finance.types';

export async function getEntities(): Promise<ApiResult<Entity[]>> {
  return mockApiCall(() => appStore.entities);
}
export async function createEntity(data: Omit<Entity, 'id'>): Promise<ApiResult<Entity>> {
  return mockApiCall(() => appStore.createEntity(data));
}
export async function updateEntity(id: string, data: Partial<Entity>): Promise<ApiResult<Entity>> {
  return mockApiCall(() => { const r = appStore.updateEntity(id, data); if (!r) throw new Error('Not found'); return r; });
}
export async function deleteEntity(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { const r = appStore.deleteEntity(id); if (!r) throw new Error('Not found'); return r; });
}

export async function getIntercompanyTxns(): Promise<ApiResult<IntercompanyTransaction[]>> {
  return mockApiCall(() => appStore.intercompanyTxns);
}
export async function createIntercompanyTxn(data: Omit<IntercompanyTransaction, 'id'>): Promise<ApiResult<IntercompanyTransaction>> {
  return mockApiCall(() => appStore.createIntercompanyTxn(data));
}
export async function confirmIntercompanyTxn(id: string): Promise<ApiResult<IntercompanyTransaction>> {
  return mockApiCall(() => { const r = appStore.confirmIntercompanyTxn(id); if (!r) throw new Error('Not found'); return r; });
}
export async function eliminateIntercompanyTxn(id: string): Promise<ApiResult<IntercompanyTransaction>> {
  return mockApiCall(() => { const r = appStore.eliminateIntercompanyTxn(id); if (!r) throw new Error('Not found'); return r; });
}
export async function getCloseTasks(): Promise<ApiResult<GroupCloseTask[]>> {
  return mockApiCall(() => appStore.closeTasks);
}
export async function updateCloseTaskStatus(id: string, status: GroupCloseTask['status']): Promise<ApiResult<GroupCloseTask>> {
  return mockApiCall(() => { const r = appStore.updateCloseTaskStatus(id, status); if (!r) throw new Error('Not found'); return r; });
}