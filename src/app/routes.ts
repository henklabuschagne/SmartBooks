import { createBrowserRouter } from 'react-router';
import { AppShell } from './components/layout/AppShell';
import { Dashboard } from './components/pages/Dashboard';
import { SalesPage } from './components/pages/SalesPage';
import { PurchasesPage } from './components/pages/PurchasesPage';
import { BankingPage } from './components/pages/BankingPage';
import { GeneralLedgerPage } from './components/pages/GeneralLedgerPage';
import { InventoryPage } from './components/pages/InventoryPage';
import { FixedAssetsPage } from './components/pages/FixedAssetsPage';
import { ProjectsPage } from './components/pages/ProjectsPage';
import { GroupFinancePage } from './components/pages/GroupFinancePage';
import { ReportsPage } from './components/pages/ReportsPage';
import { ApprovalsPage } from './components/pages/ApprovalsPage';
import { DocumentsPage } from './components/pages/DocumentsPage';
import { IntegrationsPage } from './components/pages/IntegrationsPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { CollaborationPage } from './components/pages/CollaborationPage';
import { ClientsPage } from './components/pages/ClientsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: AppShell,
    children: [
      { index: true, Component: Dashboard },
      { path: 'sales', Component: SalesPage },
      { path: 'purchases', Component: PurchasesPage },
      { path: 'banking', Component: BankingPage },
      { path: 'general-ledger', Component: GeneralLedgerPage },
      { path: 'inventory', Component: InventoryPage },
      { path: 'fixed-assets', Component: FixedAssetsPage },
      { path: 'projects', Component: ProjectsPage },
      { path: 'group-finance', Component: GroupFinancePage },
      { path: 'reports', Component: ReportsPage },
      { path: 'approvals', Component: ApprovalsPage },
      { path: 'documents', Component: DocumentsPage },
      { path: 'integrations', Component: IntegrationsPage },
      { path: 'settings', Component: SettingsPage },
      { path: 'collaboration', Component: CollaborationPage },
      { path: 'clients', Component: ClientsPage },
    ],
  },
]);