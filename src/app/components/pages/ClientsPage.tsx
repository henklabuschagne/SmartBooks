import { useState } from 'react';
import { Building2, Plus, Search, Pencil, Trash2, Globe, Check, Loader2, ChevronRight, GitBranch, ChevronDown, History, Clock, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Checkbox } from '../ui/checkbox';
import { useAppStore } from '../../hooks/useAppStore';
import { FormDialog } from '../shared/FormDialog';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { toast } from 'sonner';
import type { Entity } from '../../types/finance.types';

interface AuditLogEntry {
  id: string;
  action: 'delete' | 'bulk_delete';
  targetName: string;
  targetId: string;
  performedBy: string;
  timestamp: Date;
  count?: number;
}

export function ClientsPage() {
  const { entities, currentTenant, currentUser, selectedEntityId, actions } = useAppStore('entities');
  const [showCreate, setShowCreate] = useState(false);
  const [editClient, setEditClient] = useState<Entity | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', code: '', currency: 'USD', parentEntityId: '', isActive: true });
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);
  const [collapsedNodes, setCollapsedNodes] = useState<Set<string>>(new Set());
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [showAuditLog, setShowAuditLog] = useState(false);

  const filtered = entities.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.code.toLowerCase().includes(search.toLowerCase())
  );

  const activeClients = entities.filter(e => e.isActive);
  const currencies = [...new Set(entities.map(e => e.currency))];

  // Selection helpers
  const selectableIds = filtered.filter(e => e.id !== selectedEntityId).map(e => e.id);
  const allSelected = selectableIds.length > 0 && selectableIds.every(id => selectedIds.has(id));
  const someSelected = selectableIds.some(id => selectedIds.has(id)) && !allSelected;

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(selectableIds));
    }
  };

  const addAuditEntry = (action: AuditLogEntry['action'], targetName: string, targetId: string, count?: number) => {
    setAuditLog(prev => [{
      id: crypto.randomUUID(),
      action,
      targetName,
      targetId,
      performedBy: currentUser?.displayName || currentUser?.name || 'Unknown User',
      timestamp: new Date(),
      count,
    }, ...prev]);
  };

  const resetForm = () => setForm({ name: '', code: '', currency: 'USD', parentEntityId: '', isActive: true });

  const handleCreate = async () => {
    setLoading(true);
    const result = await actions.createEntity({
      tenantId: currentTenant?.id || '',
      name: form.name,
      code: form.code,
      currency: form.currency,
      parentEntityId: form.parentEntityId || undefined,
      isActive: form.isActive,
    });
    setLoading(false);
    if (result.success) {
      toast.success('Client created');
      setShowCreate(false);
      resetForm();
    } else {
      toast.error(result.error.message);
    }
  };

  const handleEdit = (client: Entity) => {
    setEditClient(client);
    setForm({
      name: client.name,
      code: client.code,
      currency: client.currency,
      parentEntityId: client.parentEntityId || '',
      isActive: client.isActive,
    });
  };

  const handleUpdate = async () => {
    if (!editClient) return;
    setLoading(true);
    const result = await actions.updateEntity(editClient.id, {
      name: form.name,
      code: form.code,
      currency: form.currency,
      parentEntityId: form.parentEntityId || undefined,
      isActive: form.isActive,
    });
    setLoading(false);
    if (result.success) {
      toast.success('Client updated');
      setEditClient(null);
      resetForm();
    } else {
      toast.error(result.error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (entities.length <= 1) {
      toast.error('Cannot delete the last client');
      setDeleteTarget(null);
      return;
    }
    const deletedName = deleteTarget?.name || entities.find(e => e.id === id)?.name || 'Unknown';
    setDeleteLoading(true);
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.deleteEntity(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) {
      addAuditEntry('delete', deletedName, id);
      toast.success('Client deleted');
    }
    else toast.error(result.error.message);
  };

  const handleBulkDelete = async () => {
    const toDelete = [...selectedIds].filter(id => id !== selectedEntityId);
    if (entities.length - toDelete.length < 1) {
      toast.error('Cannot delete all clients — at least one must remain');
      setBulkDeleteOpen(false);
      return;
    }
    setBulkDeleteLoading(true);
    const names: string[] = [];
    let successCount = 0;
    for (const id of toDelete) {
      const name = entities.find(e => e.id === id)?.name || 'Unknown';
      const result = await actions.deleteEntity(id);
      if (result.success) {
        names.push(name);
        successCount++;
      }
    }
    if (successCount > 0) {
      addAuditEntry('bulk_delete', names.join(', '), toDelete.join(','), successCount);
      toast.success(`${successCount} client${successCount > 1 ? 's' : ''} deleted`);
    }
    setSelectedIds(new Set());
    setBulkDeleteLoading(false);
    setBulkDeleteOpen(false);
  };

  const handleSelect = (id: string) => {
    actions.setSelectedEntity(id);
    toast.success(`Switched to ${entities.find(e => e.id === id)?.name}`);
  };

  const handleAddChild = (parentId: string) => {
    const parent = entities.find(e => e.id === parentId);
    resetForm();
    setForm(f => ({ ...f, parentEntityId: parentId, currency: parent?.currency || 'USD' }));
    setShowCreate(true);
  };

  // Recursive hierarchy renderer
  const getChildren = (parentId: string): Entity[] => entities.filter(e => e.parentEntityId === parentId);
  const getDepth = (entityId: string): number => {
    const entity = entities.find(e => e.id === entityId);
    if (!entity?.parentEntityId) return 0;
    return 1 + getDepth(entity.parentEntityId);
  };

  // Toggle collapse
  const toggleCollapse = (nodeId: string) => {
    setCollapsedNodes(prev => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };

  const renderHierarchyNode = (node: Entity, depth: number) => {
    const children = getChildren(node.id);
    const isRoot = !node.parentEntityId;
    const isSelected = selectedEntityId === node.id;
    const isCollapsed = collapsedNodes.has(node.id);
    const hasChildren = children.length > 0;
    return (
      <div key={node.id}>
        <div
          className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
            isRoot ? 'bg-brand-primary-light/30 border border-brand-primary/20' : 'hover:bg-muted/50'
          } ${isSelected ? 'ring-2 ring-brand-primary ring-offset-1' : ''}`}
          style={{ marginLeft: depth > 0 ? 0 : undefined }}
        >
          <div className="flex items-center gap-3">
            {hasChildren ? (
              <button
                onClick={() => toggleCollapse(node.id)}
                className="p-0.5 rounded hover:bg-muted transition-colors"
              >
                {isCollapsed ? (
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </button>
            ) : (
              <span className="w-5" />
            )}
            <Building2 className={`h-${isRoot ? 5 : 4} w-${isRoot ? 5 : 4} ${isRoot ? 'text-brand-primary' : 'text-muted-foreground'}`} />
            <div>
              <div className="flex items-center gap-2">
                <p className={isRoot ? '' : 'text-sm'} style={{ fontWeight: isRoot ? 600 : 500 }}>{node.name}</p>
                {isSelected && <Badge className="bg-brand-primary text-white border-0 text-[10px]">Active</Badge>}
                {!node.isActive && <Badge className="bg-muted text-muted-foreground border-0 text-[10px]">Inactive</Badge>}
              </div>
              <p className="text-xs text-muted-foreground">{node.code} &middot; {node.currency}{isRoot ? ' &middot; Root' : ''}{children.length > 0 ? ` &middot; ${children.length} child${children.length > 1 ? 'ren' : ''}` : ''}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" className="h-7 text-xs gap-1 text-muted-foreground" onClick={() => handleAddChild(node.id)}>
              <Plus className="h-3 w-3" /> Add Child
            </Button>
            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleEdit(node)}><Pencil className="h-3 w-3" /></Button>
          </div>
        </div>
        {hasChildren && !isCollapsed && (
          <div className="ml-8 mt-1.5 space-y-1.5 border-l-2 border-muted pl-4">
            {children.map(child => renderHierarchyNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Clients</h1>
          <p className="text-muted-foreground">Manage client organisations pulled from SmartBooks. Each client has its own books, currency, and chart of accounts.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setShowAuditLog(!showAuditLog)}>
            <History className="h-4 w-4" /> Audit Log
            {auditLog.length > 0 && (
              <Badge className="bg-brand-primary text-white border-0 text-[10px] ml-1">{auditLog.length}</Badge>
            )}
          </Button>
          <Button className="gap-2" onClick={() => { resetForm(); setShowCreate(true); }}>
            <Plus className="h-4 w-4" /> Add Client
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-brand-primary-light rounded-lg"><Building2 className="w-6 h-6 text-brand-primary" /></div>
              <div>
                <p className="text-sm text-muted-foreground">Total Clients</p>
                <p className="text-2xl" style={{ fontWeight: 700 }}>{entities.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-brand-success-light rounded-lg"><Check className="w-6 h-6 text-brand-success" /></div>
              <div>
                <p className="text-sm text-muted-foreground">Active Clients</p>
                <p className="text-2xl" style={{ fontWeight: 700 }}>{activeClients.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-brand-warning-light rounded-lg"><Globe className="w-6 h-6 text-brand-warning" /></div>
              <div>
                <p className="text-sm text-muted-foreground">Currencies</p>
                <p className="text-2xl" style={{ fontWeight: 700 }}>{currencies.length}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{currencies.join(', ')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Audit Log */}
      {showAuditLog && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2"><History className="h-5 w-5" /> Audit Log</CardTitle>
                <CardDescription>Track of all client deletion operations performed during this session.</CardDescription>
              </div>
              {auditLog.length > 0 && (
                <Button variant="outline" size="sm" onClick={() => setAuditLog([])}>Clear Log</Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {auditLog.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No audit entries yet. Delete operations will be logged here.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {auditLog.map(entry => (
                  <div key={entry.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 border border-muted">
                    <div className={`p-1.5 rounded-md mt-0.5 ${entry.action === 'bulk_delete' ? 'bg-brand-error/10' : 'bg-brand-warning-light'}`}>
                      <Trash2 className={`h-3.5 w-3.5 ${entry.action === 'bulk_delete' ? 'text-brand-error' : 'text-brand-warning'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm" style={{ fontWeight: 500 }}>
                          {entry.action === 'bulk_delete'
                            ? `Bulk deleted ${entry.count} client${(entry.count || 0) > 1 ? 's' : ''}`
                            : `Deleted "${entry.targetName}"`}
                        </p>
                        <Badge className="bg-brand-error/10 text-brand-error border-0 text-[10px]">
                          {entry.action === 'bulk_delete' ? 'Bulk' : 'Single'}
                        </Badge>
                      </div>
                      {entry.action === 'bulk_delete' && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{entry.targetName}</p>
                      )}
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><User className="h-3 w-3" />{entry.performedBy}</span>
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{entry.timestamp.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Search + Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Client Directory</CardTitle>
              <CardDescription>Organisations synced from SmartBooks. The active client determines which books you see across all modules.</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              {selectedIds.size > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  className="gap-2"
                  onClick={() => setBulkDeleteOpen(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Selected ({selectedIds.size})
                </Button>
              )}
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search clients..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>
          </div>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Select all"
                />
              </TableHead>
              <TableHead>Client Name</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Currency</TableHead>
              <TableHead>Parent</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(client => (
              <TableRow key={client.id} className={selectedEntityId === client.id ? 'bg-brand-primary-light/30' : ''}>
                <TableCell>
                  <Checkbox
                    checked={selectedIds.has(client.id)}
                    onCheckedChange={() => toggleSelect(client.id)}
                    disabled={selectedEntityId === client.id}
                    aria-label={`Select ${client.name}`}
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs text-white ${selectedEntityId === client.id ? 'bg-brand-primary' : 'bg-muted-foreground/50'}`} style={{ fontWeight: 600 }}>
                      {client.code.split('-').map(s => s[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <p style={{ fontWeight: 500 }}>{client.name}</p>
                      {selectedEntityId === client.id && (
                        <Badge className="bg-brand-primary text-white border-0 text-[10px] mt-0.5">Active</Badge>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm text-muted-foreground">{client.code}</TableCell>
                <TableCell>
                  <Badge className="bg-brand-primary-light text-brand-primary border-0 text-xs">{client.currency}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {client.parentEntityId
                    ? entities.find(e => e.id === client.parentEntityId)?.name || '-'
                    : <span className="text-xs italic">Root</span>
                  }
                </TableCell>
                <TableCell>
                  <Badge className={`text-xs border-0 ${client.isActive ? 'bg-brand-success-light text-brand-success' : 'bg-muted text-muted-foreground'}`}>
                    {client.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-1 justify-end">
                    {selectedEntityId !== client.id && (
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => handleSelect(client.id)}>
                        <Check className="h-3 w-3" /> Select
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleEdit(client)}>
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-brand-error"
                      disabled={loadingIds.has(client.id) || selectedEntityId === client.id}
                      onClick={() => setDeleteTarget({ id: client.id, name: client.name })}
                    >
                      {loadingIds.has(client.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Hierarchy visualization */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2"><GitBranch className="h-5 w-5" /> Client Hierarchy</CardTitle>
              <CardDescription>Multi-level parent-child relationships. Add children at any level to build your group structure.</CardDescription>
            </div>
            <Badge className="bg-brand-primary-light text-brand-primary border-0 text-xs">
              {entities.filter(e => !e.parentEntityId).length} root{entities.filter(e => !e.parentEntityId).length !== 1 ? 's' : ''} &middot; {Math.max(...entities.map(e => getDepth(e.id))) + 1} levels
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {entities.filter(e => !e.parentEntityId).map(root => renderHierarchyNode(root, 0))}
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <FormDialog
        open={showCreate || !!editClient}
        onClose={() => { setShowCreate(false); setEditClient(null); resetForm(); }}
        title={editClient ? 'Edit Client' : 'Add Client'}
        onSubmit={editClient ? handleUpdate : handleCreate}
        loading={loading}
        submitLabel={editClient ? 'Update' : 'Create'}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Client Name</Label>
              <Input className="mt-1.5" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Acme Corp (AU)" />
            </div>
            <div>
              <Label>Client Code</Label>
              <Input className="mt-1.5" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} placeholder="e.g. ACME-AU" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Currency</Label>
              <Select value={form.currency} onValueChange={v => setForm(f => ({ ...f, currency: v }))}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD - US Dollar</SelectItem>
                  <SelectItem value="GBP">GBP - British Pound</SelectItem>
                  <SelectItem value="EUR">EUR - Euro</SelectItem>
                  <SelectItem value="AUD">AUD - Australian Dollar</SelectItem>
                  <SelectItem value="CAD">CAD - Canadian Dollar</SelectItem>
                  <SelectItem value="JPY">JPY - Japanese Yen</SelectItem>
                  <SelectItem value="ZAR">ZAR - South African Rand</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Parent Client</Label>
              <Select value={form.parentEntityId || '__none__'} onValueChange={v => setForm(f => ({ ...f, parentEntityId: v === '__none__' ? '' : v }))}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None (Root)</SelectItem>
                  {entities.filter(e => e.id !== editClient?.id).map(e => (
                    <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} />
            <Label>Active</Label>
          </div>
          <div className="bg-muted/50 p-4 rounded-lg text-sm">
            <p style={{ fontWeight: 500 }} className="text-brand-primary mb-1">SmartBooks Integration</p>
            <p className="text-muted-foreground">In production, clients are synced from the SmartBooks application. In mock mode, clients are managed locally.</p>
          </div>
        </div>
      </FormDialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Client?"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? All associated data (accounts, transactions, etc.) will be permanently removed.`}
        onConfirm={() => { if (deleteTarget) handleDelete(deleteTarget.id); }}
        loading={deleteLoading}
      />

      {/* Bulk Delete Confirmation Dialog */}
      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        title={`Delete ${selectedIds.size} Client${selectedIds.size > 1 ? 's' : ''}?`}
        description={`You are about to permanently delete ${selectedIds.size} client${selectedIds.size > 1 ? 's' : ''} and all associated data. This action cannot be undone.`}
        confirmLabel={`Delete ${selectedIds.size} Client${selectedIds.size > 1 ? 's' : ''}`}
        onConfirm={handleBulkDelete}
        loading={bulkDeleteLoading}
      />
    </div>
  );
}