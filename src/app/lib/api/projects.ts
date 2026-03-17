import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { Project, TimeEntry } from '../../types/finance.types';

export async function getProjects(entityId: string): Promise<ApiResult<Project[]>> {
  return mockApiCall(() => appStore.projects.filter(p => p.entityId === entityId));
}
export async function createProject(data: Omit<Project, 'id'>): Promise<ApiResult<Project>> {
  return mockApiCall(() => appStore.createProject(data));
}
export async function updateProject(id: string, data: Partial<Project>): Promise<ApiResult<Project>> {
  return mockApiCall(() => { const r = appStore.updateProject(id, data); if (!r) throw new Error('Not found'); return r; });
}
export async function createTimeEntry(data: Omit<TimeEntry, 'id'>): Promise<ApiResult<TimeEntry>> {
  return mockApiCall(() => appStore.createTimeEntry(data));
}
export async function updateTimeEntryStatus(id: string, status: TimeEntry['status']): Promise<ApiResult<TimeEntry>> {
  return mockApiCall(() => { const r = appStore.updateTimeEntryStatus(id, status); if (!r) throw new Error('Not found'); return r; });
}
export async function deleteProject(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { if (!appStore.deleteProject(id)) throw new Error('Not found'); return true; });
}