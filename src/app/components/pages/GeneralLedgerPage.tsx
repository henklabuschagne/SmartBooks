import { useState } from 'react';
import { BookOpen, Plus, Search, Loader2, Send, RotateCcw, Lock, Unlock, Pencil, Trash2, RefreshCw, Pause, Play } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { useAppStore } from '../../hooks/useAppStore';
import { FormDialog } from '../shared/FormDialog';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { toast } from 'sonner';
import type { AccountType } from '../../types/finance.types';

export function GeneralLedgerPage() {
  const { accounts, journals, periods, recurringSchedules, selectedEntityId, selectedEntity, actions } = useAppStore('accounts', 'journals', 'periods', 'recurringSchedules', 'entities');
  const [searchTerm, setSearchTerm] = useState('');
  const [postingId, setPostingId] = useState<string | null>(null);
  const [showAccount, setShowAccount] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [acctForm, setAcctForm] = useState({ code: '', name: '', type: 'asset' as AccountType, description: '' });
  const [editAccount, setEditAccount] = useState<import('../../types/finance.types').Account | null>(null);
  const [jeForm, setJeForm] = useState({ description: '', debitAccountId: '', creditAccountId: '', amount: '' });
  const [showRecurring, setShowRecurring] = useState(false);
  const [recForm, setRecForm] = useState({ name: '', description: '', frequency: 'monthly' as 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly', startDate: '2026-03-17', amount: '', debitAccountId: '', creditAccountId: '' });
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const entityAccounts = accounts.filter(a => a.entityId === selectedEntityId);
  const entityJournals = journals.filter(j => j.entityId === selectedEntityId);
  const entityPeriods = periods.filter(p => p.entityId === selectedEntityId);
  const entityRecurring = recurringSchedules.filter(r => r.entityId === selectedEntityId && r.type === 'journal');

  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedEntity?.currency || 'USD', minimumFractionDigits: 0 }).format(n);

  const filteredAccounts = entityAccounts.filter(a =>
    a.name.toLowerCase().includes(searchTerm.toLowerCase()) || a.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handlePostJournal = async (id: string) => {
    setPostingId(id);
    const result = await actions.postJournal(id);
    setPostingId(null);
    if (result.success) toast.success('Journal posted');
    else toast.error(result.error.message);
  };

  const handleReverseJournal = async (id: string) => {
    setPostingId(id);
    const result = await actions.reverseJournal(id);
    setPostingId(null);
    if (result.success) toast.success('Journal reversed');
    else toast.error(result.error.message);
  };

  const handlePeriodAction = async (id: string, status: 'open' | 'closed' | 'locked') => {
    const result = await actions.updatePeriodStatus(id, status);
    if (result.success) toast.success(`Period ${status}`);
    else toast.error(result.error.message);
  };

  const handleCreateAccount = async () => {
    setLoading(true);
    const result = await actions.createAccount({
      entityId: selectedEntityId, code: acctForm.code, name: acctForm.name, type: acctForm.type,
      currency: selectedEntity?.currency || 'USD', isActive: true, balance: 0, description: acctForm.description,
    });
    setLoading(false);
    if (result.success) { toast.success('Account created'); setShowAccount(false); setAcctForm({ code: '', name: '', type: 'asset', description: '' }); }
    else toast.error(result.error.message);
  };

  const handleEditAccount = (a: import('../../types/finance.types').Account) => {
    setEditAccount(a);
    setAcctForm({ code: a.code, name: a.name, type: a.type, description: a.description || '' });
  };

  const handleUpdateAccount = async () => {
    if (!editAccount) return;
    setLoading(true);
    const result = await actions.updateAccount(editAccount.id, {
      code: acctForm.code, name: acctForm.name, type: acctForm.type, description: acctForm.description,
    });
    setLoading(false);
    if (result.success) { toast.success('Account updated'); setEditAccount(null); setAcctForm({ code: '', name: '', type: 'asset', description: '' }); }
    else toast.error(result.error.message);
  };

  const handleDeleteAccount = async (id: string) => {
    setDeleteLoading(true);
    const result = await actions.deleteAccount(id);
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Account deleted');
    else toast.error(result.error.message);
  };

  const handleCreateJournal = async () => {
    setLoading(true);
    const amount = parseFloat(jeForm.amount) || 0;
    const debitAcct = entityAccounts.find(a => a.id === jeForm.debitAccountId);
    const creditAcct = entityAccounts.find(a => a.id === jeForm.creditAccountId);
    const num = `JE-${String(journals.length + 1).padStart(3, '0')}`;
    const result = await actions.createJournal({
      entityId: selectedEntityId, number: num, date: new Date().toISOString().split('T')[0],
      description: jeForm.description, status: 'draft', createdBy: 'Jane Doe', createdAt: new Date().toISOString(),
      lines: [
        { id: Math.random().toString(36).substring(2), accountId: jeForm.debitAccountId, accountCode: debitAcct?.code || '', accountName: debitAcct?.name || '', debit: amount, credit: 0 },
        { id: Math.random().toString(36).substring(2), accountId: jeForm.creditAccountId, accountCode: creditAcct?.code || '', accountName: creditAcct?.name || '', debit: 0, credit: amount },
      ],
    });
    setLoading(false);
    if (result.success) { toast.success(`Journal ${num} created`); setShowJournal(false); setJeForm({ description: '', debitAccountId: '', creditAccountId: '', amount: '' }); }
    else toast.error(result.error.message);
  };

  const handleCreateRecurring = async () => {
    setLoading(true);
    const result = await actions.createRecurringSchedule({
      entityId: selectedEntityId, type: 'journal', name: recForm.name,
      templateDescription: recForm.description, frequency: recForm.frequency,
      startDate: recForm.startDate, nextRunDate: recForm.startDate,
      amount: parseFloat(recForm.amount) || 0, currency: selectedEntity?.currency || 'USD',
      status: 'active', runCount: 0, templateData: { debitAccountId: recForm.debitAccountId, creditAccountId: recForm.creditAccountId },
    });
    setLoading(false);
    if (result.success) { toast.success('Recurring journal created'); setShowRecurring(false); setRecForm({ name: '', description: '', frequency: 'monthly', startDate: '2026-03-17', amount: '', debitAccountId: '', creditAccountId: '' }); }
    else toast.error(result.error.message);
  };

  const handleToggleRecurring = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.toggleRecurringSchedule(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    if (result.success) toast.success('Schedule updated');
    else toast.error(result.error.message);
  };

  const handleDeleteRecurring = async (id: string) => {
    setDeleteLoading(true);
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.deleteRecurringSchedule(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Schedule deleted');
    else toast.error(result.error.message);
  };

  const handleRunNowRecurring = async (r: import('../../types/finance.types').RecurringSchedule) => {
    setLoadingIds(prev => new Set(prev).add(r.id));
    const debitAcct = entityAccounts.find(a => a.id === r.templateData?.debitAccountId);
    const creditAcct = entityAccounts.find(a => a.id === r.templateData?.creditAccountId);
    const num = `JE-${String(journals.length + 1).padStart(3, '0')}`;
    const result = await actions.createJournal({
      entityId: selectedEntityId, number: num, date: new Date().toISOString().split('T')[0],
      description: `[Auto] ${r.templateDescription || r.name}`, status: 'draft', createdBy: 'Recurring Schedule',
      createdAt: new Date().toISOString(),
      lines: [
        { id: Math.random().toString(36).substring(2), accountId: r.templateData?.debitAccountId || '', accountCode: debitAcct?.code || '', accountName: debitAcct?.name || 'Debit', debit: r.amount, credit: 0 },
        { id: Math.random().toString(36).substring(2), accountId: r.templateData?.creditAccountId || '', accountCode: creditAcct?.code || '', accountName: creditAcct?.name || 'Credit', debit: 0, credit: r.amount },
      ],
    });
    await actions.updateRecurringSchedule(r.id, { runCount: r.runCount + 1, lastRunDate: new Date().toISOString().split('T')[0] });
    setLoadingIds(prev => { const n = new Set(prev); n.delete(r.id); return n; });
    if (result.success) toast.success(`Journal ${num} created from "${r.name}"`);
  };

  const accountTypeBadge = (type: string) => {
    const colors: Record<string, string> = { asset: 'bg-brand-primary-light text-brand-primary', liability: 'bg-brand-error-light text-brand-error', equity: 'bg-brand-success-light text-brand-success', revenue: 'bg-brand-success-light text-brand-success', expense: 'bg-brand-warning-light text-brand-warning' };
    return <Badge className={`${colors[type] || ''} border-0 text-xs`}>{type.charAt(0).toUpperCase() + type.slice(1)}</Badge>;
  };

  const totalAssets = entityAccounts.filter(a => a.type === 'asset').reduce((s, a) => s + a.balance, 0);
  const totalLiabilities = entityAccounts.filter(a => a.type === 'liability').reduce((s, a) => s + a.balance, 0);
  const totalEquity = entityAccounts.filter(a => a.type === 'equity').reduce((s, a) => s + a.balance, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>General Ledger</h1>
          <p className="text-muted-foreground">Chart of accounts, journals, and period management</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setShowAccount(true)}><Plus className="h-4 w-4" /> New Account</Button>
          <Button className="gap-2" onClick={() => setShowJournal(true)}><Plus className="h-4 w-4" /> New Journal Entry</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-primary-light rounded-lg"><BookOpen className="w-6 h-6 text-brand-primary" /></div><div><p className="text-sm text-muted-foreground">Total Assets</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalAssets)}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Total Liabilities</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalLiabilities)}</p></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Total Equity</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalEquity)}</p></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Accounts</p><p className="text-2xl" style={{ fontWeight: 700 }}>{entityAccounts.length}</p><p className="text-xs text-muted-foreground mt-1">{entityAccounts.filter(a => a.isActive).length} active</p></CardContent></Card>
      </div>

      <Tabs defaultValue="chart-of-accounts">
        <TabsList>
          <TabsTrigger value="chart-of-accounts">Chart of Accounts ({entityAccounts.length})</TabsTrigger>
          <TabsTrigger value="journals">Journal Entries ({entityJournals.length})</TabsTrigger>
          <TabsTrigger value="periods">Fiscal Periods</TabsTrigger>
          <TabsTrigger value="recurring">Recurring Journals ({entityRecurring.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="chart-of-accounts" className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search accounts..." className="pl-9" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
          </div>
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>Type</TableHead>
                <TableHead>Currency</TableHead><TableHead className="text-right">Balance</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filteredAccounts.map(acct => (
                  <TableRow key={acct.id} className="cursor-pointer">
                    <TableCell style={{ fontWeight: 500 }}>{acct.code}</TableCell>
                    <TableCell>{acct.name}</TableCell>
                    <TableCell>{accountTypeBadge(acct.type)}</TableCell>
                    <TableCell className="text-muted-foreground">{acct.currency}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(acct.balance)}</TableCell>
                    <TableCell><Badge className={`text-xs border-0 ${acct.isActive ? 'bg-brand-success-light text-brand-success' : 'bg-muted text-muted-foreground'}`}>{acct.isActive ? 'Active' : 'Inactive'}</Badge></TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleEditAccount(acct)}><Pencil className="h-3 w-3" /></Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" onClick={() => setDeleteTarget({ type: 'account', id: acct.id, name: `${acct.code} - ${acct.name}` })}><Trash2 className="h-3 w-3" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="journals">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Number</TableHead><TableHead>Date</TableHead><TableHead>Description</TableHead>
                <TableHead>Status</TableHead><TableHead className="text-right">Total</TableHead>
                <TableHead>Created By</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityJournals.map(j => {
                  const total = j.lines.reduce((s, l) => s + l.debit, 0);
                  return (
                    <TableRow key={j.id}>
                      <TableCell style={{ fontWeight: 500 }}>{j.number}</TableCell>
                      <TableCell className="text-muted-foreground">{j.date}</TableCell>
                      <TableCell>{j.description}</TableCell>
                      <TableCell>
                        <Badge className={`text-xs border-0 ${j.status === 'posted' ? 'bg-brand-success-light text-brand-success' : j.status === 'draft' ? 'bg-brand-warning-light text-brand-warning' : 'bg-muted text-muted-foreground'}`}>
                          {j.status.charAt(0).toUpperCase() + j.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(total)}</TableCell>
                      <TableCell className="text-muted-foreground">{j.createdBy}</TableCell>
                      <TableCell className="text-right">
                        {j.status === 'draft' && (
                          <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" disabled={postingId === j.id} onClick={() => handlePostJournal(j.id)}>
                            {postingId === j.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />} Post
                          </Button>
                        )}
                        {j.status === 'posted' && (
                          <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" disabled={postingId === j.id} onClick={() => handleReverseJournal(j.id)}>
                            {postingId === j.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />} Reverse
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="periods">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Period</TableHead><TableHead>Start Date</TableHead><TableHead>End Date</TableHead>
                <TableHead>Year</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityPeriods.map(p => (
                  <TableRow key={p.id}>
                    <TableCell style={{ fontWeight: 500 }}>{p.name}</TableCell>
                    <TableCell className="text-muted-foreground">{p.startDate}</TableCell>
                    <TableCell className="text-muted-foreground">{p.endDate}</TableCell>
                    <TableCell>{p.year}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs border-0 ${p.status === 'open' ? 'bg-brand-success-light text-brand-success' : p.status === 'closed' ? 'bg-muted text-muted-foreground' : 'bg-brand-error-light text-brand-error'}`}>
                        {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {p.status === 'open' && (
                        <div className="flex gap-1 justify-end">
                          <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" onClick={() => handlePeriodAction(p.id, 'closed')}>
                            <Lock className="h-3 w-3" /> Close
                          </Button>
                          <Button size="sm" variant="outline" className="gap-1 h-7 text-xs text-brand-error" onClick={() => handlePeriodAction(p.id, 'locked')}>
                            <Lock className="h-3 w-3" /> Lock
                          </Button>
                        </div>
                      )}
                      {p.status === 'closed' && (
                        <div className="flex gap-1 justify-end">
                          <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" onClick={() => handlePeriodAction(p.id, 'open')}>
                            <Unlock className="h-3 w-3" /> Reopen
                          </Button>
                          <Button size="sm" variant="outline" className="gap-1 h-7 text-xs text-brand-error" onClick={() => handlePeriodAction(p.id, 'locked')}>
                            <Lock className="h-3 w-3" /> Lock
                          </Button>
                        </div>
                      )}
                      {p.status === 'locked' && (
                        <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" onClick={() => handlePeriodAction(p.id, 'open')}>
                          <Unlock className="h-3 w-3" /> Unlock
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="recurring">
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button size="sm" className="gap-2" onClick={() => setShowRecurring(true)}><Plus className="h-4 w-4" /> New Recurring Journal</Button>
            </div>
            <Card>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Name</TableHead><TableHead>Description</TableHead><TableHead>Frequency</TableHead>
                  <TableHead>Next Run</TableHead><TableHead className="text-right">Amount</TableHead>
                  <TableHead>Runs</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {entityRecurring.map(r => (
                    <TableRow key={r.id}>
                      <TableCell style={{ fontWeight: 500 }}>{r.name}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">{r.templateDescription}</TableCell>
                      <TableCell><Badge className="bg-brand-primary-light text-brand-primary border-0 text-xs">{r.frequency.charAt(0).toUpperCase() + r.frequency.slice(1)}</Badge></TableCell>
                      <TableCell className="text-muted-foreground">{r.nextRunDate}</TableCell>
                      <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(r.amount)}</TableCell>
                      <TableCell className="text-muted-foreground">{r.runCount}</TableCell>
                      <TableCell>
                        <Badge className={`text-xs border-0 ${r.status === 'active' ? 'bg-brand-success-light text-brand-success' : r.status === 'paused' ? 'bg-brand-warning-light text-brand-warning' : 'bg-muted text-muted-foreground'}`}>
                          {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          <Button size="sm" variant="outline" className="h-7 text-xs gap-1" disabled={loadingIds.has(r.id)} onClick={() => handleRunNowRecurring(r)}>
                            {loadingIds.has(r.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />} Run Now
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs" disabled={loadingIds.has(r.id)} onClick={() => handleToggleRecurring(r.id)}>
                            {r.status === 'active' ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(r.id)} onClick={() => setDeleteTarget({ type: 'recurring', id: r.id, name: r.name })}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {entityRecurring.length === 0 && (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      <RefreshCw className="h-6 w-6 mx-auto mb-2 opacity-50" />
                      No recurring journals configured. Create one to automate periodic journal entries.
                    </TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <FormDialog open={showRecurring} onClose={() => setShowRecurring(false)} title="New Recurring Journal" onSubmit={handleCreateRecurring} loading={loading} wide>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Schedule Name</Label><Input className="mt-1.5" value={recForm.name} onChange={e => setRecForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Monthly Depreciation" /></div>
            <div><Label>Frequency</Label>
              <Select value={recForm.frequency} onValueChange={v => setRecForm(f => ({ ...f, frequency: v as any }))}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem><SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem><SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div><Label>Description</Label><Input className="mt-1.5" value={recForm.description} onChange={e => setRecForm(f => ({ ...f, description: e.target.value }))} placeholder="e.g. Post monthly depreciation for fixed assets" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Start Date</Label><Input type="date" className="mt-1.5" value={recForm.startDate} onChange={e => setRecForm(f => ({ ...f, startDate: e.target.value }))} /></div>
            <div><Label>Amount</Label><Input type="number" className="mt-1.5" value={recForm.amount} onChange={e => setRecForm(f => ({ ...f, amount: e.target.value }))} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Debit Account</Label>
              <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={recForm.debitAccountId} onChange={e => setRecForm(f => ({ ...f, debitAccountId: e.target.value }))}>
                <option value="">Select account...</option>
                {entityAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
              </select>
            </div>
            <div><Label>Credit Account</Label>
              <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={recForm.creditAccountId} onChange={e => setRecForm(f => ({ ...f, creditAccountId: e.target.value }))}>
                <option value="">Select account...</option>
                {entityAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
              </select>
            </div>
          </div>
        </div>
      </FormDialog>

      <FormDialog open={showAccount || !!editAccount} onClose={() => { setShowAccount(false); setEditAccount(null); setAcctForm({ code: '', name: '', type: 'asset', description: '' }); }} title={editAccount ? 'Edit Account' : 'New Account'} onSubmit={editAccount ? handleUpdateAccount : handleCreateAccount} loading={loading} submitLabel={editAccount ? 'Update' : 'Save'}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Account Code</Label><Input className="mt-1.5" value={acctForm.code} onChange={e => setAcctForm(f => ({ ...f, code: e.target.value }))} placeholder="e.g. 1300" /></div>
            <div><Label>Account Type</Label>
              <Select value={acctForm.type} onValueChange={v => setAcctForm(f => ({ ...f, type: v as AccountType }))}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="asset">Asset</SelectItem><SelectItem value="liability">Liability</SelectItem><SelectItem value="equity">Equity</SelectItem><SelectItem value="revenue">Revenue</SelectItem><SelectItem value="expense">Expense</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <div><Label>Account Name</Label><Input className="mt-1.5" value={acctForm.name} onChange={e => setAcctForm(f => ({ ...f, name: e.target.value }))} /></div>
          <div><Label>Description</Label><Input className="mt-1.5" value={acctForm.description} onChange={e => setAcctForm(f => ({ ...f, description: e.target.value }))} /></div>
        </div>
      </FormDialog>

      <FormDialog open={showJournal} onClose={() => setShowJournal(false)} title="New Journal Entry" onSubmit={handleCreateJournal} loading={loading} wide>
        <div className="space-y-4">
          <div><Label>Description</Label><Input className="mt-1.5" value={jeForm.description} onChange={e => setJeForm(f => ({ ...f, description: e.target.value }))} placeholder="e.g. Monthly accrual" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Debit Account</Label>
              <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={jeForm.debitAccountId} onChange={e => setJeForm(f => ({ ...f, debitAccountId: e.target.value }))}>
                <option value="">Select account...</option>
                {entityAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
              </select>
            </div>
            <div><Label>Credit Account</Label>
              <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={jeForm.creditAccountId} onChange={e => setJeForm(f => ({ ...f, creditAccountId: e.target.value }))}>
                <option value="">Select account...</option>
                {entityAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
              </select>
            </div>
          </div>
          <div><Label>Amount</Label><Input type="number" className="mt-1.5" value={jeForm.amount} onChange={e => setJeForm(f => ({ ...f, amount: e.target.value }))} /></div>
          {jeForm.amount && jeForm.debitAccountId && jeForm.creditAccountId && (
            <div className="bg-muted/50 p-4 rounded-lg text-sm">
              <p style={{ fontWeight: 500 }} className="mb-2">Preview</p>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <span className="text-muted-foreground">Account</span><span className="text-right">Debit</span><span className="text-right">Credit</span>
                <span>{entityAccounts.find(a => a.id === jeForm.debitAccountId)?.name}</span><span className="text-right">{fmt(parseFloat(jeForm.amount))}</span><span className="text-right">-</span>
                <span>{entityAccounts.find(a => a.id === jeForm.creditAccountId)?.name}</span><span className="text-right">-</span><span className="text-right">{fmt(parseFloat(jeForm.amount))}</span>
              </div>
            </div>
          )}
        </div>
      </FormDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'account') handleDeleteAccount(deleteTarget.id);
          else handleDeleteRecurring(deleteTarget.id);
        }}
        title={`Delete ${deleteTarget?.type === 'account' ? 'Account' : 'Recurring Schedule'}?`}
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        loading={deleteLoading}
      />
    </div>
  );
}