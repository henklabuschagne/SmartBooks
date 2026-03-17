import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { ReportData } from '../../types/finance.types';

export async function generateReport(type: string): Promise<ApiResult<ReportData>> {
  return mockApiCall(() => appStore.generateReport(type));
}
