import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { CollaborationInvite } from '../../types/finance.types';

export async function getInvites(entityId: string): Promise<ApiResult<CollaborationInvite[]>> {
  return mockApiCall(() => appStore.collaborationInvites.filter(c => c.entityId === entityId));
}
export async function createInvite(data: Omit<CollaborationInvite, 'id'>): Promise<ApiResult<CollaborationInvite>> {
  return mockApiCall(() => appStore.createCollaborationInvite(data));
}
export async function revokeInvite(id: string): Promise<ApiResult<CollaborationInvite>> {
  return mockApiCall(() => { const r = appStore.revokeCollaborationInvite(id); if (!r) throw new Error('Not found'); return r; });
}
export async function updateInvite(id: string, data: Partial<CollaborationInvite>): Promise<ApiResult<CollaborationInvite>> {
  return mockApiCall(() => { const r = appStore.updateCollaborationInvite(id, data); if (!r) throw new Error('Not found'); return r; });
}
