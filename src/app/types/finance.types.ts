// ─── Identity & Auth ───────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  displayName: string;
  tenantId: string;
  roles: string[];
  roleIds: number[];
  avatarUrl?: string;
}

export interface Tenant {
  id: string;
  name: string;
  baseCurrency: string;
}

export interface Entity {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  currency: string;
  parentEntityId?: string;
  isActive: boolean;
}

// ─── Permissions & Navigation ──────────────────────────
export interface Permission {
  id: string;
  key: string;
  description: string;
  module: string;
}

export interface NavigationItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  section: string;
  parentId?: string;
  order: number;
  requiredPermission?: string;
  badge?: string | number;
  children?: NavigationItem[];
}

// ─── General Ledger ────────────────────────────────────
export type AccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';

export interface Account {
  id: string;
  entityId: string;
  code: string;
  name: string;
  type: AccountType;
  parentId?: string;
  currency: string;
  isActive: boolean;
  balance: number;
  description?: string;
}

export interface JournalEntry {
  id: string;
  entityId: string;
  number: string;
  date: string;
  description: string;
  status: 'draft' | 'posted' | 'reversed';
  lines: JournalLine[];
  createdBy: string;
  createdAt: string;
  approvedBy?: string;
  attachments?: string[];
  isRecurring?: boolean;
  dimensions?: Dimensions;
}

export interface JournalLine {
  id: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  description?: string;
  dimensions?: Dimensions;
}

export interface Dimensions {
  department?: string;
  costCenter?: string;
  project?: string;
  entity?: string;
}

export interface FiscalPeriod {
  id: string;
  entityId: string;
  name: string;
  startDate: string;
  endDate: string;
  status: 'open' | 'closed' | 'locked';
  year: number;
}

// ─── Accounts Receivable ───────────────────────────────
export interface Customer {
  id: string;
  entityId: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  currency: string;
  creditLimit: number;
  outstandingBalance: number;
  isActive: boolean;
  riskScore?: 'low' | 'medium' | 'high';
  paymentTerms: number;
}

export interface Invoice {
  id: string;
  entityId: string;
  number: string;
  customerId: string;
  customerName: string;
  date: string;
  dueDate: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'void';
  subtotal: number;
  tax: number;
  total: number;
  amountPaid: number;
  currency: string;
  lines: InvoiceLine[];
  isRecurring?: boolean;
}

export interface InvoiceLine {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  amount: number;
  accountId: string;
}

export interface CreditNote {
  id: string;
  entityId: string;
  number: string;
  invoiceId: string;
  customerId: string;
  customerName: string;
  date: string;
  amount: number;
  reason: string;
  status: 'draft' | 'applied' | 'void';
}

// ─── Accounts Payable ──────────────────────────────────
export interface Supplier {
  id: string;
  entityId: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  currency: string;
  outstandingBalance: number;
  isActive: boolean;
  paymentTerms: number;
}

export interface Bill {
  id: string;
  entityId: string;
  number: string;
  supplierId: string;
  supplierName: string;
  date: string;
  dueDate: string;
  status: 'draft' | 'awaiting_approval' | 'approved' | 'paid' | 'overdue' | 'void';
  subtotal: number;
  tax: number;
  total: number;
  amountPaid: number;
  currency: string;
  lines: BillLine[];
  purchaseOrderId?: string;
  matchStatus?: 'unmatched' | 'partial' | 'matched';
}

export interface BillLine {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  amount: number;
  accountId: string;
}

export interface PurchaseOrder {
  id: string;
  entityId: string;
  number: string;
  supplierId: string;
  supplierName: string;
  date: string;
  status: 'draft' | 'sent' | 'partial' | 'received' | 'cancelled';
  total: number;
  currency: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
}

// ─── Banking & Treasury ────────────────────────────────
export interface BankAccount {
  id: string;
  entityId: string;
  name: string;
  accountNumber: string;
  bankName: string;
  currency: string;
  balance: number;
  isActive: boolean;
  lastSyncDate?: string;
}

export interface BankTransaction {
  id: string;
  bankAccountId: string;
  date: string;
  description: string;
  amount: number;
  type: 'credit' | 'debit';
  status: 'unreconciled' | 'matched' | 'reconciled' | 'excluded';
  matchedTransactionId?: string;
  category?: string;
  reference?: string;
}

export interface ReconciliationRule {
  id: string;
  entityId: string;
  name: string;
  conditions: string;
  accountId: string;
  isActive: boolean;
  priority: number;
  matchCount: number;
}

export interface BankTransfer {
  id: string;
  entityId: string;
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  date: string;
  reference: string;
  status: 'pending' | 'completed';
}

// ─── Fixed Assets ──────────────────────────────────────
export interface Asset {
  id: string;
  entityId: string;
  name: string;
  code: string;
  category: string;
  purchaseDate: string;
  purchaseCost: number;
  currentValue: number;
  accumulatedDepreciation: number;
  depreciationMethod: 'straight_line' | 'declining_balance' | 'units_of_production';
  usefulLife: number;
  status: 'active' | 'disposed' | 'impaired';
  location?: string;
  barcode?: string;
}

export interface DepreciationSchedule {
  id: string;
  assetId: string;
  assetName: string;
  period: string;
  openingValue: number;
  depreciationAmount: number;
  closingValue: number;
  status: 'projected' | 'posted';
}

export interface AssetVerification {
  id: string;
  entityId: string;
  assetId: string;
  assetName: string;
  scheduledDate: string;
  verifiedDate?: string;
  verifiedBy?: string;
  status: 'pending' | 'verified' | 'discrepancy';
  notes?: string;
  location: string;
}

// ─── Inventory ─────────────────────────────────────────
export interface InventoryItem {
  id: string;
  entityId: string;
  sku: string;
  name: string;
  description?: string;
  category: string;
  costingMethod: 'fifo' | 'weighted_average' | 'standard';
  unitCost: number;
  sellingPrice: number;
  quantityOnHand: number;
  reorderPoint: number;
  reorderQuantity: number;
  location: string;
  isActive: boolean;
  batchTracking?: boolean;
  serialTracking?: boolean;
}

export interface InventoryMovement {
  id: string;
  itemId: string;
  itemName: string;
  date: string;
  type: 'receipt' | 'issue' | 'transfer' | 'adjustment';
  quantity: number;
  unitCost: number;
  reference?: string;
  fromLocation?: string;
  toLocation?: string;
}

// ─── Projects & Job Costing ────────────────────────────
export interface Project {
  id: string;
  entityId: string;
  name: string;
  code: string;
  clientName: string;
  status: 'active' | 'completed' | 'on_hold' | 'cancelled';
  startDate: string;
  endDate?: string;
  budget: number;
  actualCost: number;
  revenue: number;
  profitMargin: number;
  completionPercentage: number;
}

export interface TimeEntry {
  id: string;
  projectId: string;
  projectName: string;
  userId: string;
  userName: string;
  date: string;
  hours: number;
  description: string;
  billable: boolean;
  rate: number;
  status: 'draft' | 'submitted' | 'approved';
}

export interface ProjectMilestone {
  id: string;
  projectId: string;
  name: string;
  dueDate: string;
  amount: number;
  status: 'pending' | 'invoiced' | 'paid';
  completionPercentage: number;
}

// ─── Approvals ─────────────────────────────────────────
export interface ApprovalRequest {
  id: string;
  entityId: string;
  type: 'bill' | 'journal' | 'purchase_order' | 'expense' | 'asset_revaluation';
  referenceId: string;
  referenceNumber: string;
  description: string;
  amount: number;
  currency: string;
  requestedBy: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  approvers: ApprovalStep[];
  currentStep: number;
}

export interface ApprovalStep {
  id: string;
  approverName: string;
  approverId: string;
  status: 'pending' | 'approved' | 'rejected';
  decidedAt?: string;
  comments?: string;
}

export interface ApprovalRule {
  id: string;
  entityId: string;
  name: string;
  module: string;
  condition: string;
  minAmount: number;
  maxAmount: number | null;
  approvers: string[];
  isActive: boolean;
  priority: number;
}

// ─── Consolidation ─────────────────────────────────────
export interface Consolidation {
  id: string;
  tenantId: string;
  name: string;
  period: string;
  status: 'draft' | 'in_progress' | 'completed';
  entities: string[];
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
}

export interface IntercompanyTransaction {
  id: string;
  tenantId: string;
  fromEntityId: string;
  fromEntityName: string;
  toEntityId: string;
  toEntityName: string;
  date: string;
  description: string;
  amount: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'eliminated';
  type: 'recharge' | 'loan' | 'dividend' | 'service';
}

export interface GroupCloseTask {
  id: string;
  tenantId: string;
  period: string;
  entityId: string;
  entityName: string;
  taskName: string;
  assignee: string;
  dueDate: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'blocked';
  priority: 'high' | 'medium' | 'low';
  notes?: string;
}

// ─── Reporting ─────────────────────────────────────────
export interface ReportDefinition {
  id: string;
  name: string;
  type: 'profit_loss' | 'balance_sheet' | 'cash_flow' | 'trial_balance' | 'custom';
  description: string;
  lastGenerated?: string;
}

export interface ReportData {
  id: string;
  reportName: string;
  period: string;
  generatedAt: string;
  sections: ReportSection[];
}

export interface ReportSection {
  title: string;
  rows: ReportRow[];
  total: number;
}

export interface ReportRow {
  accountCode?: string;
  label: string;
  amount: number;
  isSubtotal?: boolean;
  indent?: number;
}

// ─── Documents ─────────────────────────────────────────
export interface Document {
  id: string;
  entityId: string;
  name: string;
  type: 'invoice' | 'receipt' | 'contract' | 'report' | 'other';
  size: number;
  uploadedBy: string;
  uploadedAt: string;
  tags: string[];
  linkedTo?: string;
  linkedType?: string;
}

// ─── App Notification ──────────────────────────────────
export interface AppNotification {
  id: string;
  type: 'approval' | 'alert' | 'info' | 'system';
  title: string;
  message: string;
  isRead: boolean;
  timestamp: string;
  actionUrl?: string;
  entityId?: string;
}

// ─── Dashboard ─────────────────────────────────────────
export interface DashboardMetrics {
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
  cashBalance: number;
  accountsReceivable: number;
  accountsPayable: number;
  pendingApprovals: number;
  overdueInvoices: number;
  revenueGrowth: number;
  expenseGrowth: number;
}

export interface CashFlowDataPoint {
  month: string;
  inflows: number;
  outflows: number;
  net: number;
}

export interface RevenueByEntity {
  entity: string;
  revenue: number;
  color: string;
}

// ─── AI Copilot ────────────────────────────────────────
export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestions?: CopilotSuggestion[];
}

export interface CopilotSuggestion {
  id: string;
  label: string;
  action: string;
  type: 'navigate' | 'explain' | 'action';
}

// ─── Quotes & Sales Orders ─────────────────────────────
export interface Quote {
  id: string;
  entityId: string;
  number: string;
  customerId: string;
  customerName: string;
  date: string;
  expiryDate: string;
  status: 'draft' | 'sent' | 'accepted' | 'declined' | 'expired' | 'converted';
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  lines: InvoiceLine[];
  convertedToOrderId?: string;
  notes?: string;
}

export interface SalesOrder {
  id: string;
  entityId: string;
  number: string;
  quoteId?: string;
  customerId: string;
  customerName: string;
  date: string;
  status: 'draft' | 'confirmed' | 'fulfilled' | 'invoiced' | 'cancelled';
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  lines: InvoiceLine[];
  convertedToInvoiceId?: string;
}

// ─── Recurring Schedules ───────────────────────────────
export interface RecurringSchedule {
  id: string;
  entityId: string;
  type: 'journal' | 'invoice';
  name: string;
  templateDescription: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  startDate: string;
  endDate?: string;
  nextRunDate: string;
  lastRunDate?: string;
  amount: number;
  currency: string;
  status: 'active' | 'paused' | 'completed';
  runCount: number;
  templateData: Record<string, unknown>;
}

// ─── Cash Forecasting ──────────────────────────────────
export interface CashForecast {
  id: string;
  entityId: string;
  name: string;
  period: string;
  openingBalance: number;
  projectedInflows: number;
  projectedOutflows: number;
  closingBalance: number;
  confidence: 'high' | 'medium' | 'low';
}

// ─── Collaboration Portal ──────────────────────────────
export interface CollaborationInvite {
  id: string;
  entityId: string;
  clientName: string;
  clientEmail: string;
  status: 'pending' | 'active' | 'revoked';
  accessLevel: 'view_invoices' | 'view_statements' | 'full_portal';
  invitedAt: string;
  lastAccessedAt?: string;
  expiresAt?: string;
}