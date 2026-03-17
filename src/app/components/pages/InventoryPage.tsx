import { useState } from 'react';
import { Package, AlertTriangle, BarChart3, MapPin, Plus, ArrowUpDown, Search, Pencil, Trash2 } from 'lucide-react';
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
import { FormDialog } from '../shared/FormDialog';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { toast } from 'sonner';

export function InventoryPage() {
  const { inventory, movements, selectedEntityId, selectedEntity, actions } = useAppStore('inventory', 'movements', 'entities');
  const [showCreate, setShowCreate] = useState(false);
  const [showMovement, setShowMovement] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ sku: '', name: '', category: 'Finished Goods', costingMethod: 'fifo' as const, unitCost: '', sellingPrice: '', quantityOnHand: '', reorderPoint: '', reorderQuantity: '', location: 'Warehouse A' });
  const [editItem, setEditItem] = useState<import('../../types/finance.types').InventoryItem | null>(null);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [mvForm, setMvForm] = useState({ itemId: '', type: 'receipt' as 'receipt' | 'issue' | 'transfer' | 'adjustment', quantity: '', unitCost: '', reference: '', fromLocation: '', toLocation: '' });

  const items = inventory.filter(i => i.entityId === selectedEntityId);
  const filteredItems = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || i.sku.toLowerCase().includes(search.toLowerCase()));
  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedEntity?.currency || 'USD', minimumFractionDigits: 2 }).format(n);
  const totalValue = items.reduce((s, i) => s + (i.unitCost * i.quantityOnHand), 0);
  const lowStock = items.filter(i => i.quantityOnHand <= i.reorderPoint);

  const handleCreate = async () => {
    setLoading(true);
    const result = await actions.createInventoryItem({
      entityId: selectedEntityId, sku: form.sku, name: form.name, category: form.category,
      costingMethod: form.costingMethod, unitCost: parseFloat(form.unitCost) || 0,
      sellingPrice: parseFloat(form.sellingPrice) || 0, quantityOnHand: parseInt(form.quantityOnHand) || 0,
      reorderPoint: parseInt(form.reorderPoint) || 0, reorderQuantity: parseInt(form.reorderQuantity) || 0,
      location: form.location, isActive: true,
    });
    setLoading(false);
    if (result.success) { toast.success('Item created'); setShowCreate(false); setForm({ sku: '', name: '', category: 'Finished Goods', costingMethod: 'fifo', unitCost: '', sellingPrice: '', quantityOnHand: '', reorderPoint: '', reorderQuantity: '', location: 'Warehouse A' }); }
    else toast.error(result.error.message);
  };

  const handleEditItem = (item: import('../../types/finance.types').InventoryItem) => {
    setEditItem(item);
    setForm({ sku: item.sku, name: item.name, category: item.category, costingMethod: item.costingMethod as any, unitCost: String(item.unitCost), sellingPrice: String(item.sellingPrice), quantityOnHand: String(item.quantityOnHand), reorderPoint: String(item.reorderPoint), reorderQuantity: String(item.reorderQuantity), location: item.location });
  };

  const handleUpdateItem = async () => {
    if (!editItem) return;
    setLoading(true);
    const result = await actions.updateInventoryItem(editItem.id, {
      sku: form.sku, name: form.name, category: form.category, costingMethod: form.costingMethod,
      unitCost: parseFloat(form.unitCost) || 0, sellingPrice: parseFloat(form.sellingPrice) || 0,
      quantityOnHand: parseInt(form.quantityOnHand) || 0, reorderPoint: parseInt(form.reorderPoint) || 0,
      reorderQuantity: parseInt(form.reorderQuantity) || 0, location: form.location,
    });
    setLoading(false);
    if (result.success) { toast.success('Item updated'); setEditItem(null); setForm({ sku: '', name: '', category: 'Finished Goods', costingMethod: 'fifo', unitCost: '', sellingPrice: '', quantityOnHand: '', reorderPoint: '', reorderQuantity: '', location: 'Warehouse A' }); }
    else toast.error(result.error.message);
  };

  const handleDeleteItem = async (id: string) => {
    setDeleteLoading(true);
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.deleteInventoryItem(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Item deleted');
  };

  const handleCreateMovement = async () => {
    setLoading(true);
    const item = items.find(i => i.id === mvForm.itemId);
    const result = await actions.createMovement({
      itemId: mvForm.itemId, itemName: item?.name || '', date: new Date().toISOString().split('T')[0],
      type: mvForm.type, quantity: mvForm.type === 'issue' ? -(Math.abs(parseFloat(mvForm.quantity) || 0)) : (parseFloat(mvForm.quantity) || 0),
      unitCost: parseFloat(mvForm.unitCost) || item?.unitCost || 0, reference: mvForm.reference || `${mvForm.type.toUpperCase()}-${String(movements.length + 1).padStart(3, '0')}`,
      fromLocation: mvForm.fromLocation || undefined, toLocation: mvForm.toLocation || undefined,
    });
    setLoading(false);
    if (result.success) { toast.success('Movement recorded'); setShowMovement(false); setMvForm({ itemId: '', type: 'receipt', quantity: '', unitCost: '', reference: '', fromLocation: '', toLocation: '' }); }
    else toast.error(result.error.message);
  };

  const movementTypeBadge = (type: string) => {
    const styles: Record<string, string> = { receipt: 'bg-brand-success-light text-brand-success', issue: 'bg-brand-error-light text-brand-error', transfer: 'bg-brand-primary-light text-brand-primary', adjustment: 'bg-brand-warning-light text-brand-warning' };
    return <Badge className={`${styles[type] || ''} border-0 text-xs`}>{type.charAt(0).toUpperCase() + type.slice(1)}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Inventory</h1>
          <p className="text-muted-foreground">Multi-location inventory tracking, costing, and management</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setShowMovement(true)}><ArrowUpDown className="h-4 w-4" /> Add Movement</Button>
          <Button className="gap-2" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> New Item</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-primary-light rounded-lg"><Package className="w-6 h-6 text-brand-primary" /></div><div><p className="text-sm text-muted-foreground">Total Items</p><p className="text-2xl" style={{ fontWeight: 700 }}>{items.length}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-success-light rounded-lg"><BarChart3 className="w-6 h-6 text-brand-success" /></div><div><p className="text-sm text-muted-foreground">Total Value</p><p className="text-2xl" style={{ fontWeight: 700 }}>{fmt(totalValue)}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-error-light rounded-lg"><AlertTriangle className="w-6 h-6 text-brand-error" /></div><div><p className="text-sm text-muted-foreground">Low Stock</p><p className="text-2xl" style={{ fontWeight: 700 }}>{lowStock.length}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-warning-light rounded-lg"><MapPin className="w-6 h-6 text-brand-warning" /></div><div><p className="text-sm text-muted-foreground">Locations</p><p className="text-2xl" style={{ fontWeight: 700 }}>{new Set(items.map(i => i.location)).size}</p></div></div></CardContent></Card>
      </div>

      <Tabs defaultValue="items">
        <TabsList>
          <TabsTrigger value="items">Items ({items.length})</TabsTrigger>
          <TabsTrigger value="movements">Movements ({movements.length})</TabsTrigger>
          <TabsTrigger value="valuation">Valuation</TabsTrigger>
        </TabsList>

        <TabsContent value="items" className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search items..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>SKU</TableHead><TableHead>Name</TableHead><TableHead>Category</TableHead>
                <TableHead>Location</TableHead><TableHead>Costing</TableHead><TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Unit Cost</TableHead><TableHead>Stock Level</TableHead><TableHead>Tracking</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filteredItems.map(item => {
                  const stockPct = Math.min((item.quantityOnHand / (item.reorderPoint * 3)) * 100, 100);
                  const isLow = item.quantityOnHand <= item.reorderPoint;
                  return (
                    <TableRow key={item.id}>
                      <TableCell style={{ fontWeight: 500 }}>{item.sku}</TableCell>
                      <TableCell>{item.name}</TableCell>
                      <TableCell><Badge className="bg-brand-primary-light text-brand-primary border-0 text-xs">{item.category}</Badge></TableCell>
                      <TableCell className="text-muted-foreground">{item.location}</TableCell>
                      <TableCell className="text-muted-foreground uppercase text-xs">{item.costingMethod.replace('_', ' ')}</TableCell>
                      <TableCell className="text-right" style={{ fontWeight: 500 }}>{item.quantityOnHand.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{fmt(item.unitCost)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 min-w-[100px]">
                          <Progress value={stockPct} className={`h-2 ${isLow ? '[&>div]:bg-brand-error' : '[&>div]:bg-brand-success'}`} />
                          {isLow && <AlertTriangle className="h-3 w-3 text-brand-error shrink-0" />}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {item.batchTracking && <Badge className="bg-brand-primary-light text-brand-primary border-0 text-[10px]">Batch</Badge>}
                          {item.serialTracking && <Badge className="bg-brand-warning-light text-brand-warning border-0 text-[10px]">Serial</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleEditItem(item)}><Pencil className="h-3 w-3" /></Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" disabled={loadingIds.has(item.id)} onClick={() => setDeleteTarget(item.id)}><Trash2 className="h-3 w-3" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="movements">
          <Card>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Date</TableHead><TableHead>Item</TableHead><TableHead>Type</TableHead>
                <TableHead>Reference</TableHead><TableHead className="text-right">Quantity</TableHead>
                <TableHead className="text-right">Unit Cost</TableHead><TableHead>Location</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {movements.map(mv => (
                  <TableRow key={mv.id}>
                    <TableCell className="text-muted-foreground">{mv.date}</TableCell>
                    <TableCell style={{ fontWeight: 500 }}>{mv.itemName}</TableCell>
                    <TableCell>{movementTypeBadge(mv.type)}</TableCell>
                    <TableCell className="text-muted-foreground">{mv.reference}</TableCell>
                    <TableCell className={`text-right ${mv.quantity >= 0 ? 'text-brand-success' : 'text-brand-error'}`} style={{ fontWeight: 600 }}>
                      {mv.quantity > 0 ? '+' : ''}{mv.quantity}
                    </TableCell>
                    <TableCell className="text-right">{fmt(mv.unitCost)}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {mv.fromLocation && mv.toLocation ? `${mv.fromLocation} → ${mv.toLocation}` : mv.toLocation || mv.fromLocation || '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="valuation">
          <Card>
            <CardHeader><CardTitle>Inventory Valuation Summary</CardTitle></CardHeader>
            <Table>
              <TableHeader><TableRow>
                <TableHead>Category</TableHead><TableHead className="text-right">Items</TableHead>
                <TableHead className="text-right">Total Qty</TableHead><TableHead className="text-right">Total Value</TableHead>
                <TableHead className="text-right">Avg Unit Cost</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {Object.entries(items.reduce((acc, item) => {
                  if (!acc[item.category]) acc[item.category] = { count: 0, qty: 0, value: 0 };
                  acc[item.category].count++;
                  acc[item.category].qty += item.quantityOnHand;
                  acc[item.category].value += item.unitCost * item.quantityOnHand;
                  return acc;
                }, {} as Record<string, { count: number; qty: number; value: number }>)).map(([cat, data]) => (
                  <TableRow key={cat}>
                    <TableCell style={{ fontWeight: 500 }}>{cat}</TableCell>
                    <TableCell className="text-right">{data.count}</TableCell>
                    <TableCell className="text-right">{data.qty.toLocaleString()}</TableCell>
                    <TableCell className="text-right" style={{ fontWeight: 600 }}>{fmt(data.value)}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{fmt(data.value / data.qty)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="border-t-2">
                  <TableCell style={{ fontWeight: 700 }}>Total</TableCell>
                  <TableCell className="text-right" style={{ fontWeight: 700 }}>{items.length}</TableCell>
                  <TableCell className="text-right" style={{ fontWeight: 700 }}>{items.reduce((s, i) => s + i.quantityOnHand, 0).toLocaleString()}</TableCell>
                  <TableCell className="text-right" style={{ fontWeight: 700 }}>{fmt(totalValue)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      <FormDialog open={showCreate || !!editItem} onClose={() => { setShowCreate(false); setEditItem(null); setForm({ sku: '', name: '', category: 'Finished Goods', costingMethod: 'fifo', unitCost: '', sellingPrice: '', quantityOnHand: '', reorderPoint: '', reorderQuantity: '', location: 'Warehouse A' }); }} title={editItem ? 'Edit Item' : 'New Inventory Item'} onSubmit={editItem ? handleUpdateItem : handleCreate} loading={loading} submitLabel={editItem ? 'Update' : 'Save'}>
        <div className="grid grid-cols-2 gap-4">
          <div><Label>SKU</Label><Input className="mt-1.5" value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} placeholder="e.g. WDG-003" /></div>
          <div><Label>Name</Label><Input className="mt-1.5" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
          <div><Label>Category</Label>
            <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Finished Goods">Finished Goods</SelectItem>
                <SelectItem value="Raw Materials">Raw Materials</SelectItem>
                <SelectItem value="Components">Components</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label>Costing Method</Label>
            <Select value={form.costingMethod} onValueChange={v => setForm(f => ({ ...f, costingMethod: v as any }))}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="fifo">FIFO</SelectItem>
                <SelectItem value="weighted_average">Weighted Average</SelectItem>
                <SelectItem value="standard">Standard</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label>Unit Cost</Label><Input type="number" className="mt-1.5" value={form.unitCost} onChange={e => setForm(f => ({ ...f, unitCost: e.target.value }))} /></div>
          <div><Label>Selling Price</Label><Input type="number" className="mt-1.5" value={form.sellingPrice} onChange={e => setForm(f => ({ ...f, sellingPrice: e.target.value }))} /></div>
          <div><Label>Initial Quantity</Label><Input type="number" className="mt-1.5" value={form.quantityOnHand} onChange={e => setForm(f => ({ ...f, quantityOnHand: e.target.value }))} /></div>
          <div><Label>Location</Label><Input className="mt-1.5" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
          <div><Label>Reorder Point</Label><Input type="number" className="mt-1.5" value={form.reorderPoint} onChange={e => setForm(f => ({ ...f, reorderPoint: e.target.value }))} /></div>
          <div><Label>Reorder Qty</Label><Input type="number" className="mt-1.5" value={form.reorderQuantity} onChange={e => setForm(f => ({ ...f, reorderQuantity: e.target.value }))} /></div>
        </div>
      </FormDialog>

      <FormDialog open={showMovement} onClose={() => setShowMovement(false)} title="New Movement" onSubmit={handleCreateMovement} loading={loading}>
        <div className="grid grid-cols-2 gap-4">
          <div><Label>Item</Label>
            <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={mvForm.itemId} onChange={e => setMvForm(f => ({ ...f, itemId: e.target.value }))}>
              <option value="">Select item...</option>
              {items.map(item => (
                <option key={item.id} value={item.id}>{item.name} ({item.sku})</option>
              ))}
            </select>
          </div>
          <div><Label>Type</Label>
            <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={mvForm.type} onChange={e => setMvForm(f => ({ ...f, type: e.target.value as any }))}>
              <option value="receipt">Receipt</option>
              <option value="issue">Issue</option>
              <option value="transfer">Transfer</option>
              <option value="adjustment">Adjustment</option>
            </select>
          </div>
          <div><Label>Quantity</Label><Input type="number" className="mt-1.5" value={mvForm.quantity} onChange={e => setMvForm(f => ({ ...f, quantity: e.target.value }))} /></div>
          <div><Label>Unit Cost</Label><Input type="number" className="mt-1.5" value={mvForm.unitCost} onChange={e => setMvForm(f => ({ ...f, unitCost: e.target.value }))} /></div>
          <div><Label>Reference</Label><Input className="mt-1.5" value={mvForm.reference} onChange={e => setMvForm(f => ({ ...f, reference: e.target.value }))} /></div>
          <div><Label>From Location</Label><Input className="mt-1.5" value={mvForm.fromLocation} onChange={e => setMvForm(f => ({ ...f, fromLocation: e.target.value }))} /></div>
          <div><Label>To Location</Label><Input className="mt-1.5" value={mvForm.toLocation} onChange={e => setMvForm(f => ({ ...f, toLocation: e.target.value }))} /></div>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => { setDeleteTarget(null); setDeleteLoading(false); }}
        title="Delete Item?"
        description="Are you sure you want to delete this inventory item? This action cannot be undone."
        onConfirm={() => { if (deleteTarget) handleDeleteItem(deleteTarget); }}
        loading={deleteLoading}
      />
    </div>
  );
}