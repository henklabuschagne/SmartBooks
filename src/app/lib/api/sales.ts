import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { Quote, SalesOrder } from '../../types/finance.types';

export async function getQuotes(entityId: string): Promise<ApiResult<Quote[]>> {
  return mockApiCall(() => appStore.quotes.filter(q => q.entityId === entityId));
}
export async function createQuote(data: Omit<Quote, 'id'>): Promise<ApiResult<Quote>> {
  return mockApiCall(() => appStore.createQuote(data));
}
export async function updateQuote(id: string, data: Partial<Quote>): Promise<ApiResult<Quote>> {
  return mockApiCall(() => { const r = appStore.updateQuote(id, data); if (!r) throw new Error('Not found'); return r; });
}
export async function deleteQuote(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { if (!appStore.deleteQuote(id)) throw new Error('Not found'); return true; });
}
export async function convertQuoteToOrder(quoteId: string): Promise<ApiResult<SalesOrder>> {
  return mockApiCall(() => { const r = appStore.convertQuoteToOrder(quoteId); if (!r) throw new Error('Not found'); return r; });
}

export async function getSalesOrders(entityId: string): Promise<ApiResult<SalesOrder[]>> {
  return mockApiCall(() => appStore.salesOrders.filter(so => so.entityId === entityId));
}
export async function createSalesOrder(data: Omit<SalesOrder, 'id'>): Promise<ApiResult<SalesOrder>> {
  return mockApiCall(() => appStore.createSalesOrder(data));
}
export async function updateSalesOrder(id: string, data: Partial<SalesOrder>): Promise<ApiResult<SalesOrder>> {
  return mockApiCall(() => { const r = appStore.updateSalesOrder(id, data); if (!r) throw new Error('Not found'); return r; });
}
export async function convertOrderToInvoice(orderId: string): Promise<ApiResult<import('../../types/finance.types').Invoice>> {
  return mockApiCall(() => { const r = appStore.convertOrderToInvoice(orderId); if (!r) throw new Error('Not found'); return r; });
}
