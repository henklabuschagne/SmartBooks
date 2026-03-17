import { useState, useCallback } from 'react';
import { Landmark, RefreshCw, CheckCircle2, ArrowUpRight, ArrowDownRight, Loader2, Settings, ArrowLeftRight, X, GripVertical, Link2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Switch } from '../ui/switch';
import { useAppStore } from '../../hooks/useAppStore';
import { FormDialog } from '../shared/FormDialog';
import { toast } from 'sonner';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import type { BankTransaction } from '../../types/finance.types';

const DRAG_TYPE = 'BANK_TXN';

function DraggableTxnRow({ txn, fmt }: { txn: BankTransaction; fmt: (n: number) => string }) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: DRAG_TYPE,
    item: { id: txn.id, amount: txn.amount, description: txn.description },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  }), [txn.id]);

  return (
    <div ref={drag} className={`flex items-center gap-3 p-3 rounded-lg border cursor-grab active:cursor-grabbing transition-all ${isDragging ? 'opacity-40 scale-95' : 'hover:bg-muted/50 bg-background'}`}>
      <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm truncate" style={{ fontWeight: 500 }}>{txn.description}</p>
        <p className="text-xs text-muted-foreground">{txn.date} &middot; {txn.reference}</p>
      </div>
      <span className={`text-sm shrink-0 ${txn.amount >= 0 ? 'text-brand-success' : 'text-brand-error'}`} style={{ fontWeight: 600 }}>
        {txn.amount >= 0 ? '+' : ''}{fmt(txn.amount)}
      </span>
    </div>
  );
}

function DropTarget({ item, type, fmt, onMatch }: { item: { id: string; name: string; amount: number; reference: string }; type: 'invoice' | 'bill'; fmt: (n: number) => string; onMatch: (bankTxnId: string, matchedId: string) => void }) {
  const [{ isOver, canDrop }, drop] = useDrop(() => ({
    accept: DRAG_TYPE,
    drop: (dragItem: { id: string }) => {
      onMatch(dragItem.id, item.id);
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop(),
    }),
  }), [item.id, onMatch]);

  return (
    <div ref={drop} className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${isOver && canDrop ? 'border-brand-primary bg-brand-primary-light border-2 scale-[1.02]' : canDrop ? 'border-dashed border-muted-foreground/40' : 'border-transparent bg-muted/30'}`}>
      <Link2 className={`h-4 w-4 shrink-0 ${isOver ? 'text-brand-primary' : 'text-muted-foreground'}`} />
      <div className="flex-1 min-w-0">
        <p className="text-sm truncate" style={{ fontWeight: 500 }}>{item.name}</p>
        <p className="text-xs text-muted-foreground">{item.reference}</p>
      </div>
      <Badge variant="outline" className="text-xs shrink-0">{type === 'invoice' ? 'Invoice' : 'Bill'}</Badge>
      <span className={`text-sm shrink-0 ${type === 'invoice' ? 'text-brand-success' : 'text-brand-error'}`} style={{ fontWeight: 600 }}>
        {fmt(item.amount)}
      </span>
    </div>
  );
}

export function BankingPage() {
  const { bankAccounts, bankTransactions, reconciliationRules, transfers, invoices, bills, selectedEntityId, selectedEntity, actions } = useAppStore('bankAccounts', 'bankTransactions', 'reconciliationRules', 'transfers', 'invoices', 'bills', 'entities');
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [showTransfer, setShowTransfer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tfForm, setTfForm] = useState({ fromAccountId: '', toAccountId: '', amount: '', reference: '' });

  const entityAccounts = bankAccounts.filter(ba => ba.entityId === selectedEntityId);
  const entityRules = reconciliationRules.filter(r => r.entityId === selectedEntityId);
  const entityTransfers = transfers.filter(t => t.entityId === selectedEntityId);
  const activeAccountId = selectedAccount || entityAccounts[0]?.id;
  const txns = bankTransactions.filter(bt => bt.bankAccountId === activeAccountId);
  const unreconciled = txns.filter(t => t.status === 'unreconciled');

  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedEntity?.currency || 'USD', minimumFractionDigits: 0 }).format(n);

  const handleReconcile = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.reconcileTransaction(id);
    setLoadingIds(prev => { const next = new Set(prev); next.delete(id); return next; });
    if (result.success) toast.success('Transaction reconciled');
    else toast.error(result.error.message);
  };

  const handleExclude = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.excludeTransaction(id);
    setLoadingIds(prev => { const next = new Set(prev); next.delete(id); return next; });
    if (result.success) toast.success('Transaction excluded');
  };

  const handleToggleRule = async (id: string) => {
    const result = await actions.toggleReconciliationRule(id);
    if (result.success) toast.success('Rule updated');
  };

  const handleCreateTransfer = async () => {
    setLoading(true);
    const result = await actions.createTransfer({
      entityId: selectedEntityId, fromAccountId: tfForm.fromAccountId, toAccountId: tfForm.toAccountId,
      amount: parseFloat(tfForm.amount) || 0, date: new Date().toISOString().split('T')[0],
      reference: tfForm.reference || `TRF-${String(transfers.length + 1).padStart(3, '0')}`, status: 'completed',
    });
    setLoading(false);
    if (result.success) { toast.success('Transfer completed'); setShowTransfer(false); setTfForm({ fromAccountId: '', toAccountId: '', amount: '', reference: '' }); }
  };

  const handleMatchDrop = useCallback(async (bankTxnId: string, matchedId: string) => {
    setLoadingIds(prev => new Set(prev).add(bankTxnId));
    const result = await actions.matchTransaction(bankTxnId, matchedId);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(bankTxnId); return n; });
    if (result.success) toast.success('Transaction matched!');
    else toast.error(result.error.message);
  }, [actions]);

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = { unreconciled: 'bg-brand-warning-light text-brand-warning border-0', matched: 'bg-brand-primary-light text-brand-primary border-0', reconciled: 'bg-brand-success-light text-brand-success border-0', excluded: 'bg-muted text-muted-foreground border-0' };
    return <Badge className={`${styles[status] || ''} text-xs`}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
  };

  // Matchable items for drag-and-drop
  const matchableInvoices = invoices.filter(i => i.entityId === selectedEntityId && ['sent', 'overdue'].includes(i.status)).map(i => ({ id: i.id, name: `${i.number} - ${i.customerName}`, amount: i.total - i.amountPaid, reference: i.number }));
  const matchableBills = bills.filter(b => b.entityId === selectedEntityId && ['approved', 'awaiting_approval'].includes(b.status)).map(b => ({ id: b.id, name: `${b.number} - ${b.supplierName}`, amount: b.total - b.amountPaid, reference: b.number }));

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Banking</h1>
            <p className="text-muted-foreground">Bank accounts, transactions, reconciliation, and matching</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2" onClick={() => setShowTransfer(true)}><ArrowLeftRight className="h-4 w-4" /> Transfer</Button>
            <Button variant="outline" className="gap-2" onClick={() => toast.success('Bank feeds synced (mock)')}><RefreshCw className="h-4 w-4" /> Sync Bank Feeds</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {entityAccounts.map(ba => (
            <Card key={ba.id} className={`cursor-pointer transition-shadow hover:shadow-lg ${activeAccountId === ba.id ? 'border-brand-primary border-2' : ''}`} onClick={() => setSelectedAccount(ba.id)}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-brand-primary-light rounded-lg"><Landmark className="w-5 h-5 text-brand-primary" /></div>
                    <div><p className="text-sm" style={{ fontWeight: 500 }}>{ba.name}</p><p className="text-xs text-muted-foreground">{ba.bankName} &middot; {ba.accountNumber}</p></div>
                  </div>
                </div>
                <p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(ba.balance)}</p>
                <p className="text-xs text-muted-foreground mt-1">Last synced: {ba.lastSyncDate ? new Date(ba.lastSyncDate).toLocaleString() : 'Never'}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="all">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="all">All Transactions</TabsTrigger>
              <TabsTrigger value="unreconciled">Unreconciled ({unreconciled.length})</TabsTrigger>
              <TabsTrigger value="matching">Drag & Match</TabsTrigger>
              <TabsTrigger value="reconciled">Reconciled</TabsTrigger>
              <TabsTrigger value="rules">Rules ({entityRules.length})</TabsTrigger>
              <TabsTrigger value="transfers">Transfers ({entityTransfers.length})</TabsTrigger>
            </TabsList>
          </div>

          {['all', 'unreconciled', 'reconciled'].map(tab => (
            <TabsContent key={tab} value={tab}>
              <Card>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead>Reference</TableHead>
                    <TableHead>Status</TableHead><TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {txns.filter(t => tab === 'all' || t.status === tab).map(txn => (
                      <TableRow key={txn.id}>
                        <TableCell className="text-muted-foreground">{txn.date}</TableCell>
                        <TableCell style={{ fontWeight: 500 }}>{txn.description}</TableCell>
                        <TableCell className="text-muted-foreground">{txn.reference}</TableCell>
                        <TableCell>{statusBadge(txn.status)}</TableCell>
                        <TableCell className={`text-right ${txn.amount >= 0 ? 'text-brand-success' : 'text-brand-error'}`} style={{ fontWeight: 600 }}>
                          <div className="flex items-center justify-end gap-1">
                            {txn.amount >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                            {fmt(Math.abs(txn.amount))}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          {txn.status === 'unreconciled' && (
                            <div className="flex gap-1 justify-end">
                              <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" disabled={loadingIds.has(txn.id)} onClick={() => handleReconcile(txn.id)}>
                                {loadingIds.has(txn.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />} Reconcile
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 text-xs text-muted-foreground" disabled={loadingIds.has(txn.id)} onClick={() => handleExclude(txn.id)}>
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>
          ))}

          {/* ─── Drag & Drop Matching Tab ─────────────────── */}
          <TabsContent value="matching">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left: Draggable bank transactions */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><GripVertical className="h-5 w-5 text-muted-foreground" /> Bank Transactions</CardTitle>
                  <CardDescription>Drag an unreconciled transaction and drop it onto a matching invoice or bill</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 max-h-[500px] overflow-y-auto">
                  {unreconciled.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-brand-success" />
                      <p className="text-sm">All transactions reconciled!</p>
                    </div>
                  )}
                  {unreconciled.map(txn => (
                    <DraggableTxnRow key={txn.id} txn={txn} fmt={fmt} />
                  ))}
                </CardContent>
              </Card>

              {/* Right: Drop targets (invoices & bills) */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Link2 className="h-5 w-5 text-brand-primary" /> Match Targets</CardTitle>
                  <CardDescription>Drop a bank transaction here to create a match</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 max-h-[500px] overflow-y-auto">
                  {matchableInvoices.length > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider" style={{ fontWeight: 500 }}>Outstanding Invoices (Inflows)</p>
                      <div className="space-y-2">
                        {matchableInvoices.map(inv => (
                          <DropTarget key={inv.id} item={inv} type="invoice" fmt={fmt} onMatch={handleMatchDrop} />
                        ))}
                      </div>
                    </div>
                  )}
                  {matchableBills.length > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider" style={{ fontWeight: 500 }}>Outstanding Bills (Outflows)</p>
                      <div className="space-y-2">
                        {matchableBills.map(bill => (
                          <DropTarget key={bill.id} item={bill} type="bill" fmt={fmt} onMatch={handleMatchDrop} />
                        ))}
                      </div>
                    </div>
                  )}
                  {matchableInvoices.length === 0 && matchableBills.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <p className="text-sm">No outstanding invoices or bills to match against</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="rules">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Settings className="h-5 w-5" /> Reconciliation Rules</CardTitle></CardHeader>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Rule Name</TableHead><TableHead>Conditions</TableHead><TableHead>Account</TableHead>
                  <TableHead className="text-right">Matches</TableHead><TableHead className="text-right">Priority</TableHead>
                  <TableHead className="text-right">Active</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {entityRules.map(rule => (
                    <TableRow key={rule.id}>
                      <TableCell style={{ fontWeight: 500 }}>{rule.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{rule.conditions}</TableCell>
                      <TableCell className="text-muted-foreground">{rule.accountId}</TableCell>
                      <TableCell className="text-right">{rule.matchCount}</TableCell>
                      <TableCell className="text-right">{rule.priority}</TableCell>
                      <TableCell className="text-right"><Switch checked={rule.isActive} onCheckedChange={() => handleToggleRule(rule.id)} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="transfers">
            <Card>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Date</TableHead><TableHead>From Account</TableHead><TableHead>To Account</TableHead>
                  <TableHead>Reference</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {entityTransfers.map(tf => (
                    <TableRow key={tf.id}>
                      <TableCell className="text-muted-foreground">{tf.date}</TableCell>
                      <TableCell style={{ fontWeight: 500 }}>{entityAccounts.find(a => a.id === tf.fromAccountId)?.name || tf.fromAccountId}</TableCell>
                      <TableCell style={{ fontWeight: 500 }}>{entityAccounts.find(a => a.id === tf.toAccountId)?.name || tf.toAccountId}</TableCell>
                      <TableCell className="text-muted-foreground">{tf.reference}</TableCell>
                      <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(tf.amount)}</TableCell>
                      <TableCell><Badge className="bg-brand-success-light text-brand-success border-0 text-xs">{tf.status.charAt(0).toUpperCase() + tf.status.slice(1)}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>

        <FormDialog open={showTransfer} onClose={() => setShowTransfer(false)} title="Bank Transfer" onSubmit={handleCreateTransfer} loading={loading} submitLabel="Transfer">
          <div className="space-y-4">
            <div><Label>From Account</Label>
              <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={tfForm.fromAccountId} onChange={e => setTfForm(f => ({ ...f, fromAccountId: e.target.value }))}>
                <option value="">Select account...</option>
                {entityAccounts.map(a => <option key={a.id} value={a.id}>{a.name} ({fmt(a.balance)})</option>)}
              </select>
            </div>
            <div><Label>To Account</Label>
              <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={tfForm.toAccountId} onChange={e => setTfForm(f => ({ ...f, toAccountId: e.target.value }))}>
                <option value="">Select account...</option>
                {entityAccounts.filter(a => a.id !== tfForm.fromAccountId).map(a => <option key={a.id} value={a.id}>{a.name} ({fmt(a.balance)})</option>)}
              </select>
            </div>
            <div><Label>Amount</Label><Input type="number" className="mt-1.5" value={tfForm.amount} onChange={e => setTfForm(f => ({ ...f, amount: e.target.value }))} /></div>
            <div><Label>Reference</Label><Input className="mt-1.5" value={tfForm.reference} onChange={e => setTfForm(f => ({ ...f, reference: e.target.value }))} placeholder="Optional reference" /></div>
          </div>
        </FormDialog>
      </div>
    </DndProvider>
  );
}
