import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { Supplier, Bill, PurchaseOrder } from '../../types/finance.types';

export async function getSuppliers(entityId: string): Promise<ApiResult<Supplier[]>> {
  return mockApiCall(() => appStore.suppliers.filter(s => s.entityId === entityId));
}
export async function createSupplier(data: Omit<Supplier, 'id'>): Promise<ApiResult<Supplier>> {
  return mockApiCall(() => appStore.createSupplier(data));
}
export async function updateSupplier(id: string, data: Partial<Supplier>): Promise<ApiResult<Supplier>> {
  return mockApiCall(() => { const r = appStore.updateSupplier(id, data); if (!r) throw new Error('Not found'); return r; });
}
export async function getBills(entityId: string): Promise<ApiResult<Bill[]>> {
  return mockApiCall(() => appStore.bills.filter(b => b.entityId === entityId));
}
export async function createBill(data: Omit<Bill, 'id'>): Promise<ApiResult<Bill>> {
  return mockApiCall(() => appStore.createBill(data));
}
export async function updateBillStatus(id: string, status: Bill['status']): Promise<ApiResult<Bill>> {
  return mockApiCall(() => { const r = appStore.updateBillStatus(id, status); if (!r) throw new Error('Not found'); return r; });
}
export async function getPurchaseOrders(entityId: string): Promise<ApiResult<PurchaseOrder[]>> {
  return mockApiCall(() => appStore.purchaseOrders.filter(po => po.entityId === entityId));
}
export async function createPurchaseOrder(data: Omit<PurchaseOrder, 'id'>): Promise<ApiResult<PurchaseOrder>> {
  return mockApiCall(() => appStore.createPurchaseOrder(data));
}
export async function updatePurchaseOrderStatus(id: string, status: PurchaseOrder['status']): Promise<ApiResult<PurchaseOrder>> {
  return mockApiCall(() => { const r = appStore.updatePurchaseOrderStatus(id, status); if (!r) throw new Error('Not found'); return r; });
}
export async function deleteSupplier(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { if (!appStore.deleteSupplier(id)) throw new Error('Not found'); return true; });
}
export async function updateBill(id: string, data: Partial<Bill>): Promise<ApiResult<Bill>> {
  return mockApiCall(() => { const r = appStore.updateBill(id, data); if (!r) throw new Error('Not found'); return r; });
}
export async function deleteBill(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { if (!appStore.deleteBill(id)) throw new Error('Not found'); return true; });
}
export async function deletePurchaseOrder(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { if (!appStore.deletePurchaseOrder(id)) throw new Error('Not found'); return true; });
}