import { useState } from 'react';
import { Receipt, Plus, Search, ArrowUpRight, Users, AlertTriangle, Loader2, Send, Pencil, Trash2, FileText, ClipboardList, RefreshCw, ArrowRight, Play, Pause, Calendar } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Switch } from '../ui/switch';
import { useAppStore } from '../../hooks/useAppStore';
import { FormDialog } from '../shared/FormDialog';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { toast } from 'sonner';
import type { Customer, Quote, SalesOrder, RecurringSchedule } from '../../types/finance.types';

export function SalesPage() {
  const { invoices, customers, creditNotes, quotes, salesOrders, recurringSchedules, selectedEntityId, selectedEntity, actions } = useAppStore('invoices', 'customers', 'creditNotes', 'quotes', 'salesOrders', 'recurringSchedules', 'entities');
  const [searchTerm, setSearchTerm] = useState('');
  const [showInvoice, setShowInvoice] = useState(false);
  const [showCustomer, setShowCustomer] = useState(false);
  const [showCreditNote, setShowCreditNote] = useState(false);
  const [showQuote, setShowQuote] = useState(false);
  const [showOrder, setShowOrder] = useState(false);
  const [showRecurring, setShowRecurring] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [invForm, setInvForm] = useState({ customerId: '', description: '', quantity: '1', unitPrice: '', taxRate: '10' });
  const [custForm, setCustForm] = useState({ name: '', email: '', phone: '', creditLimit: '', paymentTerms: '30' });
  const [cnForm, setCnForm] = useState({ invoiceId: '', amount: '', reason: '' });
  const [quoteForm, setQuoteForm] = useState({ customerId: '', description: '', quantity: '1', unitPrice: '', taxRate: '10', notes: '', expiryDays: '30' });
  const [recurringForm, setRecurringForm] = useState({ name: '', type: 'invoice' as 'journal' | 'invoice', templateDescription: '', frequency: 'monthly' as RecurringSchedule['frequency'], amount: '', customerId: '' });
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'invoice' | 'customer' | 'recurring'; id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const entityInvoices = invoices.filter(i => i.entityId === selectedEntityId);
  const entityCustomers = customers.filter(c => c.entityId === selectedEntityId);
  const entityCreditNotes = creditNotes.filter(cn => cn.entityId === selectedEntityId);
  const entityQuotes = quotes.filter(q => q.entityId === selectedEntityId);
  const entityOrders = salesOrders.filter(so => so.entityId === selectedEntityId);
  const entityRecurring = recurringSchedules.filter(r => r.entityId === selectedEntityId);
  const filteredInvoices = entityInvoices.filter(i => i.number.toLowerCase().includes(searchTerm.toLowerCase()) || i.customerName.toLowerCase().includes(searchTerm.toLowerCase()));

  const totalOutstanding = entityInvoices.filter(i => ['sent', 'overdue'].includes(i.status)).reduce((s, i) => s + (i.total - i.amountPaid), 0);
  const totalOverdue = entityInvoices.filter(i => i.status === 'overdue').reduce((s, i) => s + i.total, 0);
  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedEntity?.currency || 'USD', minimumFractionDigits: 0 }).format(n);

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = { draft: 'bg-muted text-muted-foreground border-0', sent: 'bg-brand-primary-light text-brand-primary border-0', paid: 'bg-brand-success-light text-brand-success border-0', overdue: 'bg-brand-error-light text-brand-error border-0', void: 'bg-muted text-muted-foreground border-0', accepted: 'bg-brand-success-light text-brand-success border-0', declined: 'bg-brand-error-light text-brand-error border-0', expired: 'bg-muted text-muted-foreground border-0', converted: 'bg-brand-primary-light text-brand-primary border-0', confirmed: 'bg-brand-primary-light text-brand-primary border-0', fulfilled: 'bg-brand-success-light text-brand-success border-0', invoiced: 'bg-brand-success-light text-brand-success border-0', cancelled: 'bg-brand-error-light text-brand-error border-0', active: 'bg-brand-success-light text-brand-success border-0', paused: 'bg-brand-warning-light text-brand-warning border-0', completed: 'bg-muted text-muted-foreground border-0' };
    return <Badge className={`${styles[status] || ''} text-xs`}>{status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}</Badge>;
  };

  // ─── Invoice Handlers ─────────────────────────────────
  const handleCreateInvoice = async () => {
    setLoading(true);
    const customer = entityCustomers.find(c => c.id === invForm.customerId);
    const qty = parseFloat(invForm.quantity) || 1;
    const price = parseFloat(invForm.unitPrice) || 0;
    const tax = parseFloat(invForm.taxRate) || 0;
    const subtotal = qty * price;
    const taxAmt = subtotal * (tax / 100);
    const num = `INV-${String(invoices.length + 1).padStart(3, '0')}`;
    const result = await actions.createInvoice({
      entityId: selectedEntityId, number: num, customerId: invForm.customerId, customerName: customer?.name || '',
      date: new Date().toISOString().split('T')[0], dueDate: new Date(Date.now() + (customer?.paymentTerms || 30) * 86400000).toISOString().split('T')[0],
      status: 'draft', subtotal, tax: taxAmt, total: subtotal + taxAmt, amountPaid: 0, currency: selectedEntity?.currency || 'USD',
      lines: [{ id: Math.random().toString(36).substring(2), description: invForm.description, quantity: qty, unitPrice: price, taxRate: tax, amount: subtotal, accountId: 'a8' }],
    });
    setLoading(false);
    if (result.success) { toast.success(`Invoice ${num} created`); setShowInvoice(false); setInvForm({ customerId: '', description: '', quantity: '1', unitPrice: '', taxRate: '10' }); }
    else toast.error(result.error.message);
  };

  const handleStatusChange = async (id: string, status: 'sent' | 'paid' | 'void') => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.updateInvoiceStatus(id, status);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    if (result.success) toast.success(`Invoice ${status}`);
  };

  const handleDeleteInvoice = async (id: string) => {
    setDeleteLoading(true);
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.deleteInvoice(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Invoice deleted');
  };

  // ─── Customer Handlers ────────────────────────────────
  const handleCreateCustomer = async () => {
    setLoading(true);
    const result = await actions.createCustomer({
      entityId: selectedEntityId, name: custForm.name, email: custForm.email, phone: custForm.phone,
      currency: selectedEntity?.currency || 'USD', creditLimit: parseFloat(custForm.creditLimit) || 0,
      outstandingBalance: 0, isActive: true, riskScore: 'low', paymentTerms: parseInt(custForm.paymentTerms) || 30,
    });
    setLoading(false);
    if (result.success) { toast.success('Customer created'); setShowCustomer(false); setCustForm({ name: '', email: '', phone: '', creditLimit: '', paymentTerms: '30' }); }
    else toast.error(result.error.message);
  };

  const handleEditCustomer = (c: Customer) => {
    setEditCustomer(c);
    setCustForm({ name: c.name, email: c.email, phone: c.phone || '', creditLimit: String(c.creditLimit), paymentTerms: String(c.paymentTerms) });
  };

  const handleUpdateCustomer = async () => {
    if (!editCustomer) return;
    setLoading(true);
    const result = await actions.updateCustomer(editCustomer.id, {
      name: custForm.name, email: custForm.email, phone: custForm.phone,
      creditLimit: parseFloat(custForm.creditLimit) || 0, paymentTerms: parseInt(custForm.paymentTerms) || 30,
    });
    setLoading(false);
    if (result.success) { toast.success('Customer updated'); setEditCustomer(null); setCustForm({ name: '', email: '', phone: '', creditLimit: '', paymentTerms: '30' }); }
    else toast.error(result.error.message);
  };

  const handleDeleteCustomer = async (id: string) => {
    setDeleteLoading(true);
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.deleteCustomer(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Customer deleted');
  };

  // ─── Credit Note Handler ──────────────────────────────
  const handleCreateCreditNote = async () => {
    setLoading(true);
    const inv = invoices.find(i => i.id === cnForm.invoiceId);
    const num = `CN-${String(creditNotes.length + 1).padStart(3, '0')}`;
    const result = await actions.createCreditNote({
      entityId: selectedEntityId, number: num, invoiceId: cnForm.invoiceId,
      customerId: inv?.customerId || '', customerName: inv?.customerName || '',
      date: new Date().toISOString().split('T')[0], amount: parseFloat(cnForm.amount) || 0,
      reason: cnForm.reason, status: 'draft',
    });
    setLoading(false);
    if (result.success) { toast.success(`Credit note ${num} created`); setShowCreditNote(false); setCnForm({ invoiceId: '', amount: '', reason: '' }); }
    else toast.error(result.error.message);
  };

  // ─── Quote Handlers ───────────────────────────────────
  const handleCreateQuote = async () => {
    setLoading(true);
    const customer = entityCustomers.find(c => c.id === quoteForm.customerId);
    const qty = parseFloat(quoteForm.quantity) || 1;
    const price = parseFloat(quoteForm.unitPrice) || 0;
    const tax = parseFloat(quoteForm.taxRate) || 0;
    const subtotal = qty * price;
    const taxAmt = subtotal * (tax / 100);
    const num = `QTE-${String(quotes.length + 1).padStart(3, '0')}`;
    const result = await actions.createQuote({
      entityId: selectedEntityId, number: num, customerId: quoteForm.customerId, customerName: customer?.name || '',
      date: new Date().toISOString().split('T')[0],
      expiryDate: new Date(Date.now() + (parseInt(quoteForm.expiryDays) || 30) * 86400000).toISOString().split('T')[0],
      status: 'draft', subtotal, tax: taxAmt, total: subtotal + taxAmt, currency: selectedEntity?.currency || 'USD',
      lines: [{ id: Math.random().toString(36).substring(2), description: quoteForm.description, quantity: qty, unitPrice: price, taxRate: tax, amount: subtotal, accountId: 'a8' }],
      notes: quoteForm.notes || undefined,
    });
    setLoading(false);
    if (result.success) { toast.success(`Quote ${num} created`); setShowQuote(false); setQuoteForm({ customerId: '', description: '', quantity: '1', unitPrice: '', taxRate: '10', notes: '', expiryDays: '30' }); }
    else toast.error(result.error.message);
  };

  const handleQuoteAction = async (id: string, action: 'send' | 'accept' | 'decline' | 'convert') => {
    setLoadingIds(prev => new Set(prev).add(id));
    if (action === 'convert') {
      const result = await actions.convertQuoteToOrder(id);
      setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
      if (result.success) toast.success(`Converted to ${result.data.number}`);
    } else {
      const statusMap = { send: 'sent', accept: 'accepted', decline: 'declined' } as const;
      const result = await actions.updateQuote(id, { status: statusMap[action] });
      setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
      if (result.success) toast.success(`Quote ${statusMap[action]}`);
    }
  };

  // ─── Sales Order Handlers ─────────────────────────────
  const handleOrderAction = async (id: string, action: 'confirm' | 'fulfill' | 'invoice' | 'cancel') => {
    setLoadingIds(prev => new Set(prev).add(id));
    if (action === 'invoice') {
      const result = await actions.convertOrderToInvoice(id);
      setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
      if (result.success) toast.success(`Invoice ${result.data.number} created from order`);
    } else {
      const statusMap = { confirm: 'confirmed', fulfill: 'fulfilled', cancel: 'cancelled' } as const;
      const result = await actions.updateSalesOrder(id, { status: statusMap[action] });
      setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
      if (result.success) toast.success(`Order ${statusMap[action]}`);
    }
  };

  // ─── Recurring Schedule Handlers ──────────────────────
  const handleCreateRecurring = async () => {
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];
    const result = await actions.createRecurringSchedule({
      entityId: selectedEntityId, type: recurringForm.type, name: recurringForm.name,
      templateDescription: recurringForm.templateDescription, frequency: recurringForm.frequency,
      startDate: today, nextRunDate: today, amount: parseFloat(recurringForm.amount) || 0,
      currency: selectedEntity?.currency || 'USD', status: 'active', runCount: 0,
      templateData: recurringForm.type === 'invoice' ? { customerId: recurringForm.customerId, description: recurringForm.templateDescription } : { debitAccount: 'a11', creditAccount: 'a6' },
    });
    setLoading(false);
    if (result.success) { toast.success('Schedule created'); setShowRecurring(false); setRecurringForm({ name: '', type: 'invoice', templateDescription: '', frequency: 'monthly', amount: '', customerId: '' }); }
  };

  const handleToggleRecurring = async (id: string) => {
    const result = await actions.toggleRecurringSchedule(id);
    if (result.success) toast.success(`Schedule ${result.data.status}`);
  };

  const handleRunNowRecurring = async (rs: import('../../types/finance.types').RecurringSchedule) => {
    setLoadingIds(prev => new Set(prev).add(rs.id));
    if (rs.type === 'invoice' && rs.templateData?.customerId) {
      const customer = entityCustomers.find(c => c.id === rs.templateData.customerId);
      const num = `INV-${String(invoices.length + 1).padStart(3, '0')}`;
      const result = await actions.createInvoice({
        entityId: selectedEntityId, number: num, customerId: rs.templateData.customerId,
        customerName: customer?.name || '', date: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        status: 'draft', subtotal: rs.amount, tax: rs.amount * 0.1, total: rs.amount * 1.1,
        amountPaid: 0, currency: rs.currency,
        lines: [{ id: Math.random().toString(36).substring(2), description: `[Auto] ${rs.templateDescription || rs.name}`, quantity: 1, unitPrice: rs.amount, taxRate: 10, amount: rs.amount, accountId: 'a8' }],
      });
      await actions.updateRecurringSchedule(rs.id, { runCount: rs.runCount + 1, lastRunDate: new Date().toISOString().split('T')[0] });
      setLoadingIds(prev => { const n = new Set(prev); n.delete(rs.id); return n; });
      if (result.success) toast.success(`Invoice ${num} created from "${rs.name}"`);
    } else {
      await actions.updateRecurringSchedule(rs.id, { runCount: rs.runCount + 1, lastRunDate: new Date().toISOString().split('T')[0] });
      setLoadingIds(prev => { const n = new Set(prev); n.delete(rs.id); return n; });
      toast.success(`Schedule "${rs.name}" run completed (mock)`);
    }
  };

  const handleDeleteRecurring = async (id: string) => {
    setDeleteLoading(true);
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.deleteRecurringSchedule(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Schedule deleted');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Sales</h1>
          <p className="text-muted-foreground">Manage quotes, orders, invoices, customers, and revenue</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setShowCustomer(true)}><Users className="h-4 w-4" /> New Customer</Button>
          <Button variant="outline" className="gap-2" onClick={() => setShowQuote(true)}><FileText className="h-4 w-4" /> New Quote</Button>
          <Button className="gap-2" onClick={() => setShowInvoice(true)}><Plus className="h-4 w-4" /> New Invoice</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-primary-light rounded-lg"><Receipt className="w-6 h-6 text-brand-primary" /></div><div><p className="text-sm text-muted-foreground">Total Invoiced</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(entityInvoices.reduce((s, i) => s + i.total, 0))}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-warning-light rounded-lg"><ArrowUpRight className="w-6 h-6 text-brand-warning" /></div><div><p className="text-sm text-muted-foreground">Outstanding</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalOutstanding)}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-error-light rounded-lg"><AlertTriangle className="w-6 h-6 text-brand-error" /></div><div><p className="text-sm text-muted-foreground">Overdue</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalOverdue)}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-success-light rounded-lg"><Users className="w-6 h-6 text-brand-success" /></div><div><p className="text-sm text-muted-foreground">Active Customers</p><p className="text-2xl" style={{ fontWeight: 700 }}>{entityCustomers.filter(c => c.isActive).length}</p></div></div></CardContent></Card>
      </div>

      <Tabs defaultValue="invoices">
        <TabsList>
          <TabsTrigger value="invoices">Invoices ({entityInvoices.length})</TabsTrigger>
          <TabsTrigger value="quotes">Quotes ({entityQuotes.length})</TabsTrigger>
          <TabsTrigger value="orders">Orders ({entityOrders.length})</TabsTrigger>
          <TabsTrigger value="customers">Customers ({entityCustomers.length})</TabsTrigger>
          <TabsTrigger value="credit-notes">Credit Notes ({entityCreditNotes.length})</TabsTrigger>
          <TabsTrigger value="recurring">Recurring ({entityRecurring.length})</TabsTrigger>
        </TabsList>

        {/* ─── Invoices Tab ──────────────────────────────── */}
        <TabsContent value="invoices" className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search invoices..." className="pl-9" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
          </div>
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Invoice #</TableHead><TableHead>Customer</TableHead><TableHead>Date</TableHead>
                <TableHead>Due Date</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Balance</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filteredInvoices.map(inv => (
                  <TableRow key={inv.id}>
                    <TableCell style={{ fontWeight: 500 }}>{inv.number}</TableCell>
                    <TableCell>{inv.customerName}</TableCell>
                    <TableCell className="text-muted-foreground">{inv.date}</TableCell>
                    <TableCell className="text-muted-foreground">{inv.dueDate}</TableCell>
                    <TableCell>{statusBadge(inv.status)}</TableCell>
                    <TableCell className="text-right">{fmt(inv.total)}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(inv.total - inv.amountPaid)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        {inv.status === 'draft' && (
                          <>
                            <Button size="sm" variant="outline" className="h-7 text-xs gap-1" disabled={loadingIds.has(inv.id)} onClick={() => handleStatusChange(inv.id, 'sent')}>
                              {loadingIds.has(inv.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />} Send
                            </Button>
                            <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(inv.id)} onClick={() => setDeleteTarget({ type: 'invoice', id: inv.id, name: inv.number })}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                        {(inv.status === 'sent' || inv.status === 'overdue') && (
                          <Button size="sm" variant="outline" className="h-7 text-xs gap-1" disabled={loadingIds.has(inv.id)} onClick={() => handleStatusChange(inv.id, 'paid')}>
                            {loadingIds.has(inv.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Record Payment
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ─── Quotes Tab ────────────────────────────────── */}
        <TabsContent value="quotes" className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" className="gap-2" onClick={() => setShowQuote(true)}><Plus className="h-4 w-4" /> New Quote</Button>
          </div>
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Quote #</TableHead><TableHead>Customer</TableHead><TableHead>Date</TableHead>
                <TableHead>Expires</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityQuotes.map(q => (
                  <TableRow key={q.id}>
                    <TableCell style={{ fontWeight: 500 }}>{q.number}</TableCell>
                    <TableCell>{q.customerName}</TableCell>
                    <TableCell className="text-muted-foreground">{q.date}</TableCell>
                    <TableCell className="text-muted-foreground">{q.expiryDate}</TableCell>
                    <TableCell>{statusBadge(q.status)}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(q.total)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        {q.status === 'draft' && (
                          <Button size="sm" variant="outline" className="h-7 text-xs gap-1" disabled={loadingIds.has(q.id)} onClick={() => handleQuoteAction(q.id, 'send')}>
                            {loadingIds.has(q.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />} Send
                          </Button>
                        )}
                        {q.status === 'sent' && (
                          <>
                            <Button size="sm" variant="outline" className="h-7 text-xs gap-1 text-brand-success" disabled={loadingIds.has(q.id)} onClick={() => handleQuoteAction(q.id, 'accept')}>Accept</Button>
                            <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(q.id)} onClick={() => handleQuoteAction(q.id, 'decline')}>Decline</Button>
                          </>
                        )}
                        {q.status === 'accepted' && (
                          <Button size="sm" className="h-7 text-xs gap-1" disabled={loadingIds.has(q.id)} onClick={() => handleQuoteAction(q.id, 'convert')}>
                            {loadingIds.has(q.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <ArrowRight className="h-3 w-3" />} Convert to Order
                          </Button>
                        )}
                        {q.status === 'converted' && q.convertedToOrderId && (
                          <span className="text-xs text-muted-foreground">→ {salesOrders.find(so => so.id === q.convertedToOrderId)?.number}</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ─── Sales Orders Tab ──────────────────────────── */}
        <TabsContent value="orders" className="space-y-4">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Order #</TableHead><TableHead>Customer</TableHead><TableHead>Quote</TableHead>
                <TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityOrders.map(so => (
                  <TableRow key={so.id}>
                    <TableCell style={{ fontWeight: 500 }}>{so.number}</TableCell>
                    <TableCell>{so.customerName}</TableCell>
                    <TableCell className="text-muted-foreground">{so.quoteId ? quotes.find(q => q.id === so.quoteId)?.number || '-' : '-'}</TableCell>
                    <TableCell className="text-muted-foreground">{so.date}</TableCell>
                    <TableCell>{statusBadge(so.status)}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(so.total)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        {so.status === 'draft' && (
                          <Button size="sm" variant="outline" className="h-7 text-xs gap-1" disabled={loadingIds.has(so.id)} onClick={() => handleOrderAction(so.id, 'confirm')}>
                            {loadingIds.has(so.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <ClipboardList className="h-3 w-3" />} Confirm
                          </Button>
                        )}
                        {so.status === 'confirmed' && (
                          <Button size="sm" variant="outline" className="h-7 text-xs gap-1" disabled={loadingIds.has(so.id)} onClick={() => handleOrderAction(so.id, 'fulfill')}>Fulfill</Button>
                        )}
                        {so.status === 'fulfilled' && (
                          <Button size="sm" className="h-7 text-xs gap-1" disabled={loadingIds.has(so.id)} onClick={() => handleOrderAction(so.id, 'invoice')}>
                            {loadingIds.has(so.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <ArrowRight className="h-3 w-3" />} Create Invoice
                          </Button>
                        )}
                        {so.status === 'invoiced' && so.convertedToInvoiceId && (
                          <span className="text-xs text-muted-foreground">→ {invoices.find(i => i.id === so.convertedToInvoiceId)?.number}</span>
                        )}
                        {(so.status === 'draft' || so.status === 'confirmed') && (
                          <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(so.id)} onClick={() => handleOrderAction(so.id, 'cancel')}>Cancel</Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ─── Customers Tab ─────────────────────────────── */}
        <TabsContent value="customers">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Customer</TableHead><TableHead>Email</TableHead><TableHead>Phone</TableHead>
                <TableHead>Credit Limit</TableHead><TableHead>Outstanding</TableHead><TableHead>Risk</TableHead><TableHead>Terms</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityCustomers.map(c => (
                  <TableRow key={c.id}>
                    <TableCell style={{ fontWeight: 500 }}>{c.name}</TableCell>
                    <TableCell className="text-muted-foreground">{c.email}</TableCell>
                    <TableCell className="text-muted-foreground">{c.phone || '-'}</TableCell>
                    <TableCell>{fmt(c.creditLimit)}</TableCell>
                    <TableCell style={{ fontWeight: 500 }}>{fmt(c.outstandingBalance)}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs border-0 ${c.riskScore === 'low' ? 'bg-brand-success-light text-brand-success' : c.riskScore === 'medium' ? 'bg-brand-warning-light text-brand-warning' : 'bg-brand-error-light text-brand-error'}`}>
                        {c.riskScore?.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">Net {c.paymentTerms}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleEditCustomer(c)}><Pencil className="h-3 w-3" /></Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(c.id)} onClick={() => setDeleteTarget({ type: 'customer', id: c.id, name: c.name })}><Trash2 className="h-3 w-3" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ─── Credit Notes Tab ──────────────────────────── */}
        <TabsContent value="credit-notes">
          <div className="flex justify-end mb-4">
            <Button size="sm" className="gap-2" onClick={() => setShowCreditNote(true)}><Plus className="h-4 w-4" /> New Credit Note</Button>
          </div>
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Number</TableHead><TableHead>Invoice</TableHead><TableHead>Customer</TableHead>
                <TableHead>Date</TableHead><TableHead className="text-right">Amount</TableHead>
                <TableHead>Reason</TableHead><TableHead>Status</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityCreditNotes.map(cn => (
                  <TableRow key={cn.id}>
                    <TableCell style={{ fontWeight: 500 }}>{cn.number}</TableCell>
                    <TableCell className="text-muted-foreground">{invoices.find(i => i.id === cn.invoiceId)?.number || cn.invoiceId}</TableCell>
                    <TableCell>{cn.customerName}</TableCell>
                    <TableCell className="text-muted-foreground">{cn.date}</TableCell>
                    <TableCell className="text-right text-brand-error" style={{ fontWeight: 500 }}>-{fmt(cn.amount)}</TableCell>
                    <TableCell className="text-sm">{cn.reason}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs border-0 ${cn.status === 'applied' ? 'bg-brand-success-light text-brand-success' : cn.status === 'draft' ? 'bg-brand-warning-light text-brand-warning' : 'bg-muted text-muted-foreground'}`}>
                        {cn.status.charAt(0).toUpperCase() + cn.status.slice(1)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ─── Recurring Tab ─────────────────────────────── */}
        <TabsContent value="recurring" className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" className="gap-2" onClick={() => setShowRecurring(true)}><Plus className="h-4 w-4" /> New Schedule</Button>
          </div>
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Name</TableHead><TableHead>Type</TableHead><TableHead>Frequency</TableHead>
                <TableHead>Next Run</TableHead><TableHead>Last Run</TableHead><TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Runs</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityRecurring.map(rs => (
                  <TableRow key={rs.id}>
                    <TableCell style={{ fontWeight: 500 }}>{rs.name}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{rs.type === 'journal' ? 'Journal' : 'Invoice'}</Badge></TableCell>
                    <TableCell className="text-muted-foreground capitalize">{rs.frequency}</TableCell>
                    <TableCell className="text-muted-foreground">{rs.nextRunDate}</TableCell>
                    <TableCell className="text-muted-foreground">{rs.lastRunDate || '-'}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(rs.amount)}</TableCell>
                    <TableCell className="text-right">{rs.runCount}</TableCell>
                    <TableCell>{statusBadge(rs.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="outline" className="h-7 text-xs gap-1" disabled={loadingIds.has(rs.id)} onClick={() => handleRunNowRecurring(rs)}>
                          {loadingIds.has(rs.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />} Run Now
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleToggleRecurring(rs.id)}>
                          {rs.status === 'active' ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(rs.id)} onClick={() => setDeleteTarget({ type: 'recurring', id: rs.id, name: rs.name })}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ─── Dialogs ──────────────────────────────────────── */}
      <FormDialog open={showInvoice} onClose={() => setShowInvoice(false)} title="New Invoice" onSubmit={handleCreateInvoice} loading={loading} wide>
        <div className="space-y-4">
          <div><Label>Customer</Label>
            <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={invForm.customerId} onChange={e => setInvForm(f => ({ ...f, customerId: e.target.value }))}>
              <option value="">Select customer...</option>
              {entityCustomers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div><Label>Description</Label><Input className="mt-1.5" value={invForm.description} onChange={e => setInvForm(f => ({ ...f, description: e.target.value }))} placeholder="e.g. Consulting services" /></div>
          <div className="grid grid-cols-3 gap-4">
            <div><Label>Quantity</Label><Input type="number" className="mt-1.5" value={invForm.quantity} onChange={e => setInvForm(f => ({ ...f, quantity: e.target.value }))} /></div>
            <div><Label>Unit Price</Label><Input type="number" className="mt-1.5" value={invForm.unitPrice} onChange={e => setInvForm(f => ({ ...f, unitPrice: e.target.value }))} /></div>
            <div><Label>Tax Rate (%)</Label><Input type="number" className="mt-1.5" value={invForm.taxRate} onChange={e => setInvForm(f => ({ ...f, taxRate: e.target.value }))} /></div>
          </div>
          {invForm.unitPrice && (
            <div className="bg-muted/50 p-4 rounded-lg text-sm space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span>{fmt(parseFloat(invForm.quantity || '1') * parseFloat(invForm.unitPrice || '0'))}</span></div>
              <div className="flex justify-between"><span>Tax ({invForm.taxRate}%)</span><span>{fmt(parseFloat(invForm.quantity || '1') * parseFloat(invForm.unitPrice || '0') * (parseFloat(invForm.taxRate || '0') / 100))}</span></div>
              <div className="flex justify-between border-t pt-1" style={{ fontWeight: 600 }}><span>Total</span><span>{fmt(parseFloat(invForm.quantity || '1') * parseFloat(invForm.unitPrice || '0') * (1 + parseFloat(invForm.taxRate || '0') / 100))}</span></div>
            </div>
          )}
        </div>
      </FormDialog>

      <FormDialog open={showCustomer || !!editCustomer} onClose={() => { setShowCustomer(false); setEditCustomer(null); setCustForm({ name: '', email: '', phone: '', creditLimit: '', paymentTerms: '30' }); }} title={editCustomer ? 'Edit Customer' : 'New Customer'} onSubmit={editCustomer ? handleUpdateCustomer : handleCreateCustomer} loading={loading} submitLabel={editCustomer ? 'Update' : 'Save'}>
        <div className="space-y-4">
          <div><Label>Name</Label><Input className="mt-1.5" value={custForm.name} onChange={e => setCustForm(f => ({ ...f, name: e.target.value }))} /></div>
          <div><Label>Email</Label><Input type="email" className="mt-1.5" value={custForm.email} onChange={e => setCustForm(f => ({ ...f, email: e.target.value }))} /></div>
          <div><Label>Phone</Label><Input className="mt-1.5" value={custForm.phone} onChange={e => setCustForm(f => ({ ...f, phone: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Credit Limit</Label><Input type="number" className="mt-1.5" value={custForm.creditLimit} onChange={e => setCustForm(f => ({ ...f, creditLimit: e.target.value }))} /></div>
            <div><Label>Payment Terms (days)</Label><Input type="number" className="mt-1.5" value={custForm.paymentTerms} onChange={e => setCustForm(f => ({ ...f, paymentTerms: e.target.value }))} /></div>
          </div>
        </div>
      </FormDialog>

      <FormDialog open={showCreditNote} onClose={() => setShowCreditNote(false)} title="New Credit Note" onSubmit={handleCreateCreditNote} loading={loading}>
        <div className="space-y-4">
          <div><Label>Invoice</Label>
            <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={cnForm.invoiceId} onChange={e => setCnForm(f => ({ ...f, invoiceId: e.target.value }))}>
              <option value="">Select invoice...</option>
              {entityInvoices.filter(i => i.status !== 'void').map(i => <option key={i.id} value={i.id}>{i.number} - {i.customerName} ({fmt(i.total)})</option>)}
            </select>
          </div>
          <div><Label>Amount</Label><Input type="number" className="mt-1.5" value={cnForm.amount} onChange={e => setCnForm(f => ({ ...f, amount: e.target.value }))} /></div>
          <div><Label>Reason</Label><Input className="mt-1.5" value={cnForm.reason} onChange={e => setCnForm(f => ({ ...f, reason: e.target.value }))} placeholder="Reason for credit note" /></div>
        </div>
      </FormDialog>

      <FormDialog open={showQuote} onClose={() => setShowQuote(false)} title="New Quote" onSubmit={handleCreateQuote} loading={loading} wide>
        <div className="space-y-4">
          <div><Label>Customer</Label>
            <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={quoteForm.customerId} onChange={e => setQuoteForm(f => ({ ...f, customerId: e.target.value }))}>
              <option value="">Select customer...</option>
              {entityCustomers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div><Label>Description</Label><Input className="mt-1.5" value={quoteForm.description} onChange={e => setQuoteForm(f => ({ ...f, description: e.target.value }))} placeholder="e.g. Custom development project" /></div>
          <div className="grid grid-cols-4 gap-4">
            <div><Label>Quantity</Label><Input type="number" className="mt-1.5" value={quoteForm.quantity} onChange={e => setQuoteForm(f => ({ ...f, quantity: e.target.value }))} /></div>
            <div><Label>Unit Price</Label><Input type="number" className="mt-1.5" value={quoteForm.unitPrice} onChange={e => setQuoteForm(f => ({ ...f, unitPrice: e.target.value }))} /></div>
            <div><Label>Tax Rate (%)</Label><Input type="number" className="mt-1.5" value={quoteForm.taxRate} onChange={e => setQuoteForm(f => ({ ...f, taxRate: e.target.value }))} /></div>
            <div><Label>Valid (days)</Label><Input type="number" className="mt-1.5" value={quoteForm.expiryDays} onChange={e => setQuoteForm(f => ({ ...f, expiryDays: e.target.value }))} /></div>
          </div>
          <div><Label>Notes</Label><Input className="mt-1.5" value={quoteForm.notes} onChange={e => setQuoteForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes for the customer" /></div>
          {quoteForm.unitPrice && (
            <div className="bg-muted/50 p-4 rounded-lg text-sm space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span>{fmt(parseFloat(quoteForm.quantity || '1') * parseFloat(quoteForm.unitPrice || '0'))}</span></div>
              <div className="flex justify-between border-t pt-1" style={{ fontWeight: 600 }}><span>Total (inc. tax)</span><span>{fmt(parseFloat(quoteForm.quantity || '1') * parseFloat(quoteForm.unitPrice || '0') * (1 + parseFloat(quoteForm.taxRate || '0') / 100))}</span></div>
            </div>
          )}
        </div>
      </FormDialog>

      <FormDialog open={showRecurring} onClose={() => setShowRecurring(false)} title="New Recurring Schedule" onSubmit={handleCreateRecurring} loading={loading}>
        <div className="space-y-4">
          <div><Label>Name</Label><Input className="mt-1.5" value={recurringForm.name} onChange={e => setRecurringForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Monthly Subscription Billing" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Type</Label>
              <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={recurringForm.type} onChange={e => setRecurringForm(f => ({ ...f, type: e.target.value as 'journal' | 'invoice' }))}>
                <option value="invoice">Invoice</option>
                <option value="journal">Journal Entry</option>
              </select>
            </div>
            <div><Label>Frequency</Label>
              <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={recurringForm.frequency} onChange={e => setRecurringForm(f => ({ ...f, frequency: e.target.value as RecurringSchedule['frequency'] }))}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>
          <div><Label>Description / Template</Label><Input className="mt-1.5" value={recurringForm.templateDescription} onChange={e => setRecurringForm(f => ({ ...f, templateDescription: e.target.value }))} placeholder="Description for generated entries" /></div>
          <div><Label>Amount</Label><Input type="number" className="mt-1.5" value={recurringForm.amount} onChange={e => setRecurringForm(f => ({ ...f, amount: e.target.value }))} /></div>
          {recurringForm.type === 'invoice' && (
            <div><Label>Customer</Label>
              <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={recurringForm.customerId} onChange={e => setRecurringForm(f => ({ ...f, customerId: e.target.value }))}>
                <option value="">Select customer...</option>
                {entityCustomers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          )}
        </div>
      </FormDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'invoice') handleDeleteInvoice(deleteTarget.id);
          else if (deleteTarget.type === 'customer') handleDeleteCustomer(deleteTarget.id);
          else handleDeleteRecurring(deleteTarget.id);
        }}
        title={`Delete ${deleteTarget?.type === 'invoice' ? 'Invoice' : deleteTarget?.type === 'customer' ? 'Customer' : 'Schedule'}?`}
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        loading={deleteLoading}
      />
    </div>
  );
}