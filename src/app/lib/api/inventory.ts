import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { InventoryItem, InventoryMovement } from '../../types/finance.types';

export async function getItems(entityId: string): Promise<ApiResult<InventoryItem[]>> {
  return mockApiCall(() => appStore.inventory.filter(i => i.entityId === entityId));
}
export async function createItem(data: Omit<InventoryItem, 'id'>): Promise<ApiResult<InventoryItem>> {
  return mockApiCall(() => appStore.createInventoryItem(data));
}
export async function updateItem(id: string, data: Partial<InventoryItem>): Promise<ApiResult<InventoryItem>> {
  return mockApiCall(() => { const r = appStore.updateInventoryItem(id, data); if (!r) throw new Error('Not found'); return r; });
}
export async function getMovements(): Promise<ApiResult<InventoryMovement[]>> {
  return mockApiCall(() => appStore.movements);
}
export async function createMovement(data: Omit<InventoryMovement, 'id'>): Promise<ApiResult<InventoryMovement>> {
  return mockApiCall(() => appStore.createMovement(data));
}
export async function deleteItem(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { if (!appStore.deleteInventoryItem(id)) throw new Error('Not found'); return true; });
}