import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { Customer, Invoice, CreditNote } from '../../types/finance.types';

export async function getCustomers(entityId: string): Promise<ApiResult<Customer[]>> {
  return mockApiCall(() => appStore.customers.filter(c => c.entityId === entityId));
}
export async function createCustomer(data: Omit<Customer, 'id'>): Promise<ApiResult<Customer>> {
  return mockApiCall(() => appStore.createCustomer(data));
}
export async function updateCustomer(id: string, data: Partial<Customer>): Promise<ApiResult<Customer>> {
  return mockApiCall(() => { const r = appStore.updateCustomer(id, data); if (!r) throw new Error('Not found'); return r; });
}
export async function getInvoices(entityId: string): Promise<ApiResult<Invoice[]>> {
  return mockApiCall(() => appStore.invoices.filter(i => i.entityId === entityId));
}
export async function createInvoice(data: Omit<Invoice, 'id'>): Promise<ApiResult<Invoice>> {
  return mockApiCall(() => appStore.createInvoice(data));
}
export async function updateInvoiceStatus(id: string, status: Invoice['status']): Promise<ApiResult<Invoice>> {
  return mockApiCall(() => { const r = appStore.updateInvoiceStatus(id, status); if (!r) throw new Error('Not found'); return r; });
}
export async function getCreditNotes(entityId: string): Promise<ApiResult<CreditNote[]>> {
  return mockApiCall(() => appStore.creditNotes.filter(cn => cn.entityId === entityId));
}
export async function createCreditNote(data: Omit<CreditNote, 'id'>): Promise<ApiResult<CreditNote>> {
  return mockApiCall(() => appStore.createCreditNote(data));
}
export async function deleteCustomer(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { if (!appStore.deleteCustomer(id)) throw new Error('Not found'); return true; });
}
export async function updateInvoice(id: string, data: Partial<Invoice>): Promise<ApiResult<Invoice>> {
  return mockApiCall(() => { const r = appStore.updateInvoice(id, data); if (!r) throw new Error('Not found'); return r; });
}
export async function deleteInvoice(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { if (!appStore.deleteInvoice(id)) throw new Error('Not found'); return true; });
}