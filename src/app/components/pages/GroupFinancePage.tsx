import { useState } from 'react';
import { Building2, GitBranch, ArrowRightLeft, Globe, Check, Loader2, X, ListChecks, TrendingUp, DollarSign, PieChart as PieChartIcon, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Progress } from '../ui/progress';
import { useAppStore } from '../../hooks/useAppStore';
import { toast } from 'sonner';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, LineChart, Line,
} from 'recharts';

const COLORS = ['#092E50', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

// Mock consolidated data per client
const clientFinancials: Record<string, { revenue: number; expenses: number; assets: number; liabilities: number; equity: number }> = {
  'e1': { revenue: 1124000, expenses: 935000, assets: 812500, liabilities: 91200, equity: 721300 },
  'e2': { revenue: 456000, expenses: 380000, assets: 320000, liabilities: 45000, equity: 275000 },
  'e3': { revenue: 312000, expenses: 265000, assets: 195000, liabilities: 32000, equity: 163000 },
};

// Mock monthly consolidated trend
const consolidatedTrend = [
  { month: 'Oct', revenue: 142000, expenses: 118000, netIncome: 24000 },
  { month: 'Nov', revenue: 156000, expenses: 125000, netIncome: 31000 },
  { month: 'Dec', revenue: 178000, expenses: 142000, netIncome: 36000 },
  { month: 'Jan', revenue: 165000, expenses: 132000, netIncome: 33000 },
  { month: 'Feb', revenue: 189000, expenses: 148000, netIncome: 41000 },
  { month: 'Mar', revenue: 202000, expenses: 158000, netIncome: 44000 },
];

export function GroupFinancePage() {
  const { entities, intercompanyTxns, closeTasks, actions } = useAppStore('entities', 'intercompany', 'closeTasks');
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [icFilter, setIcFilter] = useState<'all' | 'pending' | 'confirmed' | 'eliminated'>('all');

  const pendingIC = intercompanyTxns.filter(t => t.status === 'pending');
  const confirmedIC = intercompanyTxns.filter(t => t.status === 'confirmed');
  const eliminatedIC = intercompanyTxns.filter(t => t.status === 'eliminated');

  const handleConfirmIC = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.confirmIntercompanyTxn(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    if (result.success) toast.success('Transaction confirmed');
  };

  const handleEliminateIC = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.eliminateIntercompanyTxn(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    if (result.success) toast.success('Elimination recorded');
  };

  const handleUpdateTask = async (id: string, status: 'completed' | 'in_progress') => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.updateCloseTaskStatus(id, status);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    if (result.success) toast.success(`Task ${status === 'completed' ? 'completed' : 'started'}`);
  };

  const fmt = (n: number, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 0 }).format(n);

  const tasksByEntity = entities.map(e => ({
    entity: e,
    tasks: closeTasks.filter(t => t.entityId === e.id),
    completed: closeTasks.filter(t => t.entityId === e.id && t.status === 'completed').length,
    total: closeTasks.filter(t => t.entityId === e.id).length,
  }));

  const icStatusBadge = (status: string) => {
    const styles: Record<string, string> = { pending: 'bg-brand-warning-light text-brand-warning', confirmed: 'bg-brand-success-light text-brand-success', eliminated: 'bg-brand-primary-light text-brand-primary' };
    return <Badge className={`text-xs border-0 ${styles[status] || ''}`}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
  };

  const taskStatusBadge = (status: string) => {
    const styles: Record<string, string> = { not_started: 'bg-muted text-muted-foreground', in_progress: 'bg-brand-warning-light text-brand-warning', completed: 'bg-brand-success-light text-brand-success', blocked: 'bg-brand-error-light text-brand-error' };
    return <Badge className={`text-xs border-0 ${styles[status] || ''}`}>{status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</Badge>;
  };

  const totalCompleted = closeTasks.filter(t => t.status === 'completed').length;
  const totalTasks = closeTasks.length;

  // Consolidated figures
  const totalRevenue = Object.values(clientFinancials).reduce((s, f) => s + f.revenue, 0);
  const totalExpenses = Object.values(clientFinancials).reduce((s, f) => s + f.expenses, 0);
  const totalNetIncome = totalRevenue - totalExpenses;
  const totalAssets = Object.values(clientFinancials).reduce((s, f) => s + f.assets, 0);
  const totalEliminations = intercompanyTxns.filter(t => t.status === 'eliminated').reduce((s, t) => s + t.amount, 0);

  // Revenue by client for pie chart
  const revenueByClient = entities.map((e, i) => ({
    name: e.name.replace('Acme Corp ', ''),
    value: clientFinancials[e.id]?.revenue || 0,
    fill: COLORS[i % COLORS.length],
  }));

  // IC flow summary
  const icFlowByPair = intercompanyTxns.reduce((acc, ic) => {
    const key = `${ic.fromEntityName} → ${ic.toEntityName}`;
    if (!acc[key]) acc[key] = { pair: key, total: 0, count: 0, pending: 0 };
    acc[key].total += ic.amount;
    acc[key].count++;
    if (ic.status === 'pending') acc[key].pending++;
    return acc;
  }, {} as Record<string, { pair: string; total: number; count: number; pending: number }>);

  const filteredIC = icFilter === 'all' ? intercompanyTxns : intercompanyTxns.filter(t => t.status === icFilter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Group Consolidation</h1>
          <p className="text-muted-foreground">Multi-client consolidation, intercompany eliminations, and group reporting</p>
        </div>
        <Button className="gap-2" onClick={() => toast.success(`Consolidation run completed (mock). Net income: ${fmt(totalNetIncome)}`)}>
          <Building2 className="h-4 w-4" /> Run Consolidation
        </Button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card><CardContent className="p-5"><div className="flex items-center gap-3"><div className="p-2.5 bg-brand-primary-light rounded-lg"><Building2 className="w-5 h-5 text-brand-primary" /></div><div><p className="text-xs text-muted-foreground">Clients</p><p className="text-xl" style={{ fontWeight: 700 }}>{entities.length}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex items-center gap-3"><div className="p-2.5 bg-brand-success-light rounded-lg"><TrendingUp className="w-5 h-5 text-brand-success" /></div><div><p className="text-xs text-muted-foreground">Consolidated Revenue</p><p className="text-xl" style={{ fontWeight: 700 }}>{fmt(totalRevenue)}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex items-center gap-3"><div className="p-2.5 bg-brand-primary-light rounded-lg"><DollarSign className="w-5 h-5 text-brand-primary" /></div><div><p className="text-xs text-muted-foreground">Net Income</p><p className="text-xl text-brand-success" style={{ fontWeight: 700 }}>{fmt(totalNetIncome)}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex items-center gap-3"><div className="p-2.5 bg-brand-warning-light rounded-lg"><ArrowRightLeft className="w-5 h-5 text-brand-warning" /></div><div><p className="text-xs text-muted-foreground">IC Transactions</p><p className="text-xl" style={{ fontWeight: 700 }}>{intercompanyTxns.length}</p><p className="text-[10px] text-brand-warning">{pendingIC.length} pending</p></div></div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex items-center gap-3"><div className="p-2.5 bg-brand-error-light rounded-lg"><ListChecks className="w-5 h-5 text-brand-error" /></div><div><p className="text-xs text-muted-foreground">Close Progress</p><p className="text-xl" style={{ fontWeight: 700 }}>{totalCompleted}/{totalTasks}</p></div></div></CardContent></Card>
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="intercompany">Intercompany ({intercompanyTxns.length})</TabsTrigger>
          <TabsTrigger value="consolidation">Consolidation</TabsTrigger>
          <TabsTrigger value="close">Group Close ({totalCompleted}/{totalTasks})</TabsTrigger>
        </TabsList>

        {/* ─── Dashboard Tab ──────────────────────────────── */}
        <TabsContent value="dashboard">
          <div className="space-y-6">
            {/* Consolidated Trend + Revenue Pie */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5" /> Consolidated P&L Trend</CardTitle>
                  <CardDescription>Monthly revenue, expenses, and net income across all clients</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={consolidatedTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(value: number) => fmt(value)} />
                      <Legend />
                      <Bar dataKey="revenue" name="Revenue" fill="#092E50" radius={[4, 4, 0, 0]} id="grp-bar-revenue" />
                      <Bar dataKey="expenses" name="Expenses" fill="#E5E7EB" radius={[4, 4, 0, 0]} id="grp-bar-expenses" />
                      <Bar dataKey="netIncome" name="Net Income" fill="#10B981" radius={[4, 4, 0, 0]} id="grp-bar-net" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><PieChartIcon className="h-5 w-5" /> Revenue by Client</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={revenueByClient} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={45} paddingAngle={3} id="grp-pie-rev">
                        {revenueByClient.map((entry, i) => (
                          <Cell key={`grp-cell-${entry.name}-${i}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => fmt(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-2 mt-2">
                    {revenueByClient.map((entry, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: entry.fill }} />
                          <span className="text-muted-foreground">{entry.name}</span>
                        </div>
                        <span style={{ fontWeight: 500 }}>{fmt(entry.value)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Per-client financials */}
            <Card>
              <CardHeader>
                <CardTitle>Client Financial Summary</CardTitle>
                <CardDescription>Revenue, expenses, and net income per client (pre-elimination)</CardDescription>
              </CardHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead>Currency</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">Expenses</TableHead>
                    <TableHead className="text-right">Net Income</TableHead>
                    <TableHead className="text-right">Total Assets</TableHead>
                    <TableHead>Margin</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entities.map(e => {
                    const f = clientFinancials[e.id] || { revenue: 0, expenses: 0, assets: 0, liabilities: 0, equity: 0 };
                    const net = f.revenue - f.expenses;
                    const margin = f.revenue > 0 ? (net / f.revenue) * 100 : 0;
                    return (
                      <TableRow key={e.id}>
                        <TableCell style={{ fontWeight: 500 }}>{e.name}</TableCell>
                        <TableCell><Badge className="bg-brand-primary-light text-brand-primary border-0 text-xs">{e.currency}</Badge></TableCell>
                        <TableCell className="text-right">{fmt(f.revenue, e.currency)}</TableCell>
                        <TableCell className="text-right text-muted-foreground">{fmt(f.expenses, e.currency)}</TableCell>
                        <TableCell className="text-right text-brand-success" style={{ fontWeight: 600 }}>{fmt(net, e.currency)}</TableCell>
                        <TableCell className="text-right">{fmt(f.assets, e.currency)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 min-w-[80px]">
                            <Progress value={margin} className="h-2 [&>div]:bg-brand-success" />
                            <span className="text-xs text-muted-foreground">{margin.toFixed(1)}%</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  <TableRow className="border-t-2">
                    <TableCell style={{ fontWeight: 700 }}>Consolidated Total</TableCell>
                    <TableCell><Badge className="bg-brand-primary text-white border-0 text-xs">USD</Badge></TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 700 }}>{fmt(totalRevenue)}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 700 }}>{fmt(totalExpenses)}</TableCell>
                    <TableCell className="text-right text-brand-success" style={{ fontWeight: 700 }}>{fmt(totalNetIncome)}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 700 }}>{fmt(totalAssets)}</TableCell>
                    <TableCell>
                      <span className="text-xs" style={{ fontWeight: 600 }}>{((totalNetIncome / totalRevenue) * 100).toFixed(1)}%</span>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Card>

            {/* IC summary on dashboard */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Intercompany Flow Summary</CardTitle>
                  <CardDescription>Transaction volume between client entities</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.values(icFlowByPair).map((flow, i) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-lg border">
                        <div>
                          <p className="text-sm" style={{ fontWeight: 500 }}>{flow.pair}</p>
                          <p className="text-xs text-muted-foreground">{flow.count} transactions</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm" style={{ fontWeight: 600 }}>{fmt(flow.total)}</p>
                          {flow.pending > 0 && (
                            <Badge className="bg-brand-warning-light text-brand-warning border-0 text-[10px]">{flow.pending} pending</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Elimination Status</CardTitle>
                  <CardDescription>Progress on intercompany elimination entries</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Total IC Transactions</span>
                      <span style={{ fontWeight: 600 }}>{intercompanyTxns.length}</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-sm bg-brand-warning" />
                          <span>Pending</span>
                        </div>
                        <span style={{ fontWeight: 500 }}>{pendingIC.length}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-sm bg-brand-success" />
                          <span>Confirmed</span>
                        </div>
                        <span style={{ fontWeight: 500 }}>{confirmedIC.length}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-sm bg-brand-primary" />
                          <span>Eliminated</span>
                        </div>
                        <span style={{ fontWeight: 500 }}>{eliminatedIC.length}</span>
                      </div>
                    </div>
                    <Progress
                      value={intercompanyTxns.length > 0 ? (eliminatedIC.length / intercompanyTxns.length) * 100 : 0}
                      className="h-3 [&>div]:bg-brand-primary"
                    />
                    <p className="text-xs text-muted-foreground text-center">
                      {eliminatedIC.length} of {intercompanyTxns.length} eliminated &middot; {fmt(totalEliminations)} total eliminations
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* ─── Intercompany Tab ───────────────────────────── */}
        <TabsContent value="intercompany">
          <div className="space-y-4">
            {/* IC Filter Pills */}
            <div className="flex items-center gap-2">
              {(['all', 'pending', 'confirmed', 'eliminated'] as const).map(f => (
                <Button
                  key={f}
                  size="sm"
                  variant={icFilter === f ? 'default' : 'outline'}
                  className="h-8 text-xs"
                  onClick={() => setIcFilter(f)}
                >
                  {f === 'all' ? `All (${intercompanyTxns.length})` : `${f.charAt(0).toUpperCase() + f.slice(1)} (${intercompanyTxns.filter(t => t.status === f).length})`}
                </Button>
              ))}
            </div>

            <Card>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Date</TableHead><TableHead>From</TableHead><TableHead>To</TableHead>
                  <TableHead>Type</TableHead><TableHead>Description</TableHead>
                  <TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {filteredIC.map(ic => (
                    <TableRow key={ic.id}>
                      <TableCell className="text-muted-foreground">{ic.date}</TableCell>
                      <TableCell style={{ fontWeight: 500 }}>{ic.fromEntityName}</TableCell>
                      <TableCell style={{ fontWeight: 500 }}>{ic.toEntityName}</TableCell>
                      <TableCell><Badge className="bg-brand-primary-light text-brand-primary border-0 text-xs">{ic.type.charAt(0).toUpperCase() + ic.type.slice(1)}</Badge></TableCell>
                      <TableCell className="text-sm">{ic.description}</TableCell>
                      <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(ic.amount, ic.currency)}</TableCell>
                      <TableCell>{icStatusBadge(ic.status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          {ic.status === 'pending' && (
                            <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" disabled={loadingIds.has(ic.id)} onClick={() => handleConfirmIC(ic.id)}>
                              {loadingIds.has(ic.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Confirm
                            </Button>
                          )}
                          {ic.status === 'confirmed' && (
                            <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" disabled={loadingIds.has(ic.id)} onClick={() => handleEliminateIC(ic.id)}>
                              {loadingIds.has(ic.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />} Eliminate
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredIC.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        No {icFilter === 'all' ? '' : icFilter} intercompany transactions found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Card>

            {/* IC Balance by pair */}
            <Card>
              <CardHeader>
                <CardTitle>Intercompany Balances</CardTitle>
                <CardDescription>Net positions between client entities &mdash; these must be eliminated before consolidation</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.values(icFlowByPair).map((flow, i) => (
                    <div key={i} className="p-4 rounded-lg border space-y-2">
                      <div className="flex items-center gap-2">
                        <ArrowRightLeft className="h-4 w-4 text-brand-warning" />
                        <p className="text-sm" style={{ fontWeight: 500 }}>{flow.pair}</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">{flow.count} txns</span>
                        <span className="text-sm" style={{ fontWeight: 600 }}>{fmt(flow.total)}</span>
                      </div>
                      {flow.pending > 0 && (
                        <Badge className="bg-brand-warning-light text-brand-warning border-0 text-xs">{flow.pending} pending confirmation</Badge>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ─── Consolidation Tab ──────────────────────────── */}
        <TabsContent value="consolidation">
          <Card>
            <CardHeader><CardTitle>Consolidated Financial Summary</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-6">
                  {entities.map(e => {
                    const f = clientFinancials[e.id] || { revenue: 0, expenses: 0, assets: 0, liabilities: 0, equity: 0 };
                    return (
                      <Card key={e.id} className="border">
                        <CardContent className="p-4">
                          <p style={{ fontWeight: 600 }}>{e.name}</p>
                          <p className="text-xs text-muted-foreground mb-3">{e.currency}</p>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Revenue</span><span style={{ fontWeight: 500 }}>{fmt(f.revenue, e.currency)}</span></div>
                            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Expenses</span><span style={{ fontWeight: 500 }}>{fmt(f.expenses, e.currency)}</span></div>
                            <div className="border-t pt-2 flex justify-between text-sm"><span style={{ fontWeight: 500 }}>Net Income</span><span className="text-brand-success" style={{ fontWeight: 600 }}>{fmt(f.revenue - f.expenses, e.currency)}</span></div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
                <Card className="bg-brand-primary-light border-brand-primary">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p style={{ fontWeight: 600 }}>Consolidated Total (USD)</p>
                        <p className="text-xs text-muted-foreground">After eliminations & currency translation</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Net Income</p>
                        <p className="text-2xl text-brand-primary" style={{ fontWeight: 700 }}>{fmt(totalNetIncome)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Group Close Tab ────────────────────────────── */}
        <TabsContent value="close">
          <div className="space-y-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <p style={{ fontWeight: 600 }}>March 2026 Close Progress</p>
                  <span className="text-sm text-muted-foreground">{totalCompleted} of {totalTasks} tasks</span>
                </div>
                <Progress value={(totalCompleted / totalTasks) * 100} className="h-3 [&>div]:bg-brand-success" />
              </CardContent>
            </Card>
            {tasksByEntity.filter(te => te.tasks.length > 0).map(({ entity, tasks, completed, total }) => (
              <Card key={entity.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{entity.name}</CardTitle>
                    <Badge className="bg-brand-primary-light text-brand-primary border-0 text-xs">{completed}/{total} complete</Badge>
                  </div>
                </CardHeader>
                <Table>
                  <TableBody>
                    {tasks.map(task => (
                      <TableRow key={task.id}>
                        <TableCell style={{ fontWeight: 500 }}>{task.taskName}</TableCell>
                        <TableCell className="text-muted-foreground">{task.assignee}</TableCell>
                        <TableCell className="text-muted-foreground">{task.dueDate}</TableCell>
                        <TableCell>
                          <Badge className={`text-xs border-0 ${task.priority === 'high' ? 'bg-brand-error-light text-brand-error' : task.priority === 'medium' ? 'bg-brand-warning-light text-brand-warning' : 'bg-muted text-muted-foreground'}`}>
                            {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>{taskStatusBadge(task.status)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-[150px] truncate">{task.notes || ''}</TableCell>
                        <TableCell className="text-right">
                          {task.status !== 'completed' && (
                            <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" disabled={loadingIds.has(task.id)} onClick={() => handleUpdateTask(task.id, task.status === 'not_started' ? 'in_progress' : 'completed')}>
                              {loadingIds.has(task.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                              {task.status === 'not_started' ? 'Start' : 'Complete'}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}