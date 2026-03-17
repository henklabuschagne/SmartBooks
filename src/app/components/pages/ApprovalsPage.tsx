import { useState } from 'react';
import { CheckSquare, Check, X, Loader2, Clock, FileText, Settings, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Switch } from '../ui/switch';
import { Textarea } from '../ui/textarea';
import { useAppStore } from '../../hooks/useAppStore';
import { FormDialog } from '../shared/FormDialog';
import { toast } from 'sonner';

export function ApprovalsPage() {
  const { approvals, approvalRules, currentUser, selectedEntityId, selectedEntity, actions } = useAppStore('approvals', 'approvalRules', 'auth', 'entities');
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [commentId, setCommentId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [showRule, setShowRule] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ruleForm, setRuleForm] = useState({ name: '', module: 'ap', minAmount: '', approvers: '' });

  const entityApprovals = approvals.filter(a => a.entityId === selectedEntityId);
  const entityRules = approvalRules.filter(r => r.entityId === selectedEntityId);
  const pending = entityApprovals.filter(a => a.status === 'pending');
  const completed = entityApprovals.filter(a => a.status !== 'pending');
  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedEntity?.currency || 'USD', minimumFractionDigits: 0 }).format(n);

  const handleApprove = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.approveRequest(id, currentUser?.id || '1', comment || undefined);
    setLoadingIds(prev => { const next = new Set(prev); next.delete(id); return next; });
    if (result.success) { toast.success('Request approved'); setCommentId(null); setComment(''); }
    else toast.error(result.error.message);
  };

  const handleReject = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.rejectRequest(id, currentUser?.id || '1', comment || 'Rejected');
    setLoadingIds(prev => { const next = new Set(prev); next.delete(id); return next; });
    if (result.success) { toast.success('Request rejected'); setCommentId(null); setComment(''); }
    else toast.error(result.error.message);
  };

  const handleToggleRule = async (id: string) => {
    const result = await actions.toggleApprovalRule(id);
    if (result.success) toast.success('Rule updated');
  };

  const handleCreateRule = async () => {
    setLoading(true);
    const result = await actions.createApprovalRule({
      entityId: selectedEntityId, name: ruleForm.name, module: ruleForm.module,
      condition: `amount > ${ruleForm.minAmount}`, minAmount: parseFloat(ruleForm.minAmount) || 0,
      maxAmount: null, approvers: ruleForm.approvers.split(',').map(s => s.trim()).filter(Boolean),
      isActive: true, priority: entityRules.length + 1,
    });
    setLoading(false);
    if (result.success) { toast.success('Rule created'); setShowRule(false); setRuleForm({ name: '', module: 'ap', minAmount: '', approvers: '' }); }
  };

  const typeBadge = (type: string) => {
    const colors: Record<string, string> = { bill: 'bg-brand-error-light text-brand-error', purchase_order: 'bg-brand-warning-light text-brand-warning', journal: 'bg-brand-primary-light text-brand-primary', expense: 'bg-brand-secondary-light text-brand-primary', asset_revaluation: 'bg-brand-success-light text-brand-success' };
    const labels: Record<string, string> = { bill: 'Bill', purchase_order: 'Purchase Order', journal: 'Journal', expense: 'Expense', asset_revaluation: 'Asset Revaluation' };
    return <Badge className={`${colors[type] || ''} border-0 text-xs`}>{labels[type] || type}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Approvals</h1>
          <p className="text-muted-foreground">Review and approve pending requests across all modules</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-l-4 border-l-brand-warning"><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-warning-light rounded-lg"><Clock className="w-6 h-6 text-brand-warning" /></div><div><p className="text-sm text-muted-foreground">Pending</p><p className="text-2xl" style={{ fontWeight: 700 }}>{pending.length}</p></div></div></CardContent></Card>
        <Card className="border-l-4 border-l-brand-success"><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-success-light rounded-lg"><Check className="w-6 h-6 text-brand-success" /></div><div><p className="text-sm text-muted-foreground">Approved</p><p className="text-2xl" style={{ fontWeight: 700 }}>{completed.filter(a => a.status === 'approved').length}</p></div></div></CardContent></Card>
        <Card className="border-l-4 border-l-brand-error"><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-error-light rounded-lg"><X className="w-6 h-6 text-brand-error" /></div><div><p className="text-sm text-muted-foreground">Rejected</p><p className="text-2xl" style={{ fontWeight: 700 }}>{completed.filter(a => a.status === 'rejected').length}</p></div></div></CardContent></Card>
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending ({pending.length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completed.length})</TabsTrigger>
          <TabsTrigger value="rules">Workflow Rules ({entityRules.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          {pending.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No pending approvals</div>
          ) : (
            <div className="space-y-3">
              {pending.map(apr => (
                <Card key={apr.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className={`p-3 rounded-lg ${apr.type === 'bill' ? 'bg-brand-error-light' : apr.type === 'purchase_order' ? 'bg-brand-warning-light' : 'bg-brand-primary-light'}`}>
                          <FileText className={`w-5 h-5 ${apr.type === 'bill' ? 'text-brand-error' : apr.type === 'purchase_order' ? 'text-brand-warning' : 'text-brand-primary'}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span style={{ fontWeight: 600 }}>{apr.referenceNumber}</span>
                            {typeBadge(apr.type)}
                          </div>
                          <p className="text-sm text-muted-foreground">{apr.description}</p>
                          <p className="text-xs text-muted-foreground mt-1">Requested by {apr.requestedBy} &middot; {new Date(apr.requestedAt).toLocaleDateString()}</p>
                          <div className="flex items-center gap-2 mt-2">
                            {apr.approvers.map((step, i) => (
                              <Badge key={step.id} className={`text-xs border-0 ${step.status === 'approved' ? 'bg-brand-success-light text-brand-success' : step.status === 'rejected' ? 'bg-brand-error-light text-brand-error' : 'bg-brand-warning-light text-brand-warning'}`}>
                                Step {i + 1}: {step.approverName} ({step.status})
                              </Badge>
                            ))}
                          </div>
                          {commentId === apr.id && (
                            <div className="mt-3">
                              <Textarea placeholder="Add comment (optional)..." value={comment} onChange={e => setComment(e.target.value)} className="h-16 text-sm" />
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right flex flex-col items-end gap-3">
                        <p className="text-xl" style={{ fontWeight: 700 }}>{fmt(apr.amount)}</p>
                        <div className="flex gap-2">
                          {commentId !== apr.id && (
                            <Button size="sm" variant="ghost" className="text-xs text-muted-foreground" onClick={() => setCommentId(apr.id)}>Comment</Button>
                          )}
                          <Button size="sm" variant="outline" className="gap-1 text-brand-error hover:bg-brand-error-light" disabled={loadingIds.has(apr.id)} onClick={() => handleReject(apr.id)}>
                            {loadingIds.has(apr.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />} Reject
                          </Button>
                          <Button size="sm" className="gap-1" disabled={loadingIds.has(apr.id)} onClick={() => handleApprove(apr.id)}>
                            {loadingIds.has(apr.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Approve
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed">
          {completed.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No completed approvals</div>
          ) : (
            <Card>
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Reference</TableHead><TableHead>Type</TableHead><TableHead>Description</TableHead>
                  <TableHead>Decided By</TableHead><TableHead>Date</TableHead><TableHead>Comments</TableHead>
                  <TableHead>Status</TableHead><TableHead className="text-right">Amount</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {completed.map(apr => {
                    const decidedStep = apr.approvers.find(s => s.decidedAt);
                    return (
                      <TableRow key={apr.id}>
                        <TableCell style={{ fontWeight: 500 }}>{apr.referenceNumber}</TableCell>
                        <TableCell>{typeBadge(apr.type)}</TableCell>
                        <TableCell className="text-muted-foreground">{apr.description}</TableCell>
                        <TableCell className="text-muted-foreground">{decidedStep?.approverName || '-'}</TableCell>
                        <TableCell className="text-muted-foreground">{decidedStep?.decidedAt ? new Date(decidedStep.decidedAt).toLocaleDateString() : '-'}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{decidedStep?.comments || '-'}</TableCell>
                        <TableCell>
                          <Badge className={`text-xs border-0 ${apr.status === 'approved' ? 'bg-brand-success-light text-brand-success' : 'bg-brand-error-light text-brand-error'}`}>
                            {apr.status.charAt(0).toUpperCase() + apr.status.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(apr.amount)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="rules">
          <div className="flex justify-end mb-4">
            <Button size="sm" className="gap-2" onClick={() => setShowRule(true)}><Plus className="h-4 w-4" /> New Rule</Button>
          </div>
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Rule Name</TableHead><TableHead>Module</TableHead><TableHead>Condition</TableHead>
                <TableHead>Min Amount</TableHead><TableHead>Approvers</TableHead>
                <TableHead className="text-right">Priority</TableHead><TableHead className="text-right">Active</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityRules.map(rule => (
                  <TableRow key={rule.id}>
                    <TableCell style={{ fontWeight: 500 }}>{rule.name}</TableCell>
                    <TableCell><Badge className="bg-brand-primary-light text-brand-primary border-0 text-xs">{rule.module.toUpperCase()}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{rule.condition}</TableCell>
                    <TableCell>{fmt(rule.minAmount)}</TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {rule.approvers.map(a => <Badge key={a} className="bg-muted text-muted-foreground border-0 text-[10px]">{a}</Badge>)}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">{rule.priority}</TableCell>
                    <TableCell className="text-right"><Switch checked={rule.isActive} onCheckedChange={() => handleToggleRule(rule.id)} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      <FormDialog open={showRule} onClose={() => setShowRule(false)} title="New Approval Rule" onSubmit={handleCreateRule} loading={loading}>
        <div className="space-y-4">
          <div><Label>Rule Name</Label><Input className="mt-1.5" value={ruleForm.name} onChange={e => setRuleForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Bills > $25,000" /></div>
          <div><Label>Module</Label>
            <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={ruleForm.module} onChange={e => setRuleForm(f => ({ ...f, module: e.target.value }))}>
              <option value="ap">Accounts Payable</option>
              <option value="gl">General Ledger</option>
              <option value="assets">Fixed Assets</option>
              <option value="inventory">Inventory</option>
            </select>
          </div>
          <div><Label>Minimum Amount</Label><Input type="number" className="mt-1.5" value={ruleForm.minAmount} onChange={e => setRuleForm(f => ({ ...f, minAmount: e.target.value }))} /></div>
          <div><Label>Approvers (comma-separated)</Label><Input className="mt-1.5" value={ruleForm.approvers} onChange={e => setRuleForm(f => ({ ...f, approvers: e.target.value }))} placeholder="Finance Manager, CFO" /></div>
        </div>
      </FormDialog>
    </div>
  );
}
