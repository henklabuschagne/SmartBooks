import type {
  Account, Invoice, Bill, JournalEntry, Customer, Supplier,
  PurchaseOrder, Asset, InventoryItem, InventoryMovement, Project,
  TimeEntry, IntercompanyTransaction, GroupCloseTask, ApprovalRule,
  ReconciliationRule, BankTransfer, CreditNote, ReportData, FiscalPeriod,
  Quote, SalesOrder, RecurringSchedule, CollaborationInvite, Entity,
} from '../types/finance.types';
import { useState, useEffect, useMemo } from 'react';
import { appStore, type Slice } from '../lib/appStore';
import { api } from '../lib/api';

export function useAppStore(...subscribeTo: Slice[]) {
  const [, bump] = useState(0);

  useEffect(() => {
    const unsubscribes = subscribeTo.map(slice =>
      appStore.subscribe(slice, () => bump(v => v + 1))
    );
    return () => unsubscribes.forEach(unsub => unsub());
  }, []);

  const reads = useMemo(() => ({
    getAccountsByEntity: (entityId: string) => appStore.getAccountsByEntity(entityId),
    getDashboardMetrics: () => appStore.getDashboardMetrics(),
    getCashFlowData: () => appStore.getCashFlowData(),
    getRevenueByEntity: () => appStore.getRevenueByEntity(),
    getCashForecasts: (entityId: string) => appStore.getCashForecasts(entityId),
  }), []);

  const actions = useMemo(() => ({
    // Auth
    setSelectedEntity: (entityId: string) => { appStore.setSelectedEntity(entityId); return Promise.resolve({ success: true as const, data: true }); },

    // Entities (Clients)
    createEntity: (data: Omit<Entity, 'id'>) => api.groupFinance.createEntity(data),
    updateEntity: (id: string, data: Partial<Entity>) => api.groupFinance.updateEntity(id, data),
    deleteEntity: (id: string) => api.groupFinance.deleteEntity(id),

    // GL
    createAccount: (data: Omit<Account, 'id'>) => api.gl.createAccount(data),
    updateAccount: (id: string, data: Partial<Account>) => api.gl.updateAccount(id, data),
    deleteAccount: (id: string) => api.gl.deleteAccount(id),
    createJournal: (data: Omit<JournalEntry, 'id'>) => api.gl.createJournal(data),
    postJournal: (id: string) => api.gl.postJournal(id),
    reverseJournal: (id: string) => api.gl.reverseJournal(id),
    updatePeriodStatus: (id: string, status: FiscalPeriod['status']) => api.gl.updatePeriodStatus(id, status),

    // AR
    createInvoice: (data: Omit<Invoice, 'id'>) => api.ar.createInvoice(data),
    updateInvoice: (id: string, data: Partial<Invoice>) => api.ar.updateInvoice(id, data),
    updateInvoiceStatus: (id: string, status: Invoice['status']) => api.ar.updateInvoiceStatus(id, status),
    deleteInvoice: (id: string) => api.ar.deleteInvoice(id),
    createCustomer: (data: Omit<Customer, 'id'>) => api.ar.createCustomer(data),
    updateCustomer: (id: string, data: Partial<Customer>) => api.ar.updateCustomer(id, data),
    deleteCustomer: (id: string) => api.ar.deleteCustomer(id),
    createCreditNote: (data: Omit<CreditNote, 'id'>) => api.ar.createCreditNote(data),

    // AP
    createBill: (data: Omit<Bill, 'id'>) => api.ap.createBill(data),
    updateBill: (id: string, data: Partial<Bill>) => api.ap.updateBill(id, data),
    updateBillStatus: (id: string, status: Bill['status']) => api.ap.updateBillStatus(id, status),
    deleteBill: (id: string) => api.ap.deleteBill(id),
    createSupplier: (data: Omit<Supplier, 'id'>) => api.ap.createSupplier(data),
    updateSupplier: (id: string, data: Partial<Supplier>) => api.ap.updateSupplier(id, data),
    deleteSupplier: (id: string) => api.ap.deleteSupplier(id),
    createPurchaseOrder: (data: Omit<PurchaseOrder, 'id'>) => api.ap.createPurchaseOrder(data),
    updatePurchaseOrderStatus: (id: string, status: PurchaseOrder['status']) => api.ap.updatePurchaseOrderStatus(id, status),
    deletePurchaseOrder: (id: string) => api.ap.deletePurchaseOrder(id),

    // Banking
    reconcileTransaction: (id: string) => api.banking.reconcileTransaction(id),
    excludeTransaction: (id: string) => api.banking.excludeTransaction(id),
    matchTransaction: (bankTxnId: string, matchedTxnId: string) => api.banking.matchTransaction(bankTxnId, matchedTxnId),
    createReconciliationRule: (data: Omit<ReconciliationRule, 'id'>) => api.banking.createReconciliationRule(data),
    toggleReconciliationRule: (id: string) => api.banking.toggleReconciliationRule(id),
    createTransfer: (data: Omit<BankTransfer, 'id'>) => api.banking.createTransfer(data),

    // Assets
    createAsset: (data: Omit<Asset, 'id'>) => api.assets.createAsset(data),
    updateAsset: (id: string, data: Partial<Asset>) => api.assets.updateAsset(id, data),
    deleteAsset: (id: string) => api.assets.deleteAsset(id),
    runDepreciation: (period: string) => api.assets.runDepreciation(period),
    verifyAsset: (id: string, verifiedBy: string) => api.assets.verifyAsset(id, verifiedBy),

    // Inventory
    createInventoryItem: (data: Omit<InventoryItem, 'id'>) => api.inventory.createItem(data),
    updateInventoryItem: (id: string, data: Partial<InventoryItem>) => api.inventory.updateItem(id, data),
    deleteInventoryItem: (id: string) => api.inventory.deleteItem(id),
    createMovement: (data: Omit<InventoryMovement, 'id'>) => api.inventory.createMovement(data),

    // Projects
    createProject: (data: Omit<Project, 'id'>) => api.projects.createProject(data),
    updateProject: (id: string, data: Partial<Project>) => api.projects.updateProject(id, data),
    deleteProject: (id: string) => api.projects.deleteProject(id),
    createTimeEntry: (data: Omit<TimeEntry, 'id'>) => api.projects.createTimeEntry(data),
    updateTimeEntryStatus: (id: string, status: TimeEntry['status']) => api.projects.updateTimeEntryStatus(id, status),

    // Approvals
    approveRequest: (id: string, approverId: string, comments?: string) => api.approvals.approveRequest(id, approverId, comments),
    rejectRequest: (id: string, approverId: string, comments?: string) => api.approvals.rejectRequest(id, approverId, comments),
    createApprovalRule: (data: Omit<ApprovalRule, 'id'>) => api.approvals.createApprovalRule(data),
    toggleApprovalRule: (id: string) => api.approvals.toggleApprovalRule(id),

    // Group Finance
    createIntercompanyTxn: (data: Omit<IntercompanyTransaction, 'id'>) => api.groupFinance.createIntercompanyTxn(data),
    confirmIntercompanyTxn: (id: string) => api.groupFinance.confirmIntercompanyTxn(id),
    eliminateIntercompanyTxn: (id: string) => api.groupFinance.eliminateIntercompanyTxn(id),
    updateCloseTaskStatus: (id: string, status: GroupCloseTask['status']) => api.groupFinance.updateCloseTaskStatus(id, status),

    // Documents
    createDocument: (data: Omit<Document, 'id'>) => api.documents.createDocument(data as any),
    deleteDocument: (id: string) => api.documents.deleteDocument(id),

    // Reports
    generateReport: (type: string) => api.reports.generateReport(type),

    // Notifications
    markNotificationRead: (id: string) => api.notifications.markNotificationRead(id),
    markAllNotificationsRead: () => api.notifications.markAllRead(),

    // Quotes
    createQuote: (data: Omit<Quote, 'id'>) => api.sales.createQuote(data),
    updateQuote: (id: string, data: Partial<Quote>) => api.sales.updateQuote(id, data),
    deleteQuote: (id: string) => api.sales.deleteQuote(id),
    convertQuoteToOrder: (quoteId: string) => api.sales.convertQuoteToOrder(quoteId),

    // Sales Orders
    createSalesOrder: (data: Omit<SalesOrder, 'id'>) => api.sales.createSalesOrder(data),
    updateSalesOrder: (id: string, data: Partial<SalesOrder>) => api.sales.updateSalesOrder(id, data),
    convertOrderToInvoice: (orderId: string) => api.sales.convertOrderToInvoice(orderId),

    // Recurring Schedules
    createRecurringSchedule: (data: Omit<RecurringSchedule, 'id'>) => api.recurring.createSchedule(data),
    updateRecurringSchedule: (id: string, data: Partial<RecurringSchedule>) => api.recurring.updateSchedule(id, data),
    deleteRecurringSchedule: (id: string) => api.recurring.deleteSchedule(id),
    toggleRecurringSchedule: (id: string) => api.recurring.toggleSchedule(id),

    // Collaboration
    createCollaborationInvite: (data: Omit<CollaborationInvite, 'id'>) => api.collaboration.createInvite(data),
    revokeCollaborationInvite: (id: string) => api.collaboration.revokeInvite(id),
    updateCollaborationInvite: (id: string, data: Partial<CollaborationInvite>) => api.collaboration.updateInvite(id, data),
  }), []);

  return {
    currentUser: appStore.currentUser,
    currentTenant: appStore.currentTenant,
    selectedEntityId: appStore.selectedEntityId,
    selectedEntity: appStore.selectedEntity,
    entities: appStore.entities,
    accounts: appStore.accounts,
    journals: appStore.journals,
    periods: appStore.periods,
    customers: appStore.customers,
    invoices: appStore.invoices,
    creditNotes: appStore.creditNotes,
    suppliers: appStore.suppliers,
    bills: appStore.bills,
    purchaseOrders: appStore.purchaseOrders,
    bankAccounts: appStore.bankAccounts,
    bankTransactions: appStore.bankTransactions,
    reconciliationRules: appStore.reconciliationRules,
    transfers: appStore.transfers,
    assets: appStore.assets,
    depreciationSchedules: appStore.depreciationSchedules,
    verifications: appStore.verifications,
    inventory: appStore.inventory,
    movements: appStore.movements,
    projects: appStore.projects,
    timeEntries: appStore.timeEntries,
    milestones: appStore.milestones,
    approvals: appStore.approvals,
    approvalRules: appStore.approvalRules,
    intercompanyTxns: appStore.intercompanyTxns,
    closeTasks: appStore.closeTasks,
    documents: appStore.documents,
    notifications: appStore.notifications,
    unreadNotificationCount: appStore.unreadNotificationCount,
    quotes: appStore.quotes,
    salesOrders: appStore.salesOrders,
    recurringSchedules: appStore.recurringSchedules,
    cashForecasts: appStore.cashForecasts,
    collaborationInvites: appStore.collaborationInvites,
    reads,
    actions,
  };
}