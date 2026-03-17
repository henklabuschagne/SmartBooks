import { useState } from 'react';
import { ShoppingCart, Plus, Search, Loader2, Send, CheckCircle2, Pencil, Trash2, Clock, AlertTriangle, FileCheck } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useAppStore } from '../../hooks/useAppStore';
import { FormDialog } from '../shared/FormDialog';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { toast } from 'sonner';

export function PurchasesPage() {
  const { bills, suppliers, purchaseOrders, selectedEntityId, selectedEntity, actions } = useAppStore('bills', 'suppliers', 'purchaseOrders', 'entities');
  const [searchTerm, setSearchTerm] = useState('');
  const [showBill, setShowBill] = useState(false);
  const [showPO, setShowPO] = useState(false);
  const [showSupplier, setShowSupplier] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [billForm, setBillForm] = useState({ supplierId: '', description: '', quantity: '1', unitPrice: '', taxRate: '10' });
  const [poForm, setPoForm] = useState({ supplierId: '', total: '' });
  const [supForm, setSupForm] = useState({ name: '', email: '', phone: '', paymentTerms: '30' });
  const [editSupplier, setEditSupplier] = useState<import('../../types/finance.types').Supplier | null>(null);

  const entityBills = bills.filter(b => b.entityId === selectedEntityId);
  const entitySuppliers = suppliers.filter(s => s.entityId === selectedEntityId);
  const entityPOs = purchaseOrders.filter(po => po.entityId === selectedEntityId);
  const filteredBills = entityBills.filter(b => b.number.toLowerCase().includes(searchTerm.toLowerCase()) || b.supplierName.toLowerCase().includes(searchTerm.toLowerCase()));

  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedEntity?.currency || 'USD', minimumFractionDigits: 0 }).format(n);

  const billStatusBadge = (status: string) => {
    const styles: Record<string, string> = { draft: 'bg-muted text-muted-foreground border-0', awaiting_approval: 'bg-brand-warning-light text-brand-warning border-0', approved: 'bg-brand-primary-light text-brand-primary border-0', paid: 'bg-brand-success-light text-brand-success border-0', overdue: 'bg-brand-error-light text-brand-error border-0', void: 'bg-muted text-muted-foreground border-0' };
    const labels: Record<string, string> = { draft: 'Draft', awaiting_approval: 'Awaiting Approval', approved: 'Approved', paid: 'Paid', overdue: 'Overdue', void: 'Void' };
    return <Badge className={`${styles[status] || ''} text-xs`}>{labels[status] || status}</Badge>;
  };

  const matchBadge = (status?: string) => {
    if (!status) return null;
    const styles: Record<string, string> = { unmatched: 'bg-brand-error-light text-brand-error border-0', partial: 'bg-brand-warning-light text-brand-warning border-0', matched: 'bg-brand-success-light text-brand-success border-0' };
    return <Badge className={`${styles[status] || ''} text-xs`}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
  };

  const totalOutstanding = entityBills.filter(b => !['paid', 'void'].includes(b.status)).reduce((s, b) => s + (b.total - b.amountPaid), 0);
  const awaitingApproval = entityBills.filter(b => b.status === 'awaiting_approval').length;

  const handleCreateBill = async () => {
    setLoading(true);
    const supplier = entitySuppliers.find(s => s.id === billForm.supplierId);
    const qty = parseFloat(billForm.quantity) || 1;
    const price = parseFloat(billForm.unitPrice) || 0;
    const tax = parseFloat(billForm.taxRate) || 0;
    const subtotal = qty * price;
    const taxAmt = subtotal * (tax / 100);
    const num = `BILL-${String(bills.length + 1).padStart(3, '0')}`;
    const result = await actions.createBill({
      entityId: selectedEntityId, number: num, supplierId: billForm.supplierId, supplierName: supplier?.name || '',
      date: new Date().toISOString().split('T')[0], dueDate: new Date(Date.now() + (supplier?.paymentTerms || 30) * 86400000).toISOString().split('T')[0],
      status: 'draft', subtotal, tax: taxAmt, total: subtotal + taxAmt, amountPaid: 0, currency: selectedEntity?.currency || 'USD',
      lines: [{ id: Math.random().toString(36).substring(2), description: billForm.description, quantity: qty, unitPrice: price, taxRate: tax, amount: subtotal, accountId: 'a11' }],
      matchStatus: 'unmatched',
    });
    setLoading(false);
    if (result.success) { toast.success(`Bill ${num} created`); setShowBill(false); setBillForm({ supplierId: '', description: '', quantity: '1', unitPrice: '', taxRate: '10' }); }
  };

  const handleStatusChange = async (id: string, status: 'approved' | 'paid') => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.updateBillStatus(id, status);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    if (result.success) toast.success(`Bill ${status}`);
  };

  const handleCreatePO = async () => {
    setLoading(true);
    const supplier = entitySuppliers.find(s => s.id === poForm.supplierId);
    const num = `PO-${String(purchaseOrders.length + 1).padStart(3, '0')}`;
    const result = await actions.createPurchaseOrder({
      entityId: selectedEntityId, number: num, supplierId: poForm.supplierId, supplierName: supplier?.name || '',
      date: new Date().toISOString().split('T')[0], status: 'draft', total: parseFloat(poForm.total) || 0,
      currency: selectedEntity?.currency || 'USD', approvalStatus: 'pending',
    });
    setLoading(false);
    if (result.success) { toast.success(`PO ${num} created`); setShowPO(false); setPoForm({ supplierId: '', total: '' }); }
  };

  const handleCreateSupplier = async () => {
    setLoading(true);
    const result = await actions.createSupplier({
      entityId: selectedEntityId, name: supForm.name, email: supForm.email, phone: supForm.phone,
      currency: selectedEntity?.currency || 'USD', outstandingBalance: 0, isActive: true,
      paymentTerms: parseInt(supForm.paymentTerms) || 30,
    });
    setLoading(false);
    if (result.success) { toast.success('Supplier created'); setShowSupplier(false); setSupForm({ name: '', email: '', phone: '', paymentTerms: '30' }); }
  };

  const handleEditSupplier = (s: import('../../types/finance.types').Supplier) => {
    setEditSupplier(s);
    setSupForm({ name: s.name, email: s.email, phone: s.phone || '', paymentTerms: String(s.paymentTerms) });
  };

  const handleUpdateSupplier = async () => {
    if (!editSupplier) return;
    setLoading(true);
    const result = await actions.updateSupplier(editSupplier.id, {
      name: supForm.name, email: supForm.email, phone: supForm.phone,
      paymentTerms: parseInt(supForm.paymentTerms) || 30,
    });
    setLoading(false);
    if (result.success) { toast.success('Supplier updated'); setEditSupplier(null); setSupForm({ name: '', email: '', phone: '', paymentTerms: '30' }); }
  };

  const handleDeleteSupplier = async (id: string) => {
    setDeleteLoading(true);
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.deleteSupplier(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Supplier deleted');
  };

  const handleDeleteBill = async (id: string) => {
    setDeleteLoading(true);
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.deleteBill(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Bill deleted');
  };

  const handleDeletePO = async (id: string) => {
    setDeleteLoading(true);
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.deletePurchaseOrder(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Purchase order deleted');
  };

  const handlePOStatusChange = async (id: string, status: 'sent' | 'received') => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.updatePurchaseOrderStatus(id, status);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    if (result.success) toast.success(`PO ${status}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Purchases</h1>
          <p className="text-muted-foreground">Manage bills, purchase orders, and suppliers</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setShowSupplier(true)}><Plus className="h-4 w-4" /> New Supplier</Button>
          <Button variant="outline" className="gap-2" onClick={() => setShowPO(true)}><Plus className="h-4 w-4" /> New PO</Button>
          <Button className="gap-2" onClick={() => setShowBill(true)}><Plus className="h-4 w-4" /> New Bill</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-primary-light rounded-lg"><ShoppingCart className="w-6 h-6 text-brand-primary" /></div><div><p className="text-sm text-muted-foreground">Total Payable</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalOutstanding)}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-warning-light rounded-lg"><Clock className="w-6 h-6 text-brand-warning" /></div><div><p className="text-sm text-muted-foreground">Awaiting Approval</p><p className="text-2xl" style={{ fontWeight: 700 }}>{awaitingApproval}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-error-light rounded-lg"><AlertTriangle className="w-6 h-6 text-brand-error" /></div><div><p className="text-sm text-muted-foreground">Overdue Bills</p><p className="text-2xl" style={{ fontWeight: 700 }}>{entityBills.filter(b => b.status === 'overdue').length}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-success-light rounded-lg"><FileCheck className="w-6 h-6 text-brand-success" /></div><div><p className="text-sm text-muted-foreground">Open POs</p><p className="text-2xl" style={{ fontWeight: 700 }}>{entityPOs.filter(po => !['received', 'cancelled'].includes(po.status)).length}</p></div></div></CardContent></Card>
      </div>

      <Tabs defaultValue="bills">
        <TabsList>
          <TabsTrigger value="bills">Bills ({entityBills.length})</TabsTrigger>
          <TabsTrigger value="purchase-orders">Purchase Orders ({entityPOs.length})</TabsTrigger>
          <TabsTrigger value="suppliers">Suppliers ({entitySuppliers.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="bills" className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search bills..." className="pl-9" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
          </div>
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Bill #</TableHead><TableHead>Supplier</TableHead><TableHead>Date</TableHead>
                <TableHead>Due Date</TableHead><TableHead>Status</TableHead><TableHead>Match</TableHead>
                <TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filteredBills.map(bill => (
                  <TableRow key={bill.id}>
                    <TableCell style={{ fontWeight: 500 }}>{bill.number}</TableCell>
                    <TableCell>{bill.supplierName}</TableCell>
                    <TableCell className="text-muted-foreground">{bill.date}</TableCell>
                    <TableCell className="text-muted-foreground">{bill.dueDate}</TableCell>
                    <TableCell>{billStatusBadge(bill.status)}</TableCell>
                    <TableCell>{matchBadge(bill.matchStatus)}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(bill.total)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        {bill.status === 'awaiting_approval' && (
                          <Button size="sm" variant="outline" className="h-7 text-xs" disabled={loadingIds.has(bill.id)} onClick={() => handleStatusChange(bill.id, 'approved')}>
                            {loadingIds.has(bill.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Approve
                          </Button>
                        )}
                        {bill.status === 'approved' && (
                          <Button size="sm" variant="outline" className="h-7 text-xs" disabled={loadingIds.has(bill.id)} onClick={() => handleStatusChange(bill.id, 'paid')}>
                            {loadingIds.has(bill.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Pay
                          </Button>
                        )}
                        {bill.status === 'draft' && (
                          <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(bill.id)} onClick={() => setDeleteTarget({ type: 'bill', id: bill.id, name: bill.number })}>
                            <Trash2 className="h-3 w-3" />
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

        <TabsContent value="purchase-orders">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>PO #</TableHead><TableHead>Supplier</TableHead><TableHead>Date</TableHead>
                <TableHead>Status</TableHead><TableHead>Approval</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityPOs.map(po => (
                  <TableRow key={po.id}>
                    <TableCell style={{ fontWeight: 500 }}>{po.number}</TableCell>
                    <TableCell>{po.supplierName}</TableCell>
                    <TableCell className="text-muted-foreground">{po.date}</TableCell>
                    <TableCell><Badge className="bg-brand-primary-light text-brand-primary border-0 text-xs">{po.status.charAt(0).toUpperCase() + po.status.slice(1)}</Badge></TableCell>
                    <TableCell><Badge className={`text-xs border-0 ${po.approvalStatus === 'approved' ? 'bg-brand-success-light text-brand-success' : po.approvalStatus === 'pending' ? 'bg-brand-warning-light text-brand-warning' : 'bg-brand-error-light text-brand-error'}`}>{po.approvalStatus.charAt(0).toUpperCase() + po.approvalStatus.slice(1)}</Badge></TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(po.total)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        {po.status === 'draft' && po.approvalStatus === 'approved' && (
                          <Button size="sm" variant="outline" className="h-7 text-xs" disabled={loadingIds.has(po.id)} onClick={() => handlePOStatusChange(po.id, 'sent')}>
                            {loadingIds.has(po.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Send
                          </Button>
                        )}
                        {po.status === 'sent' && (
                          <Button size="sm" variant="outline" className="h-7 text-xs" disabled={loadingIds.has(po.id)} onClick={() => handlePOStatusChange(po.id, 'received')}>
                            {loadingIds.has(po.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Receive
                          </Button>
                        )}
                        {po.status === 'draft' && (
                          <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(po.id)} onClick={() => setDeleteTarget({ type: 'po', id: po.id, name: po.number })}>
                            <Trash2 className="h-3 w-3" />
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

        <TabsContent value="suppliers">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Supplier</TableHead><TableHead>Email</TableHead><TableHead>Phone</TableHead>
                <TableHead>Outstanding</TableHead><TableHead>Payment Terms</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entitySuppliers.map(s => (
                  <TableRow key={s.id}>
                    <TableCell style={{ fontWeight: 500 }}>{s.name}</TableCell>
                    <TableCell className="text-muted-foreground">{s.email}</TableCell>
                    <TableCell className="text-muted-foreground">{s.phone || '-'}</TableCell>
                    <TableCell style={{ fontWeight: 500 }}>{fmt(s.outstandingBalance)}</TableCell>
                    <TableCell className="text-muted-foreground">Net {s.paymentTerms}</TableCell>
                    <TableCell><Badge className="bg-brand-success-light text-brand-success border-0 text-xs">Active</Badge></TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleEditSupplier(s)}><Pencil className="h-3 w-3" /></Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(s.id)} onClick={() => setDeleteTarget({ type: 'supplier', id: s.id, name: s.name })}><Trash2 className="h-3 w-3" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      <FormDialog open={showBill} onClose={() => setShowBill(false)} title="New Bill" onSubmit={handleCreateBill} loading={loading} wide>
        <div className="space-y-4">
          <div><Label>Supplier</Label>
            <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={billForm.supplierId} onChange={e => setBillForm(f => ({ ...f, supplierId: e.target.value }))}>
              <option value="">Select supplier...</option>
              {entitySuppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div><Label>Description</Label><Input className="mt-1.5" value={billForm.description} onChange={e => setBillForm(f => ({ ...f, description: e.target.value }))} /></div>
          <div className="grid grid-cols-3 gap-4">
            <div><Label>Quantity</Label><Input type="number" className="mt-1.5" value={billForm.quantity} onChange={e => setBillForm(f => ({ ...f, quantity: e.target.value }))} /></div>
            <div><Label>Unit Price</Label><Input type="number" className="mt-1.5" value={billForm.unitPrice} onChange={e => setBillForm(f => ({ ...f, unitPrice: e.target.value }))} /></div>
            <div><Label>Tax Rate (%)</Label><Input type="number" className="mt-1.5" value={billForm.taxRate} onChange={e => setBillForm(f => ({ ...f, taxRate: e.target.value }))} /></div>
          </div>
        </div>
      </FormDialog>

      <FormDialog open={showPO} onClose={() => setShowPO(false)} title="New Purchase Order" onSubmit={handleCreatePO} loading={loading}>
        <div className="space-y-4">
          <div><Label>Supplier</Label>
            <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={poForm.supplierId} onChange={e => setPoForm(f => ({ ...f, supplierId: e.target.value }))}>
              <option value="">Select supplier...</option>
              {entitySuppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div><Label>Total Amount</Label><Input type="number" className="mt-1.5" value={poForm.total} onChange={e => setPoForm(f => ({ ...f, total: e.target.value }))} /></div>
        </div>
      </FormDialog>

      <FormDialog open={showSupplier || !!editSupplier} onClose={() => { setShowSupplier(false); setEditSupplier(null); setSupForm({ name: '', email: '', phone: '', paymentTerms: '30' }); }} title={editSupplier ? 'Edit Supplier' : 'New Supplier'} onSubmit={editSupplier ? handleUpdateSupplier : handleCreateSupplier} loading={loading} submitLabel={editSupplier ? 'Update' : 'Save'}>
        <div className="space-y-4">
          <div><Label>Name</Label><Input className="mt-1.5" value={supForm.name} onChange={e => setSupForm(f => ({ ...f, name: e.target.value }))} /></div>
          <div><Label>Email</Label><Input type="email" className="mt-1.5" value={supForm.email} onChange={e => setSupForm(f => ({ ...f, email: e.target.value }))} /></div>
          <div><Label>Phone</Label><Input className="mt-1.5" value={supForm.phone} onChange={e => setSupForm(f => ({ ...f, phone: e.target.value }))} /></div>
          <div><Label>Payment Terms (days)</Label><Input type="number" className="mt-1.5" value={supForm.paymentTerms} onChange={e => setSupForm(f => ({ ...f, paymentTerms: e.target.value }))} /></div>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'bill') handleDeleteBill(deleteTarget.id);
          else if (deleteTarget.type === 'po') handleDeletePO(deleteTarget.id);
          else handleDeleteSupplier(deleteTarget.id);
        }}
        title={`Delete ${deleteTarget?.type === 'bill' ? 'Bill' : deleteTarget?.type === 'po' ? 'Purchase Order' : 'Supplier'}?`}
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        loading={deleteLoading}
      />
    </div>
  );
}