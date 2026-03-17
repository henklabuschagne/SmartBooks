import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { ApprovalRequest, ApprovalRule } from '../../types/finance.types';

export async function getApprovals(entityId: string): Promise<ApiResult<ApprovalRequest[]>> {
  return mockApiCall(() => appStore.approvals.filter(a => a.entityId === entityId));
}
export async function approveRequest(id: string, approverId: string, comments?: string): Promise<ApiResult<ApprovalRequest>> {
  return mockApiCall(() => { const r = appStore.approveRequest(id, approverId, comments); if (!r) throw new Error('Not found'); return r; });
}
export async function rejectRequest(id: string, approverId: string, comments?: string): Promise<ApiResult<ApprovalRequest>> {
  return mockApiCall(() => { const r = appStore.rejectRequest(id, approverId, comments); if (!r) throw new Error('Not found'); return r; });
}
export async function getApprovalRules(entityId: string): Promise<ApiResult<ApprovalRule[]>> {
  return mockApiCall(() => appStore.approvalRules.filter(r => r.entityId === entityId));
}
export async function createApprovalRule(data: Omit<ApprovalRule, 'id'>): Promise<ApiResult<ApprovalRule>> {
  return mockApiCall(() => appStore.createApprovalRule(data));
}
export async function toggleApprovalRule(id: string): Promise<ApiResult<ApprovalRule>> {
  return mockApiCall(() => { const r = appStore.toggleApprovalRule(id); if (!r) throw new Error('Not found'); return r; });
}
