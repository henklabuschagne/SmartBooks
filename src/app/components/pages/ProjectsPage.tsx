import { useState } from 'react';
import { FolderKanban, DollarSign, TrendingUp, Clock, Plus, Loader2, Check, Pencil, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Progress } from '../ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useAppStore } from '../../hooks/useAppStore';
import { FormDialog } from '../shared/FormDialog';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { toast } from 'sonner';

export function ProjectsPage() {
  const { projects, timeEntries, milestones, selectedEntityId, selectedEntity, actions } = useAppStore('projects', 'timeEntries', 'milestones', 'entities');
  const [showCreate, setShowCreate] = useState(false);
  const [showTimeEntry, setShowTimeEntry] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', clientName: '', startDate: '2026-03-17', budget: '' });
  const [editProject, setEditProject] = useState<import('../../types/finance.types').Project | null>(null);
  const [teForm, setTeForm] = useState({ projectId: '', hours: '', description: '', billable: true, rate: '150' });

  const entityProjects = projects.filter(p => p.entityId === selectedEntityId);
  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedEntity?.currency || 'USD', minimumFractionDigits: 0 }).format(n);

  const totalBudget = entityProjects.reduce((s, p) => s + p.budget, 0);
  const totalRevenue = entityProjects.reduce((s, p) => s + p.revenue, 0);
  const activeProjects = entityProjects.filter(p => p.status === 'active');

  const handleCreate = async () => {
    setLoading(true);
    const result = await actions.createProject({
      entityId: selectedEntityId, name: form.name, code: form.code, clientName: form.clientName,
      status: 'active', startDate: form.startDate, budget: parseFloat(form.budget) || 0,
      actualCost: 0, revenue: 0, profitMargin: 0, completionPercentage: 0,
    });
    setLoading(false);
    if (result.success) { toast.success('Project created'); setShowCreate(false); }
    else toast.error(result.error.message);
  };

  const handleCreateTimeEntry = async () => {
    setLoading(true);
    const proj = projects.find(p => p.id === teForm.projectId);
    const result = await actions.createTimeEntry({
      projectId: teForm.projectId, projectName: proj?.name || '', userId: '1', userName: 'Jane Doe',
      date: new Date().toISOString().split('T')[0], hours: parseFloat(teForm.hours) || 0,
      description: teForm.description, billable: teForm.billable, rate: parseFloat(teForm.rate) || 0, status: 'draft',
    });
    setLoading(false);
    if (result.success) { toast.success('Time entry logged'); setShowTimeEntry(false); setTeForm({ projectId: '', hours: '', description: '', billable: true, rate: '150' }); }
    else toast.error(result.error.message);
  };

  const handleApproveTime = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.updateTimeEntryStatus(id, 'approved');
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    if (result.success) toast.success('Time entry approved');
  };

  const handleEditProject = (p: import('../../types/finance.types').Project) => {
    setEditProject(p);
    setForm({ name: p.name, code: p.code, clientName: p.clientName, startDate: p.startDate, budget: String(p.budget) });
  };

  const handleUpdateProject = async () => {
    if (!editProject) return;
    setLoading(true);
    const result = await actions.updateProject(editProject.id, {
      name: form.name, code: form.code, clientName: form.clientName, startDate: form.startDate,
      budget: parseFloat(form.budget) || 0,
    });
    setLoading(false);
    if (result.success) { toast.success('Project updated'); setEditProject(null); setForm({ name: '', code: '', clientName: '', startDate: '2026-03-17', budget: '' }); }
    else toast.error(result.error.message);
  };

  const handleDeleteProject = async (id: string) => {
    setDeleteLoading(true);
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.deleteProject(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Project deleted');
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = { active: 'bg-brand-success-light text-brand-success', completed: 'bg-brand-primary-light text-brand-primary', on_hold: 'bg-brand-warning-light text-brand-warning', cancelled: 'bg-muted text-muted-foreground' };
    return <Badge className={`text-xs border-0 ${styles[status] || ''}`}>{status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Projects & Job Costing</h1>
          <p className="text-muted-foreground">Track project budgets, costs, revenue, and profitability</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setShowTimeEntry(true)}><Clock className="h-4 w-4" /> Log Time</Button>
          <Button className="gap-2" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> New Project</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-primary-light rounded-lg"><FolderKanban className="w-6 h-6 text-brand-primary" /></div><div><p className="text-sm text-muted-foreground">Active Projects</p><p className="text-2xl" style={{ fontWeight: 700 }}>{activeProjects.length}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-warning-light rounded-lg"><DollarSign className="w-6 h-6 text-brand-warning" /></div><div><p className="text-sm text-muted-foreground">Total Budget</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalBudget)}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-success-light rounded-lg"><TrendingUp className="w-6 h-6 text-brand-success" /></div><div><p className="text-sm text-muted-foreground">Total Revenue</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalRevenue)}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Avg. Margin</p><p className="text-2xl" style={{ fontWeight: 700 }}>{entityProjects.length > 0 ? (entityProjects.reduce((s, p) => s + p.profitMargin, 0) / entityProjects.length).toFixed(1) : 0}%</p></CardContent></Card>
      </div>

      <Tabs defaultValue="projects">
        <TabsList>
          <TabsTrigger value="projects">Projects ({entityProjects.length})</TabsTrigger>
          <TabsTrigger value="time">Time Tracking ({timeEntries.length})</TabsTrigger>
          <TabsTrigger value="milestones">Milestones ({milestones.length})</TabsTrigger>
          <TabsTrigger value="budget">Budget vs Actual</TabsTrigger>
        </TabsList>

        <TabsContent value="projects">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Code</TableHead><TableHead>Project</TableHead><TableHead>Client</TableHead>
                <TableHead>Status</TableHead><TableHead className="text-right">Budget</TableHead>
                <TableHead className="text-right">Actual</TableHead><TableHead className="text-right">Revenue</TableHead>
                <TableHead>Progress</TableHead><TableHead className="text-right">Margin</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityProjects.map(p => (
                  <TableRow key={p.id}>
                    <TableCell style={{ fontWeight: 500 }}>{p.code}</TableCell>
                    <TableCell>{p.name}</TableCell>
                    <TableCell className="text-muted-foreground">{p.clientName}</TableCell>
                    <TableCell>{statusBadge(p.status)}</TableCell>
                    <TableCell className="text-right">{fmt(p.budget)}</TableCell>
                    <TableCell className="text-right">{fmt(p.actualCost)}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(p.revenue)}</TableCell>
                    <TableCell><div className="min-w-[80px] flex items-center gap-2"><Progress value={p.completionPercentage} className="h-2 [&>div]:bg-brand-primary" /><span className="text-xs text-muted-foreground">{p.completionPercentage}%</span></div></TableCell>
                    <TableCell className={`text-right ${p.profitMargin > 0 ? 'text-brand-success' : 'text-brand-error'}`} style={{ fontWeight: 600 }}>{p.profitMargin}%</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleEditProject(p)}><Pencil className="h-3 w-3" /></Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(p.id)} onClick={() => setDeleteTarget({ id: p.id, name: p.name })}><Trash2 className="h-3 w-3" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="time">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Date</TableHead><TableHead>Project</TableHead><TableHead>Person</TableHead>
                <TableHead>Description</TableHead><TableHead className="text-right">Hours</TableHead>
                <TableHead className="text-right">Rate</TableHead><TableHead className="text-right">Value</TableHead>
                <TableHead>Billable</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {timeEntries.map(te => (
                  <TableRow key={te.id}>
                    <TableCell className="text-muted-foreground">{te.date}</TableCell>
                    <TableCell style={{ fontWeight: 500 }}>{te.projectName}</TableCell>
                    <TableCell className="text-muted-foreground">{te.userName}</TableCell>
                    <TableCell className="text-sm max-w-[200px] truncate">{te.description}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 500 }}>{te.hours}h</TableCell>
                    <TableCell className="text-right text-muted-foreground">{fmt(te.rate)}/h</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(te.hours * te.rate)}</TableCell>
                    <TableCell>{te.billable ? <Badge className="bg-brand-success-light text-brand-success border-0 text-xs">Yes</Badge> : <Badge className="bg-muted text-muted-foreground border-0 text-xs">No</Badge>}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs border-0 ${te.status === 'approved' ? 'bg-brand-success-light text-brand-success' : te.status === 'submitted' ? 'bg-brand-warning-light text-brand-warning' : 'bg-muted text-muted-foreground'}`}>
                        {te.status.charAt(0).toUpperCase() + te.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {te.status === 'submitted' && (
                        <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" disabled={loadingIds.has(te.id)} onClick={() => handleApproveTime(te.id)}>
                          {loadingIds.has(te.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Approve
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="milestones">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Project</TableHead><TableHead>Milestone</TableHead><TableHead>Due Date</TableHead>
                <TableHead className="text-right">Amount</TableHead><TableHead>Progress</TableHead><TableHead>Status</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {milestones.map(ms => {
                  const proj = projects.find(p => p.id === ms.projectId);
                  return (
                    <TableRow key={ms.id}>
                      <TableCell className="text-muted-foreground">{proj?.name || ms.projectId}</TableCell>
                      <TableCell style={{ fontWeight: 500 }}>{ms.name}</TableCell>
                      <TableCell className="text-muted-foreground">{ms.dueDate}</TableCell>
                      <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(ms.amount)}</TableCell>
                      <TableCell><div className="min-w-[60px] flex items-center gap-2"><Progress value={ms.completionPercentage} className="h-2 [&>div]:bg-brand-primary" /><span className="text-xs text-muted-foreground">{ms.completionPercentage}%</span></div></TableCell>
                      <TableCell>
                        <Badge className={`text-xs border-0 ${ms.status === 'paid' ? 'bg-brand-success-light text-brand-success' : ms.status === 'invoiced' ? 'bg-brand-primary-light text-brand-primary' : 'bg-brand-warning-light text-brand-warning'}`}>
                          {ms.status.charAt(0).toUpperCase() + ms.status.slice(1)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="budget">
          <Card>
            <CardHeader><CardTitle>Budget vs Actual by Project</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-6">
                {entityProjects.map(p => {
                  const budgetUsed = p.budget > 0 ? (p.actualCost / p.budget) * 100 : 0;
                  const isOverBudget = budgetUsed > 100;
                  return (
                    <div key={p.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p style={{ fontWeight: 500 }}>{p.name}</p>
                          <p className="text-xs text-muted-foreground">{p.clientName}</p>
                        </div>
                        <div className="text-right">
                          <p className={`text-sm ${isOverBudget ? 'text-brand-error' : 'text-brand-success'}`} style={{ fontWeight: 600 }}>
                            {fmt(p.actualCost)} / {fmt(p.budget)}
                          </p>
                          <p className="text-xs text-muted-foreground">{budgetUsed.toFixed(0)}% used</p>
                        </div>
                      </div>
                      <Progress value={Math.min(budgetUsed, 100)} className={`h-3 ${isOverBudget ? '[&>div]:bg-brand-error' : budgetUsed > 80 ? '[&>div]:bg-brand-warning' : '[&>div]:bg-brand-success'}`} />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Remaining: {fmt(Math.max(p.budget - p.actualCost, 0))}</span>
                        <span>Revenue: {fmt(p.revenue)} | Margin: {p.profitMargin}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <FormDialog open={showCreate} onClose={() => setShowCreate(false)} title="New Project" onSubmit={handleCreate} loading={loading}>
        <div className="grid grid-cols-2 gap-4">
          <div><Label>Project Code</Label><Input className="mt-1.5" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} placeholder="PRJ-004" /></div>
          <div><Label>Project Name</Label><Input className="mt-1.5" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
          <div><Label>Client</Label><Input className="mt-1.5" value={form.clientName} onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))} /></div>
          <div><Label>Start Date</Label><Input type="date" className="mt-1.5" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} /></div>
          <div className="col-span-2"><Label>Budget</Label><Input type="number" className="mt-1.5" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} /></div>
        </div>
      </FormDialog>

      <FormDialog open={showTimeEntry} onClose={() => setShowTimeEntry(false)} title="Log Time Entry" onSubmit={handleCreateTimeEntry} loading={loading}>
        <div className="space-y-4">
          <div><Label>Project</Label>
            <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={teForm.projectId} onChange={e => setTeForm(f => ({ ...f, projectId: e.target.value }))}>
              <option value="">Select project...</option>
              {entityProjects.filter(p => p.status === 'active').map(p => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Hours</Label><Input type="number" step="0.5" className="mt-1.5" value={teForm.hours} onChange={e => setTeForm(f => ({ ...f, hours: e.target.value }))} /></div>
            <div><Label>Rate ($/h)</Label><Input type="number" className="mt-1.5" value={teForm.rate} onChange={e => setTeForm(f => ({ ...f, rate: e.target.value }))} /></div>
          </div>
          <div><Label>Description</Label><Input className="mt-1.5" value={teForm.description} onChange={e => setTeForm(f => ({ ...f, description: e.target.value }))} /></div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="billable" checked={teForm.billable} onChange={e => setTeForm(f => ({ ...f, billable: e.target.checked }))} />
            <Label htmlFor="billable">Billable</Label>
          </div>
        </div>
      </FormDialog>

      <FormDialog open={editProject !== null} onClose={() => setEditProject(null)} title="Edit Project" onSubmit={handleUpdateProject} loading={loading}>
        <div className="grid grid-cols-2 gap-4">
          <div><Label>Project Code</Label><Input className="mt-1.5" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} placeholder="PRJ-004" /></div>
          <div><Label>Project Name</Label><Input className="mt-1.5" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
          <div><Label>Client</Label><Input className="mt-1.5" value={form.clientName} onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))} /></div>
          <div><Label>Start Date</Label><Input type="date" className="mt-1.5" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} /></div>
          <div className="col-span-2"><Label>Budget</Label><Input type="number" className="mt-1.5" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} /></div>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Project?"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={() => { if (deleteTarget) handleDeleteProject(deleteTarget.id); }}
        loading={deleteLoading}
      />
    </div>
  );
}