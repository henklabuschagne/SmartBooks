import { useState } from 'react';
import { BarChart3, FileText, TrendingUp, Download, Loader2, Plus, Wallet, GripVertical, Save, FolderOpen, Trash2, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useAppStore } from '../../hooks/useAppStore';
import { toast } from 'sonner';
import type { ReportData } from '../../types/finance.types';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Area, AreaChart } from 'recharts';

const reportDefs = [
  { id: '1', name: 'Profit & Loss', type: 'profit_loss', description: 'Income and expenses for the selected period', lastGenerated: '2026-03-15', iconColor: 'text-brand-success', bg: 'bg-brand-success-light' },
  { id: '2', name: 'Balance Sheet', type: 'balance_sheet', description: 'Assets, liabilities, and equity snapshot', lastGenerated: '2026-03-15', iconColor: 'text-brand-primary', bg: 'bg-brand-primary-light' },
  { id: '3', name: 'Cash Flow Statement', type: 'cash_flow', description: 'Cash inflows and outflows by activity', lastGenerated: '2026-03-14', iconColor: 'text-brand-warning', bg: 'bg-brand-warning-light' },
  { id: '4', name: 'Trial Balance', type: 'trial_balance', description: 'Debits and credits for all accounts', lastGenerated: '2026-03-15', iconColor: 'text-brand-primary', bg: 'bg-brand-primary-light' },
];

export function ReportsPage() {
  const { selectedEntity, cashForecasts, selectedEntityId, reads, actions } = useAppStore('entities', 'accounts', 'cashForecasts');
  const [loading, setLoading] = useState<string | null>(null);
  const [viewReport, setViewReport] = useState<ReportData | null>(null);
  const [builderName, setBuilderName] = useState('');
  const [builderRows, setBuilderRows] = useState<{ label: string; amount: string }[]>([{ label: '', amount: '' }]);
  const [savedTemplates, setSavedTemplates] = useState<{ name: string; rows: { label: string; amount: string }[] }[]>([
    { name: 'Departmental Budget', rows: [{ label: 'Marketing', amount: '45000' }, { label: 'Engineering', amount: '120000' }, { label: 'Sales', amount: '65000' }, { label: 'Operations', amount: '38000' }] },
    { name: 'Quarterly Variance', rows: [{ label: 'Budget Revenue', amount: '250000' }, { label: 'Actual Revenue', amount: '268000' }, { label: 'Budget Expenses', amount: '200000' }, { label: 'Actual Expenses', amount: '195000' }] },
  ]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const entityForecasts = cashForecasts.filter(cf => cf.entityId === selectedEntityId);
  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedEntity?.currency || 'USD', minimumFractionDigits: 0 }).format(n);

  const handleGenerate = async (type: string) => {
    setLoading(type);
    const result = await actions.generateReport(type);
    setLoading(null);
    if (result.success) {
      setViewReport(result.data);
      toast.success('Report generated');
    } else toast.error(result.error.message);
  };

  const iconMap: Record<string, React.ReactNode> = {
    profit_loss: <TrendingUp className="w-6 h-6" />,
    balance_sheet: <BarChart3 className="w-6 h-6" />,
    cash_flow: <TrendingUp className="w-6 h-6" />,
    trial_balance: <FileText className="w-6 h-6" />,
  };

  const forecastChartData = entityForecasts.map(cf => ({
    period: cf.period,
    inflows: cf.projectedInflows,
    outflows: cf.projectedOutflows,
    balance: cf.closingBalance,
  }));

  const handleBuildReport = () => {
    const reportData: ReportData = {
      id: Math.random().toString(36).substring(2),
      reportName: builderName || 'Custom Report',
      period: 'March 2026',
      generatedAt: new Date().toISOString(),
      sections: [{
        title: builderName || 'Custom Report',
        rows: builderRows.filter(r => r.label).map(r => ({
          label: r.label,
          amount: parseFloat(r.amount) || 0,
        })),
        total: builderRows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0),
      }],
    };
    setViewReport(reportData);
    toast.success('Custom report built');
  };

  const handleSaveTemplate = () => {
    if (!builderName || !builderRows.some(r => r.label)) return;
    setSavedTemplates(prev => [...prev, { name: builderName, rows: [...builderRows] }]);
    toast.success(`Template "${builderName}" saved`);
  };

  const handleLoadTemplate = (template: { name: string; rows: { label: string; amount: string }[] }) => {
    setBuilderName(template.name);
    setBuilderRows([...template.rows]);
    toast.success(`Template "${template.name}" loaded`);
  };

  const handleDeleteTemplate = (idx: number) => {
    setSavedTemplates(prev => prev.filter((_, i) => i !== idx));
    toast.success('Template deleted');
  };

  const handleDragStart = (idx: number) => {
    setDragIndex(idx);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    setDragOverIndex(idx);
  };

  const handleDrop = (idx: number) => {
    if (dragIndex === null || dragIndex === idx) { setDragIndex(null); setDragOverIndex(null); return; }
    const newRows = [...builderRows];
    const [moved] = newRows.splice(dragIndex, 1);
    newRows.splice(idx, 0, moved);
    setBuilderRows(newRows);
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleRemoveRow = (idx: number) => {
    if (builderRows.length <= 1) return;
    setBuilderRows(r => r.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Reports & Analytics</h1>
          <p className="text-muted-foreground">Financial statements, cash forecasting, and custom reports</p>
        </div>
      </div>

      <Tabs defaultValue="standard">
        <TabsList>
          <TabsTrigger value="standard">Standard Reports</TabsTrigger>
          <TabsTrigger value="forecast">Cash Forecasting</TabsTrigger>
          <TabsTrigger value="builder">Report Builder</TabsTrigger>
        </TabsList>

        {/* ─── Standard Reports ────────────────────────────── */}
        <TabsContent value="standard">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {reportDefs.map(report => (
              <Card key={report.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className={`p-3 ${report.bg} rounded-lg ${report.iconColor}`}>{iconMap[report.type]}</div>
                    <div>
                      <CardTitle className="text-base">{report.name}</CardTitle>
                      <CardDescription className="text-xs">{report.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">Last: {report.lastGenerated}</p>
                    <Button size="sm" className="h-7 text-xs gap-1" onClick={() => handleGenerate(report.type)} disabled={loading === report.type}>
                      {loading === report.type ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                      Generate
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* ─── Cash Forecasting ────────────────────────────── */}
        <TabsContent value="forecast" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-success-light rounded-lg"><Wallet className="w-6 h-6 text-brand-success" /></div><div><p className="text-sm text-muted-foreground">Projected Q2 Closing</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(entityForecasts[2]?.closingBalance || 0)}</p></div></div></CardContent></Card>
            <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Avg Monthly Inflows</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(entityForecasts.reduce((s, f) => s + f.projectedInflows, 0) / Math.max(entityForecasts.length, 1))}</p></CardContent></Card>
            <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Avg Monthly Outflows</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(entityForecasts.reduce((s, f) => s + f.projectedOutflows, 0) / Math.max(entityForecasts.length, 1))}</p></CardContent></Card>
          </div>

          {forecastChartData.length > 0 && (
            <Card>
              <CardHeader><CardTitle>6-Month Cash Forecast</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                  <AreaChart data={forecastChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="period" />
                    <YAxis tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: number) => fmt(v)} />
                    <Legend />
                    <Area type="monotone" dataKey="balance" stroke="#092E50" fill="#092E50" fillOpacity={0.1} name="Closing Balance" id="area-balance" />
                    <Area type="monotone" dataKey="inflows" stroke="#5F966C" fill="#5F966C" fillOpacity={0.1} name="Inflows" id="area-inflows" />
                    <Area type="monotone" dataKey="outflows" stroke="#D9534F" fill="#D9534F" fillOpacity={0.1} name="Outflows" id="area-outflows" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>Forecast Detail</CardTitle></CardHeader>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Period</TableHead><TableHead className="text-right">Opening</TableHead>
                <TableHead className="text-right">Inflows</TableHead><TableHead className="text-right">Outflows</TableHead>
                <TableHead className="text-right">Closing</TableHead><TableHead>Confidence</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityForecasts.map(cf => (
                  <TableRow key={cf.id}>
                    <TableCell style={{ fontWeight: 500 }}>{cf.name}</TableCell>
                    <TableCell className="text-right">{fmt(cf.openingBalance)}</TableCell>
                    <TableCell className="text-right text-brand-success">{fmt(cf.projectedInflows)}</TableCell>
                    <TableCell className="text-right text-brand-error">{fmt(cf.projectedOutflows)}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 600 }}>{fmt(cf.closingBalance)}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs border-0 ${cf.confidence === 'high' ? 'bg-brand-success-light text-brand-success' : cf.confidence === 'medium' ? 'bg-brand-warning-light text-brand-warning' : 'bg-brand-error-light text-brand-error'}`}>
                        {cf.confidence.charAt(0).toUpperCase() + cf.confidence.slice(1)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ─── Report Builder ──────────────────────────────── */}
        <TabsContent value="builder" className="space-y-6">
          {/* Saved Templates */}
          {savedTemplates.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><FolderOpen className="h-5 w-5" /> Saved Templates</CardTitle>
                <CardDescription>Load a saved template or create a new report from scratch</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {savedTemplates.map((tpl, i) => (
                    <div key={i} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/30 transition-colors">
                      <div className="cursor-pointer flex-1" onClick={() => handleLoadTemplate(tpl)}>
                        <p className="text-sm" style={{ fontWeight: 500 }}>{tpl.name}</p>
                        <p className="text-xs text-muted-foreground">{tpl.rows.length} rows</p>
                      </div>
                      <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" onClick={() => handleDeleteTemplate(i)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Custom Report Builder</CardTitle>
              <CardDescription>Build a custom report by defining rows and amounts. Drag rows to reorder.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex-1 max-w-md"><Label>Report Name</Label><Input className="mt-1.5" value={builderName} onChange={e => setBuilderName(e.target.value)} placeholder="e.g. Departmental Budget vs Actual" /></div>
                <div className="pt-6">
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={handleSaveTemplate} disabled={!builderName || !builderRows.some(r => r.label)}>
                    <Save className="h-3 w-3" /> Save Template
                  </Button>
                </div>
              </div>
              <div className="space-y-1">
                <div className="grid grid-cols-[24px_1fr_1fr_32px] gap-3 max-w-lg text-xs text-muted-foreground px-1">
                  <span></span><span>Label</span><span>Amount</span><span></span>
                </div>
                {builderRows.map((row, idx) => (
                  <div
                    key={idx}
                    draggable
                    onDragStart={() => handleDragStart(idx)}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDrop={() => handleDrop(idx)}
                    onDragEnd={() => { setDragIndex(null); setDragOverIndex(null); }}
                    className={`grid grid-cols-[24px_1fr_1fr_32px] gap-3 max-w-lg items-center rounded-lg transition-colors ${
                      dragOverIndex === idx ? 'bg-brand-primary-light/50 border border-brand-primary/30' : ''
                    } ${dragIndex === idx ? 'opacity-40' : ''}`}
                  >
                    <div className="cursor-grab text-muted-foreground hover:text-foreground flex items-center justify-center">
                      <GripVertical className="h-4 w-4" />
                    </div>
                    <Input placeholder="Label (e.g. Marketing)" value={row.label} onChange={e => { const n = [...builderRows]; n[idx] = { ...n[idx], label: e.target.value }; setBuilderRows(n); }} />
                    <Input type="number" placeholder="Amount" value={row.amount} onChange={e => { const n = [...builderRows]; n[idx] = { ...n[idx], amount: e.target.value }; setBuilderRows(n); }} />
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-muted-foreground" onClick={() => handleRemoveRow(idx)} disabled={builderRows.length <= 1}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
                <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => setBuilderRows(r => [...r, { label: '', amount: '' }])}>
                  <Plus className="h-3 w-3" /> Add Row
                </Button>
              </div>
              {builderRows.some(r => r.label && r.amount) && (
                <div className="bg-muted/50 p-4 rounded-lg text-sm max-w-lg">
                  <div className="flex justify-between" style={{ fontWeight: 600 }}>
                    <span>Total</span>
                    <span>{fmt(builderRows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0))}</span>
                  </div>
                </div>
              )}
              <Button onClick={handleBuildReport} disabled={!builderName || !builderRows.some(r => r.label)}>Generate Report</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Report Viewer Dialog */}
      <Dialog open={!!viewReport} onOpenChange={() => setViewReport(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle>{viewReport?.reportName}</DialogTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {selectedEntity?.name} &middot; {viewReport?.period} &middot; Generated {viewReport ? new Date(viewReport.generatedAt).toLocaleString() : ''}
                </p>
              </div>
              <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => toast.success('Report exported (mock)')}>
                <Download className="h-3 w-3" /> Export PDF
              </Button>
            </div>
          </DialogHeader>

          {viewReport?.sections.map((section, sIdx) => (
            <div key={sIdx} className="mt-4">
              <h3 className="mb-2 text-brand-primary" style={{ fontWeight: 600 }}>{section.title}</h3>
              <Table>
                <TableBody>
                  {section.rows.map((row, rIdx) => (
                    <TableRow key={rIdx} className={row.isSubtotal ? 'border-t-2 bg-muted/30' : ''}>
                      <TableCell style={{ fontWeight: row.isSubtotal ? 600 : 400, paddingLeft: row.indent ? `${row.indent * 16 + 16}px` : undefined }}>
                        {row.accountCode && <span className="text-muted-foreground text-xs mr-2">{row.accountCode}</span>}
                        {row.label}
                      </TableCell>
                      <TableCell className="text-right" style={{ fontWeight: row.isSubtotal ? 700 : 500 }}>
                        <span className={row.amount < 0 ? 'text-brand-error' : ''}>{fmt(Math.abs(row.amount))}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ))}
        </DialogContent>
      </Dialog>
    </div>
  );
}