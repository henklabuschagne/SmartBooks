import * as gl from './gl';
import * as ar from './ar';
import * as ap from './ap';
import * as banking from './banking';
import * as approvals from './approvals';
import * as notifications from './notifications';
import * as assets from './assets';
import * as inventory from './inventory';
import * as projects from './projects';
import * as documents from './documents';
import * as groupFinance from './groupFinance';
import * as reports from './reports';
import * as sales from './sales';
import * as recurring from './recurring';
import * as collaboration from './collaboration';

export const api = {
  gl, ar, ap, banking, approvals, notifications,
  assets, inventory, projects, documents, groupFinance, reports,
  sales, recurring, collaboration,
};

export type { ApiResult, ApiError, PaginatedResult } from './types';