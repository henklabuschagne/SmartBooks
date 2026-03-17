import { useState } from 'react';
import { FileText, Upload, FolderOpen, Search, Trash2, Download, File, FileSpreadsheet, FileCheck } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { useAppStore } from '../../hooks/useAppStore';
import { FormDialog } from '../shared/FormDialog';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { toast } from 'sonner';

export function DocumentsPage() {
  const { documents, selectedEntityId, actions } = useAppStore('documents', 'entities');
  const [showUpload, setShowUpload] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [form, setForm] = useState({ name: '', type: 'other' as const, tags: '' });
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const entityDocs = documents.filter(d => d.entityId === selectedEntityId);
  const filteredDocs = entityDocs.filter(d => {
    const matchesSearch = d.name.toLowerCase().includes(search.toLowerCase()) || d.tags.some(t => t.toLowerCase().includes(search.toLowerCase()));
    const matchesType = typeFilter === 'all' || d.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const formatSize = (bytes: number) => {
    if (bytes > 1000000) return `${(bytes / 1000000).toFixed(1)} MB`;
    return `${(bytes / 1000).toFixed(0)} KB`;
  };

  const typeIcon = (type: string) => {
    switch (type) {
      case 'invoice': return <FileText className="h-4 w-4 text-brand-primary" />;
      case 'receipt': return <FileCheck className="h-4 w-4 text-brand-success" />;
      case 'contract': return <File className="h-4 w-4 text-brand-warning" />;
      case 'report': return <FileSpreadsheet className="h-4 w-4 text-brand-error" />;
      default: return <File className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const handleUpload = async () => {
    setLoading(true);
    const result = await actions.createDocument({
      entityId: selectedEntityId, name: form.name, type: form.type as any,
      size: Math.floor(Math.random() * 5000000) + 100000,
      uploadedBy: 'Jane Doe', uploadedAt: new Date().toISOString(),
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
    } as any);
    setLoading(false);
    if (result.success) { toast.success('Document uploaded'); setShowUpload(false); setForm({ name: '', type: 'other', tags: '' }); }
    else toast.error('Upload failed');
  };

  const handleDelete = async (id: string) => {
    setDeleteLoading(true);
    const result = await actions.deleteDocument(id);
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (result.success) toast.success('Document deleted');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Documents</h1>
          <p className="text-muted-foreground">Document management, sharing, and collaboration</p>
        </div>
        <Button className="gap-2" onClick={() => setShowUpload(true)}><Upload className="h-4 w-4" /> Upload Document</Button>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search documents or tags..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="All types" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="invoice">Invoice</SelectItem>
            <SelectItem value="receipt">Receipt</SelectItem>
            <SelectItem value="contract">Contract</SelectItem>
            <SelectItem value="report">Report</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredDocs.length === 0 ? (
        <Card>
          <CardContent className="p-12">
            <div className="text-center">
              <FolderOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="mb-2">No documents found</h3>
              <p className="text-sm text-muted-foreground mb-4">Upload documents to share with your team and clients</p>
              <Button className="gap-2" onClick={() => setShowUpload(true)}><Upload className="h-4 w-4" /> Upload Document</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Name</TableHead><TableHead>Type</TableHead><TableHead>Size</TableHead>
              <TableHead>Uploaded By</TableHead><TableHead>Date</TableHead><TableHead>Tags</TableHead>
              <TableHead>Linked To</TableHead><TableHead className="text-right">Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filteredDocs.map(doc => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {typeIcon(doc.type)}
                      <span style={{ fontWeight: 500 }}>{doc.name}</span>
                    </div>
                  </TableCell>
                  <TableCell><Badge className="bg-brand-primary-light text-brand-primary border-0 text-xs">{doc.type.charAt(0).toUpperCase() + doc.type.slice(1)}</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{formatSize(doc.size)}</TableCell>
                  <TableCell className="text-muted-foreground">{doc.uploadedBy}</TableCell>
                  <TableCell className="text-muted-foreground">{new Date(doc.uploadedAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {doc.tags.map(tag => <Badge key={tag} className="bg-muted text-muted-foreground border-0 text-[10px]">{tag}</Badge>)}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">{doc.linkedType ? `${doc.linkedType}: ${doc.linkedTo}` : '-'}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => toast.success('Downloaded (mock)')}><Download className="h-3 w-3" /></Button>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-brand-error" onClick={() => setDeleteTarget({ id: doc.id, name: doc.name })}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <FormDialog open={showUpload} onClose={() => setShowUpload(false)} title="Upload Document" onSubmit={handleUpload} loading={loading} submitLabel="Upload">
        <div className="space-y-4">
          <div><Label>File Name</Label><Input className="mt-1.5" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Invoice Q1 Report.pdf" /></div>
          <div><Label>Document Type</Label>
            <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v as any }))}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="invoice">Invoice</SelectItem>
                <SelectItem value="receipt">Receipt</SelectItem>
                <SelectItem value="contract">Contract</SelectItem>
                <SelectItem value="report">Report</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label>Tags (comma-separated)</Label><Input className="mt-1.5" value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="e.g. quarterly, board" /></div>
          <div className="border-2 border-dashed rounded-lg p-8 text-center">
            <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Drag & drop or click to select file</p>
            <p className="text-xs text-muted-foreground mt-1">PDF, Excel, Word, Images up to 10MB</p>
          </div>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete Document"
        description={`Are you sure you want to delete the document "${deleteTarget?.name}"? This action cannot be undone.`}
        loading={deleteLoading}
        onConfirm={() => handleDelete(deleteTarget?.id || '')}
      />
    </div>
  );
}