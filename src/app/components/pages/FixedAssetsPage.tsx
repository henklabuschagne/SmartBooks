import { FormDialog } from '../shared/FormDialog';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { useState } from 'react';
import { HardDrive, TrendingDown, Plus, Play, CheckCircle2, AlertTriangle, Loader2, Pencil, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Progress } from '../ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { useAppStore } from '../../hooks/useAppStore';
import { toast } from 'sonner';

export function FixedAssetsPage() {
  const { assets, depreciationSchedules, verifications, selectedEntityId, selectedEntity, actions } = useAppStore('assets', 'depreciation', 'verifications', 'entities');
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', category: 'IT Equipment', purchaseDate: '2026-03-17', purchaseCost: '', depreciationMethod: 'straight_line' as const, usefulLife: '5', location: '' });

  const entityAssets = assets.filter(a => a.entityId === selectedEntityId);
  const entityVerifications = verifications.filter(v => v.entityId === selectedEntityId);
  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedEntity?.currency || 'USD', minimumFractionDigits: 0 }).format(n);

  const totalCost = entityAssets.reduce((s, a) => s + a.purchaseCost, 0);
  const totalCurrent = entityAssets.reduce((s, a) => s + a.currentValue, 0);
  const totalDepreciation = entityAssets.reduce((s, a) => s + a.accumulatedDepreciation, 0);

  const handleCreate = async () => {
    setLoading(true);
    const cost = parseFloat(form.purchaseCost) || 0;
    const result = await actions.createAsset({
      entityId: selectedEntityId, name: form.name, code: form.code, category: form.category,
      purchaseDate: form.purchaseDate, purchaseCost: cost, currentValue: cost, accumulatedDepreciation: 0,
      depreciationMethod: form.depreciationMethod, usefulLife: parseInt(form.usefulLife) || 5,
      status: 'active', location: form.location,
    });
    setLoading(false);
    if (result.success) { toast.success('Asset created'); setShowCreate(false); }
    else toast.error(result.error.message);
  };

  const handleRunDepreciation = async () => {
    setLoading(true);
    const result = await actions.runDepreciation('Mar 2026');
    setLoading(false);
    if (result.success) toast.success(`Depreciation posted for ${result.data.length} assets`);
    else toast.error(result.error.message);
  };

  const handleVerify = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.verifyAsset(id, 'Jane Doe');
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    if (result.success) toast.success('Asset verified');
    else toast.error(result.error.message);
  };

  const [editAsset, setEditAsset] = useState<import('../../types/finance.types').Asset | null>(null);

  const handleEditAsset = (a: import('../../types/finance.types').Asset) => {
    setEditAsset(a);
    setForm({ name: a.name, code: a.code, category: a.category, purchaseDate: a.purchaseDate, purchaseCost: String(a.purchaseCost), depreciationMethod: a.depreciationMethod as any, usefulLife: String(a.usefulLife), location: a.location });
  };

  const handleUpdateAsset = async () => {
    if (!editAsset) return;
    setLoading(true);
    const result = await actions.updateAsset(editAsset.id, {
      name: form.name, code: form.code, category: form.category, location: form.location,
      purchaseDate: form.purchaseDate, purchaseCost: parseFloat(form.purchaseCost) || 0,
      depreciationMethod: form.depreciationMethod, usefulLife: parseInt(form.usefulLife) || 5,
    });
    setLoading(false);
    if (result.success) { toast.success('Asset updated'); setEditAsset(null); }
    else toast.error(result.error.message);
  };

  const handleDeleteAsset = async (id: string) => {
    setDeleteLoading(true);
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.deleteAsset(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Asset deleted');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Fixed Assets</h1>
          <p className="text-muted-foreground">Asset register, depreciation, and verification workflows</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={handleRunDepreciation} disabled={loading}>
            <Play className="h-4 w-4" /> Run Depreciation
          </Button>
          <Button className="gap-2" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> New Asset</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-primary-light rounded-lg"><HardDrive className="w-6 h-6 text-brand-primary" /></div><div><p className="text-sm text-muted-foreground">Total Cost</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalCost)}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-success-light rounded-lg"><TrendingDown className="w-6 h-6 text-brand-success" /></div><div><p className="text-sm text-muted-foreground">Current Value</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalCurrent)}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Accum. Depreciation</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalDepreciation)}</p></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Total Assets</p><p className="text-2xl" style={{ fontWeight: 700 }}>{entityAssets.length}</p></CardContent></Card>
      </div>

      <Tabs defaultValue="register">
        <TabsList>
          <TabsTrigger value="register">Asset Register</TabsTrigger>
          <TabsTrigger value="depreciation">Depreciation ({depreciationSchedules.length})</TabsTrigger>
          <TabsTrigger value="verification">Verification ({entityVerifications.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="register">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>Category</TableHead>
                <TableHead>Location</TableHead><TableHead>Method</TableHead><TableHead>Barcode</TableHead>
                <TableHead className="text-right">Cost</TableHead><TableHead className="text-right">Current Value</TableHead>
                <TableHead>Depreciation</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityAssets.map(asset => {
                  const depPct = (asset.accumulatedDepreciation / asset.purchaseCost) * 100;
                  return (
                    <TableRow key={asset.id}>
                      <TableCell style={{ fontWeight: 500 }}>{asset.code}</TableCell>
                      <TableCell>{asset.name}</TableCell>
                      <TableCell><Badge className="bg-brand-primary-light text-brand-primary border-0 text-xs">{asset.category}</Badge></TableCell>
                      <TableCell className="text-muted-foreground">{asset.location}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{asset.depreciationMethod.replace(/_/g, ' ')}</TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono">{asset.barcode || '-'}</TableCell>
                      <TableCell className="text-right">{fmt(asset.purchaseCost)}</TableCell>
                      <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(asset.currentValue)}</TableCell>
                      <TableCell><div className="min-w-[80px]"><Progress value={depPct} className="h-2 [&>div]:bg-brand-warning" /><span className="text-[10px] text-muted-foreground">{depPct.toFixed(0)}%</span></div></TableCell>
                      <TableCell><Badge className="bg-brand-success-light text-brand-success border-0 text-xs">{asset.status.charAt(0).toUpperCase() + asset.status.slice(1)}</Badge></TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleEditAsset(asset)}><Pencil className="h-3 w-3" /></Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(asset.id)} onClick={() => setDeleteTarget({ id: asset.id, name: asset.name })}><Trash2 className="h-3 w-3" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="depreciation">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Asset</TableHead><TableHead>Period</TableHead>
                <TableHead className="text-right">Opening Value</TableHead><TableHead className="text-right">Depreciation</TableHead>
                <TableHead className="text-right">Closing Value</TableHead><TableHead>Status</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {depreciationSchedules.map(ds => (
                  <TableRow key={ds.id}>
                    <TableCell style={{ fontWeight: 500 }}>{ds.assetName}</TableCell>
                    <TableCell className="text-muted-foreground">{ds.period}</TableCell>
                    <TableCell className="text-right">{fmt(ds.openingValue)}</TableCell>
                    <TableCell className="text-right text-brand-error">-{fmt(ds.depreciationAmount)}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 500 }}>{fmt(ds.closingValue)}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs border-0 ${ds.status === 'posted' ? 'bg-brand-success-light text-brand-success' : 'bg-brand-warning-light text-brand-warning'}`}>
                        {ds.status.charAt(0).toUpperCase() + ds.status.slice(1)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="verification">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Asset</TableHead><TableHead>Location</TableHead><TableHead>Scheduled Date</TableHead>
                <TableHead>Verified By</TableHead><TableHead>Verified Date</TableHead><TableHead>Status</TableHead>
                <TableHead>Notes</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {entityVerifications.map(v => (
                  <TableRow key={v.id}>
                    <TableCell style={{ fontWeight: 500 }}>{v.assetName}</TableCell>
                    <TableCell className="text-muted-foreground">{v.location}</TableCell>
                    <TableCell className="text-muted-foreground">{v.scheduledDate}</TableCell>
                    <TableCell className="text-muted-foreground">{v.verifiedBy || '-'}</TableCell>
                    <TableCell className="text-muted-foreground">{v.verifiedDate || '-'}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs border-0 ${v.status === 'verified' ? 'bg-brand-success-light text-brand-success' : v.status === 'discrepancy' ? 'bg-brand-error-light text-brand-error' : 'bg-brand-warning-light text-brand-warning'}`}>
                        {v.status === 'discrepancy' ? 'Discrepancy' : v.status.charAt(0).toUpperCase() + v.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{v.notes || '-'}</TableCell>
                    <TableCell className="text-right">
                      {v.status === 'pending' && (
                        <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" disabled={loadingIds.has(v.id)} onClick={() => handleVerify(v.id)}>
                          {loadingIds.has(v.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                          Verify
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      <FormDialog open={showCreate || !!editAsset} onClose={() => { setShowCreate(false); setEditAsset(null); }} title={editAsset ? 'Edit Asset' : 'New Fixed Asset'} onSubmit={editAsset ? handleUpdateAsset : handleCreate} loading={loading} submitLabel={editAsset ? 'Update' : 'Save'}>
        <div className="grid grid-cols-2 gap-4">
          <div><Label>Asset Code</Label><Input className="mt-1.5" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} placeholder="FA-004" /></div>
          <div><Label>Name</Label><Input className="mt-1.5" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
          <div><Label>Category</Label>
            <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="Property">Property</SelectItem><SelectItem value="IT Equipment">IT Equipment</SelectItem><SelectItem value="Vehicles">Vehicles</SelectItem><SelectItem value="Furniture">Furniture</SelectItem></SelectContent>
            </Select>
          </div>
          <div><Label>Location</Label><Input className="mt-1.5" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
          <div><Label>Purchase Date</Label><Input type="date" className="mt-1.5" value={form.purchaseDate} onChange={e => setForm(f => ({ ...f, purchaseDate: e.target.value }))} /></div>
          <div><Label>Purchase Cost</Label><Input type="number" className="mt-1.5" value={form.purchaseCost} onChange={e => setForm(f => ({ ...f, purchaseCost: e.target.value }))} /></div>
          <div><Label>Depreciation Method</Label>
            <Select value={form.depreciationMethod} onValueChange={v => setForm(f => ({ ...f, depreciationMethod: v as any }))}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="straight_line">Straight Line</SelectItem><SelectItem value="declining_balance">Declining Balance</SelectItem><SelectItem value="units_of_production">Units of Production</SelectItem></SelectContent>
            </Select>
          </div>
          <div><Label>Useful Life (years)</Label><Input type="number" className="mt-1.5" value={form.usefulLife} onChange={e => setForm(f => ({ ...f, usefulLife: e.target.value }))} /></div>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Asset?"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={() => { if (deleteTarget) handleDeleteAsset(deleteTarget.id); }}
        loading={deleteLoading}
      />
    </div>
  );
}