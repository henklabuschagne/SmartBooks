import type {
  User, Tenant, Entity, Account, JournalEntry,
  Customer, Invoice, Supplier, Bill, PurchaseOrder, BankAccount,
  BankTransaction, Asset, InventoryItem, Project, ApprovalRequest,
  AppNotification, DashboardMetrics, CashFlowDataPoint, RevenueByEntity,
  FiscalPeriod, CreditNote, InventoryMovement, DepreciationSchedule,
  AssetVerification, TimeEntry, ProjectMilestone, IntercompanyTransaction,
  GroupCloseTask, Document, ReconciliationRule, BankTransfer, ApprovalRule,
  ReportData, Quote, SalesOrder, RecurringSchedule, CashForecast, CollaborationInvite,
} from '../types/finance.types';

// ─── Subscriber System ─────────────────────────────────
type Slice =
  | 'auth' | 'entities' | 'navigation' | 'accounts' | 'journals'
  | 'customers' | 'invoices' | 'suppliers' | 'bills' | 'purchaseOrders'
  | 'bankAccounts' | 'bankTransactions' | 'assets' | 'inventory'
  | 'projects' | 'approvals' | 'notifications' | 'dashboard' | 'periods'
  | 'creditNotes' | 'movements' | 'depreciation' | 'verifications'
  | 'timeEntries' | 'milestones' | 'intercompany' | 'closeTasks'
  | 'documents' | 'reconciliationRules' | 'transfers' | 'approvalRules'
  | 'quotes' | 'salesOrders' | 'recurringSchedules' | 'cashForecasts' | 'collaborationInvites';

type Listener = () => void;

const subscribers: Record<string, Set<Listener>> = {};
function ensureSlice(s: string) { if (!subscribers[s]) subscribers[s] = new Set(); }
function notify(slice: Slice) { ensureSlice(slice); subscribers[slice].forEach(fn => fn()); }

function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

// ─── Mock Seed Data ────────────────────────────────────

const mockUser: User = {
  id: '1', name: 'jdoe', email: 'jane.doe@acmecorp.com', displayName: 'Jane Doe',
  tenantId: '7f3c2e41-8c4e-4f9a-ae18-2c5f2f9c0a7a',
  roles: ['Finance Manager', 'AP Manager'], roleIds: [7, 12],
};

const mockTenant: Tenant = { id: '7f3c2e41-8c4e-4f9a-ae18-2c5f2f9c0a7a', name: 'Acme Corporation', baseCurrency: 'USD' };

const mockEntities: Entity[] = [
  { id: 'e1', tenantId: mockTenant.id, name: 'Acme Corp (US)', code: 'ACME-US', currency: 'USD', isActive: true },
  { id: 'e2', tenantId: mockTenant.id, name: 'Acme Corp (UK)', code: 'ACME-UK', currency: 'GBP', parentEntityId: 'e1', isActive: true },
  { id: 'e3', tenantId: mockTenant.id, name: 'Acme Corp (EU)', code: 'ACME-EU', currency: 'EUR', parentEntityId: 'e1', isActive: true },
];

const mockAccounts: Account[] = [
  { id: 'a1', entityId: 'e1', code: '1000', name: 'Cash', type: 'asset', currency: 'USD', isActive: true, balance: 245000 },
  { id: 'a2', entityId: 'e1', code: '1100', name: 'Accounts Receivable', type: 'asset', currency: 'USD', isActive: true, balance: 128500 },
  { id: 'a3', entityId: 'e1', code: '1200', name: 'Inventory', type: 'asset', currency: 'USD', isActive: true, balance: 89000 },
  { id: 'a4', entityId: 'e1', code: '1500', name: 'Fixed Assets', type: 'asset', currency: 'USD', isActive: true, balance: 350000 },
  { id: 'a5', entityId: 'e1', code: '2000', name: 'Accounts Payable', type: 'liability', currency: 'USD', isActive: true, balance: 67800 },
  { id: 'a6', entityId: 'e1', code: '2100', name: 'Accrued Expenses', type: 'liability', currency: 'USD', isActive: true, balance: 23400 },
  { id: 'a7', entityId: 'e1', code: '3000', name: 'Retained Earnings', type: 'equity', currency: 'USD', isActive: true, balance: 412000 },
  { id: 'a8', entityId: 'e1', code: '4000', name: 'Sales Revenue', type: 'revenue', currency: 'USD', isActive: true, balance: 890000 },
  { id: 'a9', entityId: 'e1', code: '4100', name: 'Service Revenue', type: 'revenue', currency: 'USD', isActive: true, balance: 234000 },
  { id: 'a10', entityId: 'e1', code: '5000', name: 'Cost of Goods Sold', type: 'expense', currency: 'USD', isActive: true, balance: 445000 },
  { id: 'a11', entityId: 'e1', code: '5100', name: 'Operating Expenses', type: 'expense', currency: 'USD', isActive: true, balance: 178000 },
  { id: 'a12', entityId: 'e1', code: '5200', name: 'Payroll', type: 'expense', currency: 'USD', isActive: true, balance: 312000 },
  { id: 'a13', entityId: 'e2', code: '1000', name: 'Cash', type: 'asset', currency: 'GBP', isActive: true, balance: 120000 },
  { id: 'a14', entityId: 'e2', code: '4000', name: 'Sales Revenue', type: 'revenue', currency: 'GBP', isActive: true, balance: 456000 },
  { id: 'a15', entityId: 'e3', code: '1000', name: 'Cash', type: 'asset', currency: 'EUR', isActive: true, balance: 95000 },
  { id: 'a16', entityId: 'e3', code: '4000', name: 'Sales Revenue', type: 'revenue', currency: 'EUR', isActive: true, balance: 312000 },
];

const mockJournals: JournalEntry[] = [
  { id: 'j1', entityId: 'e1', number: 'JE-001', date: '2026-03-15', description: 'Monthly depreciation', status: 'posted', createdBy: 'Jane Doe', createdAt: '2026-03-15T09:00:00Z', lines: [{ id: 'jl1', accountId: 'a11', accountCode: '5100', accountName: 'Operating Expenses', debit: 5000, credit: 0 }, { id: 'jl2', accountId: 'a4', accountCode: '1500', accountName: 'Fixed Assets', debit: 0, credit: 5000 }] },
  { id: 'j2', entityId: 'e1', number: 'JE-002', date: '2026-03-14', description: 'Revenue recognition', status: 'posted', createdBy: 'Jane Doe', createdAt: '2026-03-14T10:30:00Z', lines: [{ id: 'jl3', accountId: 'a2', accountCode: '1100', accountName: 'Accounts Receivable', debit: 15000, credit: 0 }, { id: 'jl4', accountId: 'a8', accountCode: '4000', accountName: 'Sales Revenue', debit: 0, credit: 15000 }] },
  { id: 'j3', entityId: 'e1', number: 'JE-003', date: '2026-03-13', description: 'Payroll accrual', status: 'draft', createdBy: 'John Smith', createdAt: '2026-03-13T14:00:00Z', lines: [{ id: 'jl5', accountId: 'a12', accountCode: '5200', accountName: 'Payroll', debit: 28000, credit: 0 }, { id: 'jl6', accountId: 'a6', accountCode: '2100', accountName: 'Accrued Expenses', debit: 0, credit: 28000 }] },
];

const mockPeriods: FiscalPeriod[] = [
  { id: 'fp1', entityId: 'e1', name: 'January 2026', startDate: '2026-01-01', endDate: '2026-01-31', status: 'closed', year: 2026 },
  { id: 'fp2', entityId: 'e1', name: 'February 2026', startDate: '2026-02-01', endDate: '2026-02-28', status: 'closed', year: 2026 },
  { id: 'fp3', entityId: 'e1', name: 'March 2026', startDate: '2026-03-01', endDate: '2026-03-31', status: 'open', year: 2026 },
];

const mockCustomers: Customer[] = [
  { id: 'c1', entityId: 'e1', name: 'TechStart Inc.', email: 'billing@techstart.com', phone: '(555) 100-2000', address: '100 Tech Ave, San Francisco, CA', currency: 'USD', creditLimit: 50000, outstandingBalance: 12500, isActive: true, riskScore: 'low', paymentTerms: 30 },
  { id: 'c2', entityId: 'e1', name: 'GlobalTrade Ltd.', email: 'ap@globaltrade.co', phone: '(555) 200-3000', address: '200 Trade St, New York, NY', currency: 'USD', creditLimit: 100000, outstandingBalance: 45000, isActive: true, riskScore: 'medium', paymentTerms: 45 },
  { id: 'c3', entityId: 'e1', name: 'SmallBiz Solutions', email: 'finance@smallbiz.com', phone: '(555) 300-4000', currency: 'USD', creditLimit: 25000, outstandingBalance: 8200, isActive: true, riskScore: 'low', paymentTerms: 30 },
  { id: 'c4', entityId: 'e1', name: 'MegaCorp Industries', email: 'accounts@megacorp.com', phone: '(555) 400-5000', address: '400 Corp Blvd, Chicago, IL', currency: 'USD', creditLimit: 250000, outstandingBalance: 62800, isActive: true, riskScore: 'high', paymentTerms: 60 },
];

const mockInvoices: Invoice[] = [
  { id: 'inv1', entityId: 'e1', number: 'INV-001', customerId: 'c1', customerName: 'TechStart Inc.', date: '2026-03-01', dueDate: '2026-03-31', status: 'sent', subtotal: 12500, tax: 1250, total: 13750, amountPaid: 0, currency: 'USD', lines: [{ id: 'il1', description: 'Consulting services', quantity: 50, unitPrice: 250, taxRate: 10, amount: 12500, accountId: 'a9' }] },
  { id: 'inv2', entityId: 'e1', number: 'INV-002', customerId: 'c2', customerName: 'GlobalTrade Ltd.', date: '2026-02-15', dueDate: '2026-03-15', status: 'overdue', subtotal: 45000, tax: 4500, total: 49500, amountPaid: 0, currency: 'USD', lines: [{ id: 'il2', description: 'Product delivery', quantity: 100, unitPrice: 450, taxRate: 10, amount: 45000, accountId: 'a8' }] },
  { id: 'inv3', entityId: 'e1', number: 'INV-003', customerId: 'c3', customerName: 'SmallBiz Solutions', date: '2026-03-10', dueDate: '2026-04-09', status: 'sent', subtotal: 8200, tax: 820, total: 9020, amountPaid: 0, currency: 'USD', lines: [{ id: 'il3', description: 'Monthly subscription', quantity: 1, unitPrice: 8200, taxRate: 10, amount: 8200, accountId: 'a9' }] },
  { id: 'inv4', entityId: 'e1', number: 'INV-004', customerId: 'c4', customerName: 'MegaCorp Industries', date: '2026-02-01', dueDate: '2026-04-01', status: 'paid', subtotal: 62800, tax: 6280, total: 69080, amountPaid: 69080, currency: 'USD', lines: [{ id: 'il4', description: 'Enterprise license', quantity: 1, unitPrice: 62800, taxRate: 10, amount: 62800, accountId: 'a8' }] },
];

const mockCreditNotes: CreditNote[] = [
  { id: 'cn1', entityId: 'e1', number: 'CN-001', invoiceId: 'inv2', customerId: 'c2', customerName: 'GlobalTrade Ltd.', date: '2026-03-10', amount: 4500, reason: 'Damaged goods returned', status: 'applied' },
  { id: 'cn2', entityId: 'e1', number: 'CN-002', invoiceId: 'inv1', customerId: 'c1', customerName: 'TechStart Inc.', date: '2026-03-14', amount: 1250, reason: 'Service scope reduction', status: 'draft' },
];

const mockSuppliers: Supplier[] = [
  { id: 's1', entityId: 'e1', name: 'Office Supplies Co.', email: 'sales@officesupplies.com', phone: '(555) 500-6000', currency: 'USD', outstandingBalance: 3200, isActive: true, paymentTerms: 30 },
  { id: 's2', entityId: 'e1', name: 'Cloud Hosting Inc.', email: 'billing@cloudhosting.com', phone: '(555) 600-7000', currency: 'USD', outstandingBalance: 8900, isActive: true, paymentTerms: 15 },
  { id: 's3', entityId: 'e1', name: 'Professional Services Ltd.', email: 'invoices@proservices.com', phone: '(555) 700-8000', currency: 'USD', outstandingBalance: 22500, isActive: true, paymentTerms: 45 },
  { id: 's4', entityId: 'e1', name: 'Raw Materials Corp.', email: 'ar@rawmaterials.com', phone: '(555) 800-9000', currency: 'USD', outstandingBalance: 33200, isActive: true, paymentTerms: 30 },
];

const mockBills: Bill[] = [
  { id: 'b1', entityId: 'e1', number: 'BILL-001', supplierId: 's1', supplierName: 'Office Supplies Co.', date: '2026-03-05', dueDate: '2026-04-04', status: 'awaiting_approval', subtotal: 3200, tax: 320, total: 3520, amountPaid: 0, currency: 'USD', lines: [{ id: 'bl1', description: 'Office furniture', quantity: 4, unitPrice: 800, taxRate: 10, amount: 3200, accountId: 'a11' }], matchStatus: 'matched' },
  { id: 'b2', entityId: 'e1', number: 'BILL-002', supplierId: 's2', supplierName: 'Cloud Hosting Inc.', date: '2026-03-01', dueDate: '2026-03-16', status: 'overdue', subtotal: 8900, tax: 890, total: 9790, amountPaid: 0, currency: 'USD', lines: [{ id: 'bl2', description: 'Monthly hosting', quantity: 1, unitPrice: 8900, taxRate: 10, amount: 8900, accountId: 'a11' }], matchStatus: 'unmatched' },
  { id: 'b3', entityId: 'e1', number: 'BILL-003', supplierId: 's3', supplierName: 'Professional Services Ltd.', date: '2026-03-10', dueDate: '2026-04-24', status: 'approved', subtotal: 22500, tax: 2250, total: 24750, amountPaid: 0, currency: 'USD', lines: [{ id: 'bl3', description: 'Consulting Q1', quantity: 1, unitPrice: 22500, taxRate: 10, amount: 22500, accountId: 'a11' }], matchStatus: 'matched' },
  { id: 'b4', entityId: 'e1', number: 'BILL-004', supplierId: 's4', supplierName: 'Raw Materials Corp.', date: '2026-02-28', dueDate: '2026-03-30', status: 'paid', subtotal: 33200, tax: 3320, total: 36520, amountPaid: 36520, currency: 'USD', lines: [{ id: 'bl4', description: 'Material shipment', quantity: 200, unitPrice: 166, taxRate: 10, amount: 33200, accountId: 'a10' }], matchStatus: 'matched' },
];

const mockPurchaseOrders: PurchaseOrder[] = [
  { id: 'po1', entityId: 'e1', number: 'PO-001', supplierId: 's1', supplierName: 'Office Supplies Co.', date: '2026-03-01', status: 'received', total: 3200, currency: 'USD', approvalStatus: 'approved' },
  { id: 'po2', entityId: 'e1', number: 'PO-002', supplierId: 's4', supplierName: 'Raw Materials Corp.', date: '2026-03-08', status: 'sent', total: 15000, currency: 'USD', approvalStatus: 'approved' },
  { id: 'po3', entityId: 'e1', number: 'PO-003', supplierId: 's3', supplierName: 'Professional Services Ltd.', date: '2026-03-12', status: 'draft', total: 45000, currency: 'USD', approvalStatus: 'pending' },
];

const mockBankAccounts: BankAccount[] = [
  { id: 'ba1', entityId: 'e1', name: 'Operating Account', accountNumber: '****4521', bankName: 'Chase Bank', currency: 'USD', balance: 245000, isActive: true, lastSyncDate: '2026-03-17T08:00:00Z' },
  { id: 'ba2', entityId: 'e1', name: 'Savings Account', accountNumber: '****7832', bankName: 'Chase Bank', currency: 'USD', balance: 150000, isActive: true, lastSyncDate: '2026-03-17T08:00:00Z' },
  { id: 'ba3', entityId: 'e2', name: 'UK Operating Account', accountNumber: '****1234', bankName: 'Barclays', currency: 'GBP', balance: 120000, isActive: true, lastSyncDate: '2026-03-16T22:00:00Z' },
];

const mockBankTransactions: BankTransaction[] = [
  { id: 'bt1', bankAccountId: 'ba1', date: '2026-03-17', description: 'Customer payment - TechStart', amount: 5000, type: 'credit', status: 'unreconciled', reference: 'PAY-001' },
  { id: 'bt2', bankAccountId: 'ba1', date: '2026-03-16', description: 'Office rent', amount: -4500, type: 'debit', status: 'reconciled', category: 'Rent', reference: 'RENT-MAR' },
  { id: 'bt3', bankAccountId: 'ba1', date: '2026-03-16', description: 'Cloud Hosting Inc.', amount: -8900, type: 'debit', status: 'matched', reference: 'BILL-002' },
  { id: 'bt4', bankAccountId: 'ba1', date: '2026-03-15', description: 'Wire transfer - GlobalTrade', amount: 22000, type: 'credit', status: 'unreconciled', reference: 'WT-445' },
  { id: 'bt5', bankAccountId: 'ba1', date: '2026-03-15', description: 'Payroll', amount: -28000, type: 'debit', status: 'reconciled', category: 'Payroll', reference: 'PAY-MAR1' },
  { id: 'bt6', bankAccountId: 'ba1', date: '2026-03-14', description: 'Stripe settlement', amount: 12300, type: 'credit', status: 'unreconciled', reference: 'STR-2026-03' },
];

const mockReconciliationRules: ReconciliationRule[] = [
  { id: 'rr1', entityId: 'e1', name: 'Payroll Auto-match', conditions: 'Description contains "Payroll"', accountId: 'a12', isActive: true, priority: 1, matchCount: 24 },
  { id: 'rr2', entityId: 'e1', name: 'Rent Payment', conditions: 'Description contains "rent" AND amount = -4500', accountId: 'a11', isActive: true, priority: 2, matchCount: 12 },
  { id: 'rr3', entityId: 'e1', name: 'Stripe Settlements', conditions: 'Reference starts with "STR-"', accountId: 'a8', isActive: true, priority: 3, matchCount: 36 },
];

const mockTransfers: BankTransfer[] = [
  { id: 'tf1', entityId: 'e1', fromAccountId: 'ba1', toAccountId: 'ba2', amount: 50000, date: '2026-03-10', reference: 'TRF-001', status: 'completed' },
];

const mockAssets: Asset[] = [
  { id: 'as1', entityId: 'e1', name: 'Office Building', code: 'FA-001', category: 'Property', purchaseDate: '2020-01-15', purchaseCost: 500000, currentValue: 425000, accumulatedDepreciation: 75000, depreciationMethod: 'straight_line', usefulLife: 40, status: 'active', location: 'HQ', barcode: 'FA001-QR' },
  { id: 'as2', entityId: 'e1', name: 'Server Infrastructure', code: 'FA-002', category: 'IT Equipment', purchaseDate: '2023-06-01', purchaseCost: 85000, currentValue: 56700, accumulatedDepreciation: 28300, depreciationMethod: 'declining_balance', usefulLife: 5, status: 'active', location: 'Data Center', barcode: 'FA002-QR' },
  { id: 'as3', entityId: 'e1', name: 'Company Vehicles', code: 'FA-003', category: 'Vehicles', purchaseDate: '2024-03-20', purchaseCost: 120000, currentValue: 96000, accumulatedDepreciation: 24000, depreciationMethod: 'straight_line', usefulLife: 5, status: 'active', location: 'Fleet', barcode: 'FA003-QR' },
];

const mockDepreciationSchedules: DepreciationSchedule[] = [
  { id: 'ds1', assetId: 'as1', assetName: 'Office Building', period: 'Jan 2026', openingValue: 431250, depreciationAmount: 1042, closingValue: 430208, status: 'posted' },
  { id: 'ds2', assetId: 'as1', assetName: 'Office Building', period: 'Feb 2026', openingValue: 430208, depreciationAmount: 1042, closingValue: 429167, status: 'posted' },
  { id: 'ds3', assetId: 'as1', assetName: 'Office Building', period: 'Mar 2026', openingValue: 429167, depreciationAmount: 1042, closingValue: 428125, status: 'projected' },
  { id: 'ds4', assetId: 'as2', assetName: 'Server Infrastructure', period: 'Jan 2026', openingValue: 59500, depreciationAmount: 1983, closingValue: 57517, status: 'posted' },
  { id: 'ds5', assetId: 'as2', assetName: 'Server Infrastructure', period: 'Feb 2026', openingValue: 57517, depreciationAmount: 1917, closingValue: 55600, status: 'posted' },
  { id: 'ds6', assetId: 'as2', assetName: 'Server Infrastructure', period: 'Mar 2026', openingValue: 55600, depreciationAmount: 1853, closingValue: 53747, status: 'projected' },
  { id: 'ds7', assetId: 'as3', assetName: 'Company Vehicles', period: 'Jan 2026', openingValue: 98000, depreciationAmount: 2000, closingValue: 96000, status: 'posted' },
  { id: 'ds8', assetId: 'as3', assetName: 'Company Vehicles', period: 'Feb 2026', openingValue: 96000, depreciationAmount: 2000, closingValue: 94000, status: 'posted' },
  { id: 'ds9', assetId: 'as3', assetName: 'Company Vehicles', period: 'Mar 2026', openingValue: 94000, depreciationAmount: 2000, closingValue: 92000, status: 'projected' },
];

const mockVerifications: AssetVerification[] = [
  { id: 'av1', entityId: 'e1', assetId: 'as1', assetName: 'Office Building', scheduledDate: '2026-03-31', status: 'pending', location: 'HQ' },
  { id: 'av2', entityId: 'e1', assetId: 'as2', assetName: 'Server Infrastructure', scheduledDate: '2026-03-25', verifiedDate: '2026-03-25', verifiedBy: 'John Smith', status: 'verified', location: 'Data Center' },
  { id: 'av3', entityId: 'e1', assetId: 'as3', assetName: 'Company Vehicles', scheduledDate: '2026-03-20', verifiedDate: '2026-03-20', verifiedBy: 'Jane Doe', status: 'discrepancy', location: 'Fleet', notes: 'Vehicle #3 not at expected location' },
];

const mockInventory: InventoryItem[] = [
  { id: 'it1', entityId: 'e1', sku: 'WDG-001', name: 'Widget Alpha', category: 'Finished Goods', costingMethod: 'fifo', unitCost: 12.50, sellingPrice: 29.99, quantityOnHand: 2450, reorderPoint: 500, reorderQuantity: 1000, location: 'Warehouse A', isActive: true, batchTracking: true },
  { id: 'it2', entityId: 'e1', sku: 'WDG-002', name: 'Widget Beta', category: 'Finished Goods', costingMethod: 'weighted_average', unitCost: 18.75, sellingPrice: 44.99, quantityOnHand: 1200, reorderPoint: 300, reorderQuantity: 500, location: 'Warehouse A', isActive: true },
  { id: 'it3', entityId: 'e1', sku: 'RAW-001', name: 'Steel Sheet (4x8)', category: 'Raw Materials', costingMethod: 'fifo', unitCost: 45.00, sellingPrice: 0, quantityOnHand: 350, reorderPoint: 100, reorderQuantity: 200, location: 'Warehouse B', isActive: true },
  { id: 'it4', entityId: 'e1', sku: 'RAW-002', name: 'Circuit Board v3', category: 'Components', costingMethod: 'standard', unitCost: 8.25, sellingPrice: 0, quantityOnHand: 5600, reorderPoint: 1000, reorderQuantity: 2000, location: 'Warehouse A', isActive: true, serialTracking: true },
];

const mockMovements: InventoryMovement[] = [
  { id: 'mv1', itemId: 'it1', itemName: 'Widget Alpha', date: '2026-03-16', type: 'receipt', quantity: 500, unitCost: 12.50, reference: 'PO-002' },
  { id: 'mv2', itemId: 'it1', itemName: 'Widget Alpha', date: '2026-03-15', type: 'issue', quantity: -120, unitCost: 12.50, reference: 'SO-045' },
  { id: 'mv3', itemId: 'it2', itemName: 'Widget Beta', date: '2026-03-14', type: 'transfer', quantity: 200, unitCost: 18.75, fromLocation: 'Warehouse B', toLocation: 'Warehouse A', reference: 'TRF-012' },
  { id: 'mv4', itemId: 'it3', itemName: 'Steel Sheet (4x8)', date: '2026-03-13', type: 'receipt', quantity: 100, unitCost: 45.00, reference: 'PO-001' },
  { id: 'mv5', itemId: 'it4', itemName: 'Circuit Board v3', date: '2026-03-12', type: 'adjustment', quantity: -25, unitCost: 8.25, reference: 'ADJ-003' },
  { id: 'mv6', itemId: 'it1', itemName: 'Widget Alpha', date: '2026-03-11', type: 'issue', quantity: -80, unitCost: 12.50, reference: 'SO-044' },
];

const mockProjects: Project[] = [
  { id: 'p1', entityId: 'e1', name: 'ERP Implementation', code: 'PRJ-001', clientName: 'MegaCorp Industries', status: 'active', startDate: '2026-01-15', budget: 250000, actualCost: 165000, revenue: 180000, profitMargin: 8.3, completionPercentage: 66 },
  { id: 'p2', entityId: 'e1', name: 'Website Redesign', code: 'PRJ-002', clientName: 'TechStart Inc.', status: 'active', startDate: '2026-02-01', budget: 45000, actualCost: 22000, revenue: 30000, profitMargin: 26.7, completionPercentage: 48 },
  { id: 'p3', entityId: 'e1', name: 'Annual Audit Support', code: 'PRJ-003', clientName: 'GlobalTrade Ltd.', status: 'completed', startDate: '2025-11-01', endDate: '2026-02-28', budget: 80000, actualCost: 72000, revenue: 80000, profitMargin: 10.0, completionPercentage: 100 },
];

const mockTimeEntries: TimeEntry[] = [
  { id: 'te1', projectId: 'p1', projectName: 'ERP Implementation', userId: '1', userName: 'Jane Doe', date: '2026-03-17', hours: 6.5, description: 'Requirements gathering - Phase 3', billable: true, rate: 175, status: 'approved' },
  { id: 'te2', projectId: 'p1', projectName: 'ERP Implementation', userId: '2', userName: 'John Smith', date: '2026-03-17', hours: 8, description: 'Module configuration', billable: true, rate: 150, status: 'submitted' },
  { id: 'te3', projectId: 'p2', projectName: 'Website Redesign', userId: '1', userName: 'Jane Doe', date: '2026-03-16', hours: 3, description: 'Design review meeting', billable: true, rate: 175, status: 'approved' },
  { id: 'te4', projectId: 'p2', projectName: 'Website Redesign', userId: '3', userName: 'Sarah Johnson', date: '2026-03-16', hours: 7.5, description: 'Frontend development - Homepage', billable: true, rate: 125, status: 'draft' },
  { id: 'te5', projectId: 'p1', projectName: 'ERP Implementation', userId: '1', userName: 'Jane Doe', date: '2026-03-15', hours: 4, description: 'Internal project planning', billable: false, rate: 175, status: 'approved' },
];

const mockMilestones: ProjectMilestone[] = [
  { id: 'ms1', projectId: 'p1', name: 'Phase 1 - Discovery', dueDate: '2026-02-15', amount: 62500, status: 'paid', completionPercentage: 100 },
  { id: 'ms2', projectId: 'p1', name: 'Phase 2 - Implementation', dueDate: '2026-04-15', amount: 100000, status: 'invoiced', completionPercentage: 75 },
  { id: 'ms3', projectId: 'p1', name: 'Phase 3 - Go Live', dueDate: '2026-06-30', amount: 87500, status: 'pending', completionPercentage: 10 },
  { id: 'ms4', projectId: 'p2', name: 'Design Approval', dueDate: '2026-03-01', amount: 15000, status: 'paid', completionPercentage: 100 },
  { id: 'ms5', projectId: 'p2', name: 'Development Complete', dueDate: '2026-04-15', amount: 20000, status: 'pending', completionPercentage: 40 },
  { id: 'ms6', projectId: 'p2', name: 'Launch', dueDate: '2026-05-01', amount: 10000, status: 'pending', completionPercentage: 0 },
];

const mockApprovals: ApprovalRequest[] = [
  { id: 'apr1', entityId: 'e1', type: 'bill', referenceId: 'b1', referenceNumber: 'BILL-001', description: 'Office furniture purchase - Office Supplies Co.', amount: 3520, currency: 'USD', requestedBy: 'John Smith', requestedAt: '2026-03-15T10:00:00Z', status: 'pending', currentStep: 0, approvers: [{ id: 'aps1', approverName: 'Jane Doe', approverId: '1', status: 'pending' }] },
  { id: 'apr2', entityId: 'e1', type: 'purchase_order', referenceId: 'po3', referenceNumber: 'PO-003', description: 'Professional consulting engagement', amount: 45000, currency: 'USD', requestedBy: 'Sarah Johnson', requestedAt: '2026-03-14T14:30:00Z', status: 'pending', currentStep: 0, approvers: [{ id: 'aps2', approverName: 'Jane Doe', approverId: '1', status: 'pending' }, { id: 'aps3', approverName: 'CFO', approverId: '2', status: 'pending' }] },
  { id: 'apr3', entityId: 'e1', type: 'journal', referenceId: 'j3', referenceNumber: 'JE-003', description: 'Payroll accrual journal entry', amount: 28000, currency: 'USD', requestedBy: 'John Smith', requestedAt: '2026-03-13T14:00:00Z', status: 'pending', currentStep: 0, approvers: [{ id: 'aps4', approverName: 'Jane Doe', approverId: '1', status: 'pending' }] },
];

const mockApprovalRules: ApprovalRule[] = [
  { id: 'ar1', entityId: 'e1', name: 'Bills > $5,000', module: 'ap', condition: 'amount > 5000', minAmount: 5000, maxAmount: null, approvers: ['Finance Manager'], isActive: true, priority: 1 },
  { id: 'ar2', entityId: 'e1', name: 'PO > $10,000', module: 'ap', condition: 'amount > 10000', minAmount: 10000, maxAmount: null, approvers: ['Finance Manager', 'CFO'], isActive: true, priority: 2 },
  { id: 'ar3', entityId: 'e1', name: 'Journal Entries', module: 'gl', condition: 'All manual journals', minAmount: 0, maxAmount: null, approvers: ['Finance Manager'], isActive: true, priority: 3 },
  { id: 'ar4', entityId: 'e1', name: 'Asset Revaluation', module: 'assets', condition: 'All asset revaluations', minAmount: 0, maxAmount: null, approvers: ['Finance Manager', 'CFO'], isActive: false, priority: 4 },
];

const mockIntercompanyTransactions: IntercompanyTransaction[] = [
  { id: 'ic1', tenantId: mockTenant.id, fromEntityId: 'e1', fromEntityName: 'Acme Corp (US)', toEntityId: 'e2', toEntityName: 'Acme Corp (UK)', date: '2026-03-10', description: 'Management fee recharge Q1', amount: 25000, currency: 'USD', status: 'confirmed', type: 'recharge' },
  { id: 'ic2', tenantId: mockTenant.id, fromEntityId: 'e1', fromEntityName: 'Acme Corp (US)', toEntityId: 'e3', toEntityName: 'Acme Corp (EU)', date: '2026-03-05', description: 'IT infrastructure cost sharing', amount: 15000, currency: 'USD', status: 'pending', type: 'service' },
  { id: 'ic3', tenantId: mockTenant.id, fromEntityId: 'e2', fromEntityName: 'Acme Corp (UK)', toEntityId: 'e1', toEntityName: 'Acme Corp (US)', date: '2026-02-28', description: 'Intercompany loan repayment', amount: 50000, currency: 'GBP', status: 'confirmed', type: 'loan' },
  { id: 'ic4', tenantId: mockTenant.id, fromEntityId: 'e3', fromEntityName: 'Acme Corp (EU)', toEntityId: 'e1', toEntityName: 'Acme Corp (US)', date: '2026-03-15', description: 'Dividend distribution', amount: 30000, currency: 'EUR', status: 'eliminated', type: 'dividend' },
];

const mockCloseTasks: GroupCloseTask[] = [
  { id: 'gc1', tenantId: mockTenant.id, period: 'March 2026', entityId: 'e1', entityName: 'Acme Corp (US)', taskName: 'Post month-end journals', assignee: 'Jane Doe', dueDate: '2026-04-03', status: 'in_progress', priority: 'high' },
  { id: 'gc2', tenantId: mockTenant.id, period: 'March 2026', entityId: 'e1', entityName: 'Acme Corp (US)', taskName: 'Bank reconciliation', assignee: 'John Smith', dueDate: '2026-04-02', status: 'completed', priority: 'high' },
  { id: 'gc3', tenantId: mockTenant.id, period: 'March 2026', entityId: 'e2', entityName: 'Acme Corp (UK)', taskName: 'Post month-end journals', assignee: 'Sarah Johnson', dueDate: '2026-04-03', status: 'not_started', priority: 'high' },
  { id: 'gc4', tenantId: mockTenant.id, period: 'March 2026', entityId: 'e2', entityName: 'Acme Corp (UK)', taskName: 'Intercompany reconciliation', assignee: 'Sarah Johnson', dueDate: '2026-04-04', status: 'not_started', priority: 'medium' },
  { id: 'gc5', tenantId: mockTenant.id, period: 'March 2026', entityId: 'e3', entityName: 'Acme Corp (EU)', taskName: 'Post month-end journals', assignee: 'Jane Doe', dueDate: '2026-04-03', status: 'not_started', priority: 'high' },
  { id: 'gc6', tenantId: mockTenant.id, period: 'March 2026', entityId: 'e1', entityName: 'Acme Corp (US)', taskName: 'Run depreciation', assignee: 'Jane Doe', dueDate: '2026-04-01', status: 'completed', priority: 'medium' },
  { id: 'gc7', tenantId: mockTenant.id, period: 'March 2026', entityId: 'e1', entityName: 'Acme Corp (US)', taskName: 'Review accruals', assignee: 'John Smith', dueDate: '2026-04-03', status: 'in_progress', priority: 'medium' },
  { id: 'gc8', tenantId: mockTenant.id, period: 'March 2026', entityId: 'e1', entityName: 'Acme Corp (US)', taskName: 'Consolidation eliminations', assignee: 'Jane Doe', dueDate: '2026-04-05', status: 'blocked', priority: 'high', notes: 'Waiting for UK entity journals' },
];

const mockDocuments: Document[] = [
  { id: 'doc1', entityId: 'e1', name: 'Q1 Board Report.pdf', type: 'report', size: 2450000, uploadedBy: 'Jane Doe', uploadedAt: '2026-03-15T10:00:00Z', tags: ['quarterly', 'board'] },
  { id: 'doc2', entityId: 'e1', name: 'Office Supplies Invoice.pdf', type: 'invoice', size: 180000, uploadedBy: 'John Smith', uploadedAt: '2026-03-05T14:30:00Z', tags: ['ap'], linkedTo: 'b1', linkedType: 'bill' },
  { id: 'doc3', entityId: 'e1', name: 'Lease Agreement 2026.pdf', type: 'contract', size: 5200000, uploadedBy: 'Jane Doe', uploadedAt: '2026-01-10T09:00:00Z', tags: ['legal', 'lease'] },
  { id: 'doc4', entityId: 'e1', name: 'TechStart SOW.pdf', type: 'contract', size: 890000, uploadedBy: 'Sarah Johnson', uploadedAt: '2026-02-28T16:00:00Z', tags: ['customer', 'sow'], linkedTo: 'c1', linkedType: 'customer' },
  { id: 'doc5', entityId: 'e1', name: 'Bank Statement Feb 2026.pdf', type: 'receipt', size: 320000, uploadedBy: 'John Smith', uploadedAt: '2026-03-01T08:00:00Z', tags: ['banking', 'statement'] },
  { id: 'doc6', entityId: 'e1', name: 'Expense Report - Travel.pdf', type: 'receipt', size: 150000, uploadedBy: 'Sarah Johnson', uploadedAt: '2026-03-12T11:00:00Z', tags: ['expense', 'travel'] },
];

const mockNotifications: AppNotification[] = [
  { id: 'n1', type: 'approval', title: 'Bill Pending Approval', message: 'BILL-001 from Office Supplies Co. requires your approval', isRead: false, timestamp: '2026-03-17T08:30:00Z', actionUrl: '/approvals' },
  { id: 'n2', type: 'alert', title: 'Overdue Invoice', message: 'INV-002 for GlobalTrade Ltd. is past due date', isRead: false, timestamp: '2026-03-16T09:00:00Z', actionUrl: '/sales' },
  { id: 'n3', type: 'info', title: 'Bank Feed Synced', message: '6 new transactions imported from Chase Bank', isRead: true, timestamp: '2026-03-17T08:00:00Z', actionUrl: '/banking' },
  { id: 'n4', type: 'system', title: 'Period Close Reminder', message: 'February 2026 period has been closed', isRead: true, timestamp: '2026-03-15T17:00:00Z' },
];

const mockQuotes: Quote[] = [
  { id: 'q1', entityId: 'e1', number: 'QTE-001', customerId: 'c1', customerName: 'TechStart Inc.', date: '2026-03-10', expiryDate: '2026-04-10', status: 'sent', subtotal: 25000, tax: 2500, total: 27500, currency: 'USD', lines: [{ id: 'ql1', description: 'Custom software module', quantity: 1, unitPrice: 25000, taxRate: 10, amount: 25000, accountId: 'a9' }], notes: 'Includes 3 months support' },
  { id: 'q2', entityId: 'e1', number: 'QTE-002', customerId: 'c2', customerName: 'GlobalTrade Ltd.', date: '2026-03-12', expiryDate: '2026-04-12', status: 'accepted', subtotal: 68000, tax: 6800, total: 74800, currency: 'USD', lines: [{ id: 'ql2', description: 'Enterprise integration package', quantity: 1, unitPrice: 68000, taxRate: 10, amount: 68000, accountId: 'a8' }] },
  { id: 'q3', entityId: 'e1', number: 'QTE-003', customerId: 'c4', customerName: 'MegaCorp Industries', date: '2026-03-15', expiryDate: '2026-04-15', status: 'draft', subtotal: 120000, tax: 12000, total: 132000, currency: 'USD', lines: [{ id: 'ql3', description: 'Annual maintenance contract', quantity: 12, unitPrice: 10000, taxRate: 10, amount: 120000, accountId: 'a9' }] },
];

const mockSalesOrders: SalesOrder[] = [
  { id: 'so1', entityId: 'e1', number: 'SO-001', quoteId: 'q2', customerId: 'c2', customerName: 'GlobalTrade Ltd.', date: '2026-03-14', status: 'confirmed', subtotal: 68000, tax: 6800, total: 74800, currency: 'USD', lines: [{ id: 'sol1', description: 'Enterprise integration package', quantity: 1, unitPrice: 68000, taxRate: 10, amount: 68000, accountId: 'a8' }] },
  { id: 'so2', entityId: 'e1', number: 'SO-002', customerId: 'c3', customerName: 'SmallBiz Solutions', date: '2026-03-08', status: 'fulfilled', subtotal: 15000, tax: 1500, total: 16500, currency: 'USD', lines: [{ id: 'sol2', description: 'Implementation services', quantity: 60, unitPrice: 250, taxRate: 10, amount: 15000, accountId: 'a9' }] },
];

const mockRecurringSchedules: RecurringSchedule[] = [
  { id: 'rs1', entityId: 'e1', type: 'journal', name: 'Monthly Depreciation', templateDescription: 'Depreciation entry for all fixed assets', frequency: 'monthly', startDate: '2026-01-01', nextRunDate: '2026-04-01', lastRunDate: '2026-03-01', amount: 5000, currency: 'USD', status: 'active', runCount: 3, templateData: { debitAccount: 'a11', creditAccount: 'a4' } },
  { id: 'rs2', entityId: 'e1', type: 'invoice', name: 'Monthly SaaS Subscription', templateDescription: 'SmallBiz Solutions monthly billing', frequency: 'monthly', startDate: '2026-01-10', nextRunDate: '2026-04-10', lastRunDate: '2026-03-10', amount: 8200, currency: 'USD', status: 'active', runCount: 3, templateData: { customerId: 'c3', description: 'Monthly subscription' } },
  { id: 'rs3', entityId: 'e1', type: 'journal', name: 'Quarterly Rent Accrual', templateDescription: 'Pre-pay rent expense accrual', frequency: 'quarterly', startDate: '2026-01-01', nextRunDate: '2026-04-01', lastRunDate: '2026-01-01', amount: 13500, currency: 'USD', status: 'active', runCount: 1, templateData: { debitAccount: 'a11', creditAccount: 'a6' } },
  { id: 'rs4', entityId: 'e1', type: 'invoice', name: 'MegaCorp Retainer', templateDescription: 'Monthly consulting retainer', frequency: 'monthly', startDate: '2026-01-01', endDate: '2026-12-31', nextRunDate: '2026-04-01', lastRunDate: '2026-03-01', amount: 15000, currency: 'USD', status: 'paused', runCount: 3, templateData: { customerId: 'c4', description: 'Monthly retainer' } },
];

const mockCashForecasts: CashForecast[] = [
  { id: 'cf1', entityId: 'e1', name: 'April 2026', period: 'Apr 2026', openingBalance: 395000, projectedInflows: 142000, projectedOutflows: 95000, closingBalance: 442000, confidence: 'high' },
  { id: 'cf2', entityId: 'e1', name: 'May 2026', period: 'May 2026', openingBalance: 442000, projectedInflows: 128000, projectedOutflows: 110000, closingBalance: 460000, confidence: 'medium' },
  { id: 'cf3', entityId: 'e1', name: 'June 2026', period: 'Jun 2026', openingBalance: 460000, projectedInflows: 155000, projectedOutflows: 120000, closingBalance: 495000, confidence: 'medium' },
  { id: 'cf4', entityId: 'e1', name: 'July 2026', period: 'Jul 2026', openingBalance: 495000, projectedInflows: 130000, projectedOutflows: 100000, closingBalance: 525000, confidence: 'low' },
  { id: 'cf5', entityId: 'e1', name: 'August 2026', period: 'Aug 2026', openingBalance: 525000, projectedInflows: 125000, projectedOutflows: 105000, closingBalance: 545000, confidence: 'low' },
  { id: 'cf6', entityId: 'e1', name: 'September 2026', period: 'Sep 2026', openingBalance: 545000, projectedInflows: 140000, projectedOutflows: 112000, closingBalance: 573000, confidence: 'low' },
];

const mockCollaborationInvites: CollaborationInvite[] = [
  { id: 'ci1', entityId: 'e1', clientName: 'TechStart Inc.', clientEmail: 'billing@techstart.com', status: 'active', accessLevel: 'view_invoices', invitedAt: '2026-02-15T10:00:00Z', lastAccessedAt: '2026-03-16T14:30:00Z' },
  { id: 'ci2', entityId: 'e1', clientName: 'MegaCorp Industries', clientEmail: 'accounts@megacorp.com', status: 'active', accessLevel: 'full_portal', invitedAt: '2026-01-20T09:00:00Z', lastAccessedAt: '2026-03-17T08:00:00Z' },
  { id: 'ci3', entityId: 'e1', clientName: 'GlobalTrade Ltd.', clientEmail: 'ap@globaltrade.co', status: 'pending', accessLevel: 'view_statements', invitedAt: '2026-03-15T16:00:00Z' },
  { id: 'ci4', entityId: 'e1', clientName: 'SmallBiz Solutions', clientEmail: 'finance@smallbiz.com', status: 'revoked', accessLevel: 'view_invoices', invitedAt: '2026-01-05T08:00:00Z', lastAccessedAt: '2026-02-10T12:00:00Z' },
];

// ─── State ─────────────────────────────────────────────
let currentUser: User | null = mockUser;
let currentTenant: Tenant = mockTenant;
let selectedEntityId: string = 'e1';
let entities: Entity[] = [...mockEntities];
let accounts: Account[] = [...mockAccounts];
let journals: JournalEntry[] = [...mockJournals];
let periods: FiscalPeriod[] = [...mockPeriods];
let customers: Customer[] = [...mockCustomers];
let invoices: Invoice[] = [...mockInvoices];
let creditNotes: CreditNote[] = [...mockCreditNotes];
let suppliers: Supplier[] = [...mockSuppliers];
let bills: Bill[] = [...mockBills];
let purchaseOrders: PurchaseOrder[] = [...mockPurchaseOrders];
let bankAccounts: BankAccount[] = [...mockBankAccounts];
let bankTransactions: BankTransaction[] = [...mockBankTransactions];
let reconciliationRules: ReconciliationRule[] = [...mockReconciliationRules];
let transfers: BankTransfer[] = [...mockTransfers];
let assets: Asset[] = [...mockAssets];
let depreciationSchedules: DepreciationSchedule[] = [...mockDepreciationSchedules];
let verifications: AssetVerification[] = [...mockVerifications];
let inventory: InventoryItem[] = [...mockInventory];
let movements: InventoryMovement[] = [...mockMovements];
let projects: Project[] = [...mockProjects];
let timeEntries: TimeEntry[] = [...mockTimeEntries];
let milestones: ProjectMilestone[] = [...mockMilestones];
let approvals: ApprovalRequest[] = [...mockApprovals];
let approvalRules: ApprovalRule[] = [...mockApprovalRules];
let intercompanyTxns: IntercompanyTransaction[] = [...mockIntercompanyTransactions];
let closeTasks: GroupCloseTask[] = [...mockCloseTasks];
let documents: Document[] = [...mockDocuments];
let notifications: AppNotification[] = [...mockNotifications];
let quotes: Quote[] = [...mockQuotes];
let salesOrders: SalesOrder[] = [...mockSalesOrders];
let recurringSchedules: RecurringSchedule[] = [...mockRecurringSchedules];
let cashForecasts: CashForecast[] = [...mockCashForecasts];
let collaborationInvites: CollaborationInvite[] = [...mockCollaborationInvites];

// ─── Auth Methods ──────────────────────────────────────
function login(user: User) { currentUser = user; notify('auth'); }
function logout() { currentUser = null; notify('auth'); }
function setSelectedEntity(entityId: string) {
  selectedEntityId = entityId;
  notify('entities');
  (['accounts', 'journals', 'customers', 'invoices', 'suppliers', 'bills', 'bankAccounts', 'bankTransactions', 'assets', 'inventory', 'projects', 'approvals', 'creditNotes', 'movements', 'depreciation', 'verifications', 'timeEntries', 'milestones', 'documents', 'reconciliationRules', 'transfers', 'approvalRules', 'quotes', 'salesOrders', 'recurringSchedules', 'cashForecasts', 'collaborationInvites'] as Slice[]).forEach(notify);
}

// ─── Entity (Client) Methods ───────────────────────────
function createEntity(data: Omit<Entity, 'id'>): Entity { const e: Entity = { id: generateId(), ...data }; entities = [...entities, e]; notify('entities'); return e; }
function updateEntity(id: string, updates: Partial<Entity>): Entity | null { const idx = entities.findIndex(e => e.id === id); if (idx === -1) return null; entities[idx] = { ...entities[idx], ...updates }; entities = [...entities]; notify('entities'); return entities[idx]; }
function deleteEntity(id: string): boolean { const len = entities.length; entities = entities.filter(e => e.id !== id); if (entities.length < len) { if (selectedEntityId === id && entities.length > 0) { selectedEntityId = entities[0].id; } notify('entities'); return true; } return false; }

// ─── Account Methods ───────────────────────────────────
function getAccountsByEntity(entityId: string): Account[] { return accounts.filter(a => a.entityId === entityId); }
function createAccount(data: Omit<Account, 'id'>): Account { const account: Account = { id: generateId(), ...data }; accounts = [...accounts, account]; notify('accounts'); return account; }
function updateAccount(id: string, updates: Partial<Account>): Account | null { const idx = accounts.findIndex(a => a.id === id); if (idx === -1) return null; accounts[idx] = { ...accounts[idx], ...updates }; accounts = [...accounts]; notify('accounts'); return accounts[idx]; }
function deleteAccount(id: string): boolean { const len = accounts.length; accounts = accounts.filter(a => a.id !== id); if (accounts.length < len) { notify('accounts'); return true; } return false; }

// ─── Journal Methods ───────────────────────────────────
function createJournal(data: Omit<JournalEntry, 'id'>): JournalEntry { const entry: JournalEntry = { id: generateId(), ...data }; journals = [...journals, entry]; notify('journals'); return entry; }
function postJournal(id: string): JournalEntry | null { const idx = journals.findIndex(j => j.id === id); if (idx === -1) return null; journals[idx] = { ...journals[idx], status: 'posted' }; journals = [...journals]; notify('journals'); return journals[idx]; }
function reverseJournal(id: string): JournalEntry | null { const idx = journals.findIndex(j => j.id === id); if (idx === -1) return null; journals[idx] = { ...journals[idx], status: 'reversed' }; journals = [...journals]; notify('journals'); return journals[idx]; }

// ─── Customer Methods ──────────────────────────────────
// ─── Period Methods ────────────────────────────────────
function updatePeriodStatus(id: string, status: FiscalPeriod['status']): FiscalPeriod | null { const idx = periods.findIndex(p => p.id === id); if (idx === -1) return null; periods[idx] = { ...periods[idx], status }; periods = [...periods]; notify('periods'); return periods[idx]; }

// ─── Customer Methods ──────────────────────────────────
function createCustomer(data: Omit<Customer, 'id'>): Customer { const c: Customer = { id: generateId(), ...data }; customers = [...customers, c]; notify('customers'); return c; }
function updateCustomer(id: string, updates: Partial<Customer>): Customer | null { const idx = customers.findIndex(c => c.id === id); if (idx === -1) return null; customers[idx] = { ...customers[idx], ...updates }; customers = [...customers]; notify('customers'); return customers[idx]; }

// ─── Invoice Methods ───────────────────────────────────
function createInvoice(data: Omit<Invoice, 'id'>): Invoice { const inv: Invoice = { id: generateId(), ...data }; invoices = [...invoices, inv]; notify('invoices'); return inv; }
function updateInvoiceStatus(id: string, status: Invoice['status']): Invoice | null { const idx = invoices.findIndex(i => i.id === id); if (idx === -1) return null; invoices[idx] = { ...invoices[idx], status }; if (status === 'paid') invoices[idx].amountPaid = invoices[idx].total; invoices = [...invoices]; notify('invoices'); return invoices[idx]; }

// ─── Credit Note Methods ───────────────────────────────
function createCreditNote(data: Omit<CreditNote, 'id'>): CreditNote { const cn: CreditNote = { id: generateId(), ...data }; creditNotes = [...creditNotes, cn]; notify('creditNotes'); return cn; }

// ─── Supplier Methods ──────────────────────────────────
function createSupplier(data: Omit<Supplier, 'id'>): Supplier { const s: Supplier = { id: generateId(), ...data }; suppliers = [...suppliers, s]; notify('suppliers'); return s; }
function updateSupplier(id: string, updates: Partial<Supplier>): Supplier | null { const idx = suppliers.findIndex(s => s.id === id); if (idx === -1) return null; suppliers[idx] = { ...suppliers[idx], ...updates }; suppliers = [...suppliers]; notify('suppliers'); return suppliers[idx]; }

// ─── Bill Methods ──────────────────────────────────────
function createBill(data: Omit<Bill, 'id'>): Bill { const bill: Bill = { id: generateId(), ...data }; bills = [...bills, bill]; notify('bills'); return bill; }
function updateBillStatus(id: string, status: Bill['status']): Bill | null { const idx = bills.findIndex(b => b.id === id); if (idx === -1) return null; bills[idx] = { ...bills[idx], status }; if (status === 'paid') bills[idx].amountPaid = bills[idx].total; bills = [...bills]; notify('bills'); return bills[idx]; }

// ─── Purchase Order Methods ────────────────────────────
function createPurchaseOrder(data: Omit<PurchaseOrder, 'id'>): PurchaseOrder { const po: PurchaseOrder = { id: generateId(), ...data }; purchaseOrders = [...purchaseOrders, po]; notify('purchaseOrders'); return po; }
function updatePurchaseOrderStatus(id: string, status: PurchaseOrder['status']): PurchaseOrder | null { const idx = purchaseOrders.findIndex(po => po.id === id); if (idx === -1) return null; purchaseOrders[idx] = { ...purchaseOrders[idx], status }; purchaseOrders = [...purchaseOrders]; notify('purchaseOrders'); return purchaseOrders[idx]; }

// ─── Bank Transaction Methods ──────────────────────────
function reconcileTransaction(id: string): BankTransaction | null { const idx = bankTransactions.findIndex(t => t.id === id); if (idx === -1) return null; bankTransactions[idx] = { ...bankTransactions[idx], status: 'reconciled' }; bankTransactions = [...bankTransactions]; notify('bankTransactions'); return bankTransactions[idx]; }
function excludeTransaction(id: string): BankTransaction | null { const idx = bankTransactions.findIndex(t => t.id === id); if (idx === -1) return null; bankTransactions[idx] = { ...bankTransactions[idx], status: 'excluded' }; bankTransactions = [...bankTransactions]; notify('bankTransactions'); return bankTransactions[idx]; }
function createTransfer(data: Omit<BankTransfer, 'id'>): BankTransfer { const tf: BankTransfer = { id: generateId(), ...data }; transfers = [...transfers, tf]; notify('transfers'); return tf; }

// ─── Reconciliation Rule Methods ───────────────────────
function createReconciliationRule(data: Omit<ReconciliationRule, 'id'>): ReconciliationRule { const r: ReconciliationRule = { id: generateId(), ...data }; reconciliationRules = [...reconciliationRules, r]; notify('reconciliationRules'); return r; }
function toggleReconciliationRule(id: string): ReconciliationRule | null { const idx = reconciliationRules.findIndex(r => r.id === id); if (idx === -1) return null; reconciliationRules[idx] = { ...reconciliationRules[idx], isActive: !reconciliationRules[idx].isActive }; reconciliationRules = [...reconciliationRules]; notify('reconciliationRules'); return reconciliationRules[idx]; }

// ─── Asset Methods ─────────────────────────────────────
function createAsset(data: Omit<Asset, 'id'>): Asset { const a: Asset = { id: generateId(), ...data }; assets = [...assets, a]; notify('assets'); return a; }
function updateAsset(id: string, updates: Partial<Asset>): Asset | null { const idx = assets.findIndex(a => a.id === id); if (idx === -1) return null; assets[idx] = { ...assets[idx], ...updates }; assets = [...assets]; notify('assets'); return assets[idx]; }
function runDepreciation(period: string): DepreciationSchedule[] { const projected = depreciationSchedules.filter(d => d.period === period && d.status === 'projected'); projected.forEach(d => { const idx = depreciationSchedules.findIndex(x => x.id === d.id); if (idx !== -1) depreciationSchedules[idx] = { ...d, status: 'posted' }; }); depreciationSchedules = [...depreciationSchedules]; notify('depreciation'); return projected; }
function verifyAsset(id: string, verifiedBy: string): AssetVerification | null { const idx = verifications.findIndex(v => v.id === id); if (idx === -1) return null; verifications[idx] = { ...verifications[idx], status: 'verified', verifiedBy, verifiedDate: new Date().toISOString().split('T')[0] }; verifications = [...verifications]; notify('verifications'); return verifications[idx]; }

// ─── Inventory Methods ─────────────────────────────────
function createInventoryItem(data: Omit<InventoryItem, 'id'>): InventoryItem { const item: InventoryItem = { id: generateId(), ...data }; inventory = [...inventory, item]; notify('inventory'); return item; }
function updateInventoryItem(id: string, updates: Partial<InventoryItem>): InventoryItem | null { const idx = inventory.findIndex(i => i.id === id); if (idx === -1) return null; inventory[idx] = { ...inventory[idx], ...updates }; inventory = [...inventory]; notify('inventory'); return inventory[idx]; }
function createMovement(data: Omit<InventoryMovement, 'id'>): InventoryMovement { const mv: InventoryMovement = { id: generateId(), ...data }; movements = [...movements, mv]; notify('movements'); const itemIdx = inventory.findIndex(i => i.id === data.itemId); if (itemIdx !== -1) { inventory[itemIdx] = { ...inventory[itemIdx], quantityOnHand: inventory[itemIdx].quantityOnHand + data.quantity }; inventory = [...inventory]; notify('inventory'); } return mv; }

// ─── Project Methods ───────────────────────────────────
function createProject(data: Omit<Project, 'id'>): Project { const p: Project = { id: generateId(), ...data }; projects = [...projects, p]; notify('projects'); return p; }
function updateProject(id: string, updates: Partial<Project>): Project | null { const idx = projects.findIndex(p => p.id === id); if (idx === -1) return null; projects[idx] = { ...projects[idx], ...updates }; projects = [...projects]; notify('projects'); return projects[idx]; }
function createTimeEntry(data: Omit<TimeEntry, 'id'>): TimeEntry { const te: TimeEntry = { id: generateId(), ...data }; timeEntries = [...timeEntries, te]; notify('timeEntries'); return te; }
function updateTimeEntryStatus(id: string, status: TimeEntry['status']): TimeEntry | null { const idx = timeEntries.findIndex(t => t.id === id); if (idx === -1) return null; timeEntries[idx] = { ...timeEntries[idx], status }; timeEntries = [...timeEntries]; notify('timeEntries'); return timeEntries[idx]; }

// ─── Approval Methods ──────────────────────────────────
function approveRequest(id: string, approverId: string, comments?: string): ApprovalRequest | null {
  const idx = approvals.findIndex(a => a.id === id); if (idx === -1) return null;
  const req = { ...approvals[idx] };
  const stepIdx = req.approvers.findIndex(s => s.approverId === approverId && s.status === 'pending');
  if (stepIdx !== -1) { req.approvers = [...req.approvers]; req.approvers[stepIdx] = { ...req.approvers[stepIdx], status: 'approved', decidedAt: new Date().toISOString(), comments }; }
  if (req.approvers.every(s => s.status === 'approved')) req.status = 'approved';
  req.currentStep = req.approvers.findIndex(s => s.status === 'pending');
  approvals[idx] = req; approvals = [...approvals]; notify('approvals'); return req;
}
function rejectRequest(id: string, approverId: string, comments?: string): ApprovalRequest | null {
  const idx = approvals.findIndex(a => a.id === id); if (idx === -1) return null;
  const req = { ...approvals[idx] };
  const stepIdx = req.approvers.findIndex(s => s.approverId === approverId && s.status === 'pending');
  if (stepIdx !== -1) { req.approvers = [...req.approvers]; req.approvers[stepIdx] = { ...req.approvers[stepIdx], status: 'rejected', decidedAt: new Date().toISOString(), comments }; }
  req.status = 'rejected'; approvals[idx] = req; approvals = [...approvals]; notify('approvals'); return req;
}
function createApprovalRule(data: Omit<ApprovalRule, 'id'>): ApprovalRule { const r: ApprovalRule = { id: generateId(), ...data }; approvalRules = [...approvalRules, r]; notify('approvalRules'); return r; }
function toggleApprovalRule(id: string): ApprovalRule | null { const idx = approvalRules.findIndex(r => r.id === id); if (idx === -1) return null; approvalRules[idx] = { ...approvalRules[idx], isActive: !approvalRules[idx].isActive }; approvalRules = [...approvalRules]; notify('approvalRules'); return approvalRules[idx]; }

// ─── Intercompany Methods ──────────────────────────────
function createIntercompanyTxn(data: Omit<IntercompanyTransaction, 'id'>): IntercompanyTransaction { const ic: IntercompanyTransaction = { id: generateId(), ...data }; intercompanyTxns = [...intercompanyTxns, ic]; notify('intercompany'); return ic; }
function confirmIntercompanyTxn(id: string): IntercompanyTransaction | null { const idx = intercompanyTxns.findIndex(t => t.id === id); if (idx === -1) return null; intercompanyTxns[idx] = { ...intercompanyTxns[idx], status: 'confirmed' }; intercompanyTxns = [...intercompanyTxns]; notify('intercompany'); return intercompanyTxns[idx]; }
function eliminateIntercompanyTxn(id: string): IntercompanyTransaction | null { const idx = intercompanyTxns.findIndex(t => t.id === id); if (idx === -1) return null; intercompanyTxns[idx] = { ...intercompanyTxns[idx], status: 'eliminated' }; intercompanyTxns = [...intercompanyTxns]; notify('intercompany'); return intercompanyTxns[idx]; }

// ─── Close Task Methods ────────────────────────────────
function updateCloseTaskStatus(id: string, status: GroupCloseTask['status']): GroupCloseTask | null { const idx = closeTasks.findIndex(t => t.id === id); if (idx === -1) return null; closeTasks[idx] = { ...closeTasks[idx], status }; closeTasks = [...closeTasks]; notify('closeTasks'); return closeTasks[idx]; }

// ─── Document Methods ──────────────────────────────────
function createDocument(data: Omit<Document, 'id'>): Document { const doc: Document = { id: generateId(), ...data }; documents = [...documents, doc]; notify('documents'); return doc; }
function deleteDocument(id: string): boolean { const len = documents.length; documents = documents.filter(d => d.id !== id); if (documents.length < len) { notify('documents'); return true; } return false; }

// ─── Notification Methods ──────────────────────────────
function markNotificationRead(id: string): boolean { const idx = notifications.findIndex(n => n.id === id); if (idx === -1) return false; notifications[idx] = { ...notifications[idx], isRead: true }; notifications = [...notifications]; notify('notifications'); return true; }
function markAllNotificationsRead(): void { notifications = notifications.map(n => ({ ...n, isRead: true })); notify('notifications'); }

// ─── Delete Methods (for edit/delete dialogs) ──────────
function deleteCustomer(id: string): boolean { const len = customers.length; customers = customers.filter(c => c.id !== id); if (customers.length < len) { notify('customers'); return true; } return false; }
function deleteSupplier(id: string): boolean { const len = suppliers.length; suppliers = suppliers.filter(s => s.id !== id); if (suppliers.length < len) { notify('suppliers'); return true; } return false; }
function deleteInvoice(id: string): boolean { const len = invoices.length; invoices = invoices.filter(i => i.id !== id); if (invoices.length < len) { notify('invoices'); return true; } return false; }
function updateInvoice(id: string, updates: Partial<Invoice>): Invoice | null { const idx = invoices.findIndex(i => i.id === id); if (idx === -1) return null; invoices[idx] = { ...invoices[idx], ...updates }; invoices = [...invoices]; notify('invoices'); return invoices[idx]; }
function deleteBill(id: string): boolean { const len = bills.length; bills = bills.filter(b => b.id !== id); if (bills.length < len) { notify('bills'); return true; } return false; }
function updateBill(id: string, updates: Partial<Bill>): Bill | null { const idx = bills.findIndex(b => b.id === id); if (idx === -1) return null; bills[idx] = { ...bills[idx], ...updates }; bills = [...bills]; notify('bills'); return bills[idx]; }
function deleteAsset(id: string): boolean { const len = assets.length; assets = assets.filter(a => a.id !== id); if (assets.length < len) { notify('assets'); return true; } return false; }
function deleteInventoryItem(id: string): boolean { const len = inventory.length; inventory = inventory.filter(i => i.id !== id); if (inventory.length < len) { notify('inventory'); return true; } return false; }
function deleteProject(id: string): boolean { const len = projects.length; projects = projects.filter(p => p.id !== id); if (projects.length < len) { notify('projects'); return true; } return false; }
function deletePurchaseOrder(id: string): boolean { const len = purchaseOrders.length; purchaseOrders = purchaseOrders.filter(p => p.id !== id); if (purchaseOrders.length < len) { notify('purchaseOrders'); return true; } return false; }

// ─── Quote Methods ─────────────────────────────────────
function createQuote(data: Omit<Quote, 'id'>): Quote { const q: Quote = { id: generateId(), ...data }; quotes = [...quotes, q]; notify('quotes'); return q; }
function updateQuote(id: string, updates: Partial<Quote>): Quote | null { const idx = quotes.findIndex(q => q.id === id); if (idx === -1) return null; quotes[idx] = { ...quotes[idx], ...updates }; quotes = [...quotes]; notify('quotes'); return quotes[idx]; }
function deleteQuote(id: string): boolean { const len = quotes.length; quotes = quotes.filter(q => q.id !== id); if (quotes.length < len) { notify('quotes'); return true; } return false; }
function convertQuoteToOrder(quoteId: string): SalesOrder | null {
  const q = quotes.find(q => q.id === quoteId); if (!q) return null;
  const so: SalesOrder = { id: generateId(), entityId: q.entityId, number: `SO-${String(salesOrders.length + 1).padStart(3, '0')}`, quoteId, customerId: q.customerId, customerName: q.customerName, date: new Date().toISOString().split('T')[0], status: 'draft', subtotal: q.subtotal, tax: q.tax, total: q.total, currency: q.currency, lines: [...q.lines] };
  salesOrders = [...salesOrders, so]; notify('salesOrders');
  const qIdx = quotes.findIndex(x => x.id === quoteId); if (qIdx !== -1) { quotes[qIdx] = { ...quotes[qIdx], status: 'converted', convertedToOrderId: so.id }; quotes = [...quotes]; notify('quotes'); }
  return so;
}

// ─── Sales Order Methods ───────────────────────────────
function createSalesOrder(data: Omit<SalesOrder, 'id'>): SalesOrder { const so: SalesOrder = { id: generateId(), ...data }; salesOrders = [...salesOrders, so]; notify('salesOrders'); return so; }
function updateSalesOrder(id: string, updates: Partial<SalesOrder>): SalesOrder | null { const idx = salesOrders.findIndex(so => so.id === id); if (idx === -1) return null; salesOrders[idx] = { ...salesOrders[idx], ...updates }; salesOrders = [...salesOrders]; notify('salesOrders'); return salesOrders[idx]; }
function convertOrderToInvoice(orderId: string): Invoice | null {
  const so = salesOrders.find(s => s.id === orderId); if (!so) return null;
  const inv: Invoice = { id: generateId(), entityId: so.entityId, number: `INV-${String(invoices.length + 1).padStart(3, '0')}`, customerId: so.customerId, customerName: so.customerName, date: new Date().toISOString().split('T')[0], dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0], status: 'draft', subtotal: so.subtotal, tax: so.tax, total: so.total, amountPaid: 0, currency: so.currency, lines: [...so.lines] };
  invoices = [...invoices, inv]; notify('invoices');
  const soIdx = salesOrders.findIndex(x => x.id === orderId); if (soIdx !== -1) { salesOrders[soIdx] = { ...salesOrders[soIdx], status: 'invoiced', convertedToInvoiceId: inv.id }; salesOrders = [...salesOrders]; notify('salesOrders'); }
  return inv;
}

// ─── Recurring Schedule Methods ────────────────────────
function createRecurringSchedule(data: Omit<RecurringSchedule, 'id'>): RecurringSchedule { const rs: RecurringSchedule = { id: generateId(), ...data }; recurringSchedules = [...recurringSchedules, rs]; notify('recurringSchedules'); return rs; }
function updateRecurringSchedule(id: string, updates: Partial<RecurringSchedule>): RecurringSchedule | null { const idx = recurringSchedules.findIndex(r => r.id === id); if (idx === -1) return null; recurringSchedules[idx] = { ...recurringSchedules[idx], ...updates }; recurringSchedules = [...recurringSchedules]; notify('recurringSchedules'); return recurringSchedules[idx]; }
function deleteRecurringSchedule(id: string): boolean { const len = recurringSchedules.length; recurringSchedules = recurringSchedules.filter(r => r.id !== id); if (recurringSchedules.length < len) { notify('recurringSchedules'); return true; } return false; }
function toggleRecurringSchedule(id: string): RecurringSchedule | null { const idx = recurringSchedules.findIndex(r => r.id === id); if (idx === -1) return null; recurringSchedules[idx] = { ...recurringSchedules[idx], status: recurringSchedules[idx].status === 'active' ? 'paused' : 'active' }; recurringSchedules = [...recurringSchedules]; notify('recurringSchedules'); return recurringSchedules[idx]; }

// ─── Cash Forecast Methods ─────────────────────────────
function getCashForecasts(entityId: string): CashForecast[] { return cashForecasts.filter(cf => cf.entityId === entityId); }

// ─── Collaboration Methods ─────────────────────────────
function createCollaborationInvite(data: Omit<CollaborationInvite, 'id'>): CollaborationInvite { const ci: CollaborationInvite = { id: generateId(), ...data }; collaborationInvites = [...collaborationInvites, ci]; notify('collaborationInvites'); return ci; }
function updateCollaborationInvite(id: string, updates: Partial<CollaborationInvite>): CollaborationInvite | null { const idx = collaborationInvites.findIndex(c => c.id === id); if (idx === -1) return null; collaborationInvites[idx] = { ...collaborationInvites[idx], ...updates }; collaborationInvites = [...collaborationInvites]; notify('collaborationInvites'); return collaborationInvites[idx]; }
function revokeCollaborationInvite(id: string): CollaborationInvite | null { return updateCollaborationInvite(id, { status: 'revoked' }); }

// ─── Bank Transaction Matching ─────────────────────────
function matchBankTransaction(bankTxnId: string, matchedTxnId: string): BankTransaction | null { const idx = bankTransactions.findIndex(t => t.id === bankTxnId); if (idx === -1) return null; bankTransactions[idx] = { ...bankTransactions[idx], status: 'matched', matchedTransactionId: matchedTxnId }; bankTransactions = [...bankTransactions]; notify('bankTransactions'); return bankTransactions[idx]; }

// ─── Dashboard Computed ────────────────────────────────
function getDashboardMetrics(): DashboardMetrics {
  const entityInvoices = invoices.filter(i => i.entityId === selectedEntityId);
  const entityBills = bills.filter(b => b.entityId === selectedEntityId);
  const entityBankAccounts = bankAccounts.filter(ba => ba.entityId === selectedEntityId);
  return {
    totalRevenue: entityInvoices.reduce((sum, i) => sum + i.total, 0),
    totalExpenses: entityBills.reduce((sum, b) => sum + b.total, 0),
    netIncome: entityInvoices.reduce((sum, i) => sum + i.total, 0) - entityBills.reduce((sum, b) => sum + b.total, 0),
    cashBalance: entityBankAccounts.reduce((sum, ba) => sum + ba.balance, 0),
    accountsReceivable: entityInvoices.filter(i => ['sent', 'overdue'].includes(i.status)).reduce((sum, i) => sum + (i.total - i.amountPaid), 0),
    accountsPayable: entityBills.filter(b => !['paid', 'void'].includes(b.status)).reduce((sum, b) => sum + (b.total - b.amountPaid), 0),
    pendingApprovals: approvals.filter(a => a.status === 'pending' && a.entityId === selectedEntityId).length,
    overdueInvoices: entityInvoices.filter(i => i.status === 'overdue').length,
    revenueGrowth: 12.5,
    expenseGrowth: -3.2,
  };
}

function getCashFlowData(): CashFlowDataPoint[] {
  return [
    { month: 'Oct', inflows: 95000, outflows: 72000, net: 23000 },
    { month: 'Nov', inflows: 110000, outflows: 85000, net: 25000 },
    { month: 'Dec', inflows: 130000, outflows: 98000, net: 32000 },
    { month: 'Jan', inflows: 105000, outflows: 78000, net: 27000 },
    { month: 'Feb', inflows: 120000, outflows: 82000, net: 38000 },
    { month: 'Mar', inflows: 141350, outflows: 74580, net: 66770 },
  ];
}

function getRevenueByEntity(): RevenueByEntity[] {
  return [
    { entity: 'Acme US', revenue: 890000, color: '#456E92' },
    { entity: 'Acme UK', revenue: 456000, color: '#7AA2C0' },
    { entity: 'Acme EU', revenue: 312000, color: '#5F966C' },
  ];
}

function generateReport(type: string): ReportData {
  if (type === 'profit_loss') {
    return {
      id: generateId(), reportName: 'Profit & Loss', period: 'March 2026', generatedAt: new Date().toISOString(),
      sections: [
        { title: 'Revenue', rows: [{ accountCode: '4000', label: 'Sales Revenue', amount: 890000 }, { accountCode: '4100', label: 'Service Revenue', amount: 234000 }, { label: 'Total Revenue', amount: 1124000, isSubtotal: true }], total: 1124000 },
        { title: 'Cost of Sales', rows: [{ accountCode: '5000', label: 'Cost of Goods Sold', amount: -445000 }, { label: 'Gross Profit', amount: 679000, isSubtotal: true }], total: -445000 },
        { title: 'Operating Expenses', rows: [{ accountCode: '5100', label: 'Operating Expenses', amount: -178000 }, { accountCode: '5200', label: 'Payroll', amount: -312000 }, { label: 'Total Operating Expenses', amount: -490000, isSubtotal: true }], total: -490000 },
        { title: 'Net Income', rows: [{ label: 'Net Income', amount: 189000, isSubtotal: true }], total: 189000 },
      ],
    };
  }
  if (type === 'balance_sheet') {
    return {
      id: generateId(), reportName: 'Balance Sheet', period: 'March 2026', generatedAt: new Date().toISOString(),
      sections: [
        { title: 'Assets', rows: [{ accountCode: '1000', label: 'Cash', amount: 245000 }, { accountCode: '1100', label: 'Accounts Receivable', amount: 128500 }, { accountCode: '1200', label: 'Inventory', amount: 89000 }, { accountCode: '1500', label: 'Fixed Assets', amount: 350000 }, { label: 'Total Assets', amount: 812500, isSubtotal: true }], total: 812500 },
        { title: 'Liabilities', rows: [{ accountCode: '2000', label: 'Accounts Payable', amount: 67800 }, { accountCode: '2100', label: 'Accrued Expenses', amount: 23400 }, { label: 'Total Liabilities', amount: 91200, isSubtotal: true }], total: 91200 },
        { title: 'Equity', rows: [{ accountCode: '3000', label: 'Retained Earnings', amount: 412000 }, { label: 'Current Period Earnings', amount: 309300 }, { label: 'Total Equity', amount: 721300, isSubtotal: true }], total: 721300 },
      ],
    };
  }
  if (type === 'trial_balance') {
    const entityAccounts = accounts.filter(a => a.entityId === selectedEntityId);
    return {
      id: generateId(), reportName: 'Trial Balance', period: 'March 2026', generatedAt: new Date().toISOString(),
      sections: [{
        title: 'Trial Balance',
        rows: entityAccounts.map(a => ({ accountCode: a.code, label: a.name, amount: a.balance })),
        total: entityAccounts.reduce((s, a) => s + a.balance, 0),
      }],
    };
  }
  // cash_flow
  return {
    id: generateId(), reportName: 'Cash Flow Statement', period: 'March 2026', generatedAt: new Date().toISOString(),
    sections: [
      { title: 'Operating Activities', rows: [{ label: 'Net Income', amount: 189000 }, { label: 'Depreciation', amount: 5000 }, { label: 'Changes in Receivables', amount: -15000 }, { label: 'Changes in Payables', amount: 8000 }, { label: 'Net Operating Cash', amount: 187000, isSubtotal: true }], total: 187000 },
      { title: 'Investing Activities', rows: [{ label: 'Capital Expenditures', amount: -25000 }, { label: 'Net Investing Cash', amount: -25000, isSubtotal: true }], total: -25000 },
      { title: 'Financing Activities', rows: [{ label: 'Loan Proceeds', amount: 0 }, { label: 'Dividends Paid', amount: -30000 }, { label: 'Net Financing Cash', amount: -30000, isSubtotal: true }], total: -30000 },
    ],
  };
}

// ─── Public API ────────────────────────────────────────
export const appStore = {
  // Auth
  get currentUser() { return currentUser; },
  get currentTenant() { return currentTenant; },
  get selectedEntityId() { return selectedEntityId; },
  get selectedEntity() { return entities.find(e => e.id === selectedEntityId)!; },
  login, logout, setSelectedEntity,

  // Entities (Clients)
  get entities() { return entities; },
  createEntity, updateEntity, deleteEntity,

  // Accounts
  get accounts() { return accounts; },
  getAccountsByEntity, createAccount, updateAccount, deleteAccount,

  // Journals
  get journals() { return journals; },
  createJournal, postJournal, reverseJournal,

  // Periods
  get periods() { return periods; },
  updatePeriodStatus,

  // Customers
  get customers() { return customers; },
  createCustomer, updateCustomer, deleteCustomer,

  // Invoices
  get invoices() { return invoices; },
  createInvoice, updateInvoice, updateInvoiceStatus, deleteInvoice,

  // Credit Notes
  get creditNotes() { return creditNotes; },
  createCreditNote,

  // Suppliers
  get suppliers() { return suppliers; },
  createSupplier, updateSupplier, deleteSupplier,

  // Bills
  get bills() { return bills; },
  createBill, updateBill, updateBillStatus, deleteBill,

  // Purchase Orders
  get purchaseOrders() { return purchaseOrders; },
  createPurchaseOrder, updatePurchaseOrderStatus, deletePurchaseOrder,

  // Bank
  get bankAccounts() { return bankAccounts; },
  get bankTransactions() { return bankTransactions; },
  reconcileTransaction, excludeTransaction,
  get reconciliationRules() { return reconciliationRules; },
  createReconciliationRule, toggleReconciliationRule,
  get transfers() { return transfers; },
  createTransfer,

  // Assets
  get assets() { return assets; },
  createAsset, updateAsset, deleteAsset,
  get depreciationSchedules() { return depreciationSchedules; },
  runDepreciation,
  get verifications() { return verifications; },
  verifyAsset,

  // Inventory
  get inventory() { return inventory; },
  createInventoryItem, updateInventoryItem, deleteInventoryItem,
  get movements() { return movements; },
  createMovement,

  // Projects
  get projects() { return projects; },
  createProject, updateProject, deleteProject,
  get timeEntries() { return timeEntries; },
  createTimeEntry, updateTimeEntryStatus,
  get milestones() { return milestones; },

  // Approvals
  get approvals() { return approvals; },
  approveRequest, rejectRequest,
  get approvalRules() { return approvalRules; },
  createApprovalRule, toggleApprovalRule,

  // Intercompany
  get intercompanyTxns() { return intercompanyTxns; },
  createIntercompanyTxn, confirmIntercompanyTxn, eliminateIntercompanyTxn,

  // Close Tasks
  get closeTasks() { return closeTasks; },
  updateCloseTaskStatus,

  // Documents
  get documents() { return documents; },
  createDocument, deleteDocument,

  // Notifications
  get notifications() { return notifications; },
  get unreadNotificationCount() { return notifications.filter(n => !n.isRead).length; },
  markNotificationRead, markAllNotificationsRead,

  // Dashboard
  getDashboardMetrics, getCashFlowData, getRevenueByEntity,

  // Reports
  generateReport,

  // Quotes
  get quotes() { return quotes; },
  createQuote, updateQuote, deleteQuote, convertQuoteToOrder,

  // Sales Orders
  get salesOrders() { return salesOrders; },
  createSalesOrder, updateSalesOrder, convertOrderToInvoice,

  // Recurring Schedules
  get recurringSchedules() { return recurringSchedules; },
  createRecurringSchedule, updateRecurringSchedule, deleteRecurringSchedule, toggleRecurringSchedule,

  // Cash Forecasts
  get cashForecasts() { return cashForecasts; },
  getCashForecasts,

  // Collaboration
  get collaborationInvites() { return collaborationInvites; },
  createCollaborationInvite, updateCollaborationInvite, revokeCollaborationInvite,

  // Bank matching
  matchBankTransaction,

  // Pub/sub
  subscribe(slice: Slice, listener: Listener): () => void {
    ensureSlice(slice);
    subscribers[slice].add(listener);
    return () => subscribers[slice].delete(listener);
  },
};

export type { Slice };
