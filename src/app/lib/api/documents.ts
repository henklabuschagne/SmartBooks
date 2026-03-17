import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { Document } from '../../types/finance.types';

export async function getDocuments(entityId: string): Promise<ApiResult<Document[]>> {
  return mockApiCall(() => appStore.documents.filter(d => d.entityId === entityId));
}
export async function createDocument(data: Omit<Document, 'id'>): Promise<ApiResult<Document>> {
  return mockApiCall(() => appStore.createDocument(data));
}
export async function deleteDocument(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { const r = appStore.deleteDocument(id); if (!r) throw new Error('Not found'); return r; });
}
