import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';

export async function markNotificationRead(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => {
    const result = appStore.markNotificationRead(id);
    if (!result) throw new Error(`Notification ${id} not found`);
    return result;
  });
}

export async function markAllRead(): Promise<ApiResult<boolean>> {
  return mockApiCall(() => {
    appStore.markAllNotificationsRead();
    return true;
  });
}
