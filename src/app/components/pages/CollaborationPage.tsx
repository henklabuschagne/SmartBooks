import { useState } from 'react';
import { Users, Plus, Mail, Shield, Eye, Clock, Loader2, UserX, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useAppStore } from '../../hooks/useAppStore';
import { FormDialog } from '../shared/FormDialog';
import { toast } from 'sonner';

const accessLabels: Record<string, string> = {
  view_invoices: 'View Invoices',
  view_statements: 'View Statements',
  full_portal: 'Full Portal Access',
};

export function CollaborationPage() {
  const { collaborationInvites, selectedEntityId, actions } = useAppStore('collaborationInvites', 'entities');
  const [showInvite, setShowInvite] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [form, setForm] = useState({ clientName: '', clientEmail: '', accessLevel: 'view_invoices' as 'view_invoices' | 'view_statements' | 'full_portal' });

  const entityInvites = collaborationInvites.filter(ci => ci.entityId === selectedEntityId);
  const activeCount = entityInvites.filter(ci => ci.status === 'active').length;
  const pendingCount = entityInvites.filter(ci => ci.status === 'pending').length;

  const handleCreateInvite = async () => {
    setLoading(true);
    const result = await actions.createCollaborationInvite({
      entityId: selectedEntityId, clientName: form.clientName, clientEmail: form.clientEmail,
      status: 'pending', accessLevel: form.accessLevel,
      invitedAt: new Date().toISOString(),
    });
    setLoading(false);
    if (result.success) { toast.success('Invitation sent'); setShowInvite(false); setForm({ clientName: '', clientEmail: '', accessLevel: 'view_invoices' }); }
  };

  const handleRevoke = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(id));
    const result = await actions.revokeCollaborationInvite(id);
    setLoadingIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    if (result.success) toast.success('Access revoked');
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = { pending: 'bg-brand-warning-light text-brand-warning border-0', active: 'bg-brand-success-light text-brand-success border-0', revoked: 'bg-muted text-muted-foreground border-0' };
    return <Badge className={`${styles[status] || ''} text-xs`}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Client Collaboration</h1>
          <p className="text-muted-foreground">Invite clients to view invoices, statements, and collaborate on documents</p>
        </div>
        <Button className="gap-2" onClick={() => setShowInvite(true)}><Plus className="h-4 w-4" /> Invite Client</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-success-light rounded-lg"><Users className="w-6 h-6 text-brand-success" /></div><div><p className="text-sm text-muted-foreground">Active Portals</p><p className="text-2xl" style={{ fontWeight: 700 }}>{activeCount}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-warning-light rounded-lg"><Mail className="w-6 h-6 text-brand-warning" /></div><div><p className="text-sm text-muted-foreground">Pending Invitations</p><p className="text-2xl" style={{ fontWeight: 700 }}>{pendingCount}</p></div></div></CardContent></Card>
        <Card><CardContent className="p-6"><div className="flex items-center gap-4"><div className="p-3 bg-brand-primary-light rounded-lg"><Shield className="w-6 h-6 text-brand-primary" /></div><div><p className="text-sm text-muted-foreground">Total Invites</p><p className="text-2xl" style={{ fontWeight: 700 }}>{entityInvites.length}</p></div></div></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ExternalLink className="h-5 w-5" /> Client Portal Access</CardTitle>
          <CardDescription>Manage client access to your financial data through the self-service portal</CardDescription>
        </CardHeader>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Client</TableHead><TableHead>Email</TableHead><TableHead>Access Level</TableHead>
            <TableHead>Status</TableHead><TableHead>Invited</TableHead><TableHead>Last Accessed</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {entityInvites.map(ci => (
              <TableRow key={ci.id}>
                <TableCell style={{ fontWeight: 500 }}>{ci.clientName}</TableCell>
                <TableCell className="text-muted-foreground">{ci.clientEmail}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-xs">{accessLabels[ci.accessLevel] || ci.accessLevel}</Badge>
                </TableCell>
                <TableCell>{statusBadge(ci.status)}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{new Date(ci.invitedAt).toLocaleDateString()}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{ci.lastAccessedAt ? new Date(ci.lastAccessedAt).toLocaleDateString() : '-'}</TableCell>
                <TableCell className="text-right">
                  {ci.status !== 'revoked' && (
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1 text-brand-error" disabled={loadingIds.has(ci.id)} onClick={() => handleRevoke(ci.id)}>
                      {loadingIds.has(ci.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <UserX className="h-3 w-3" />} Revoke
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Portal Features Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-dashed">
          <CardContent className="p-6 text-center">
            <Eye className="w-8 h-8 mx-auto mb-3 text-brand-primary" />
            <h3 className="mb-1" style={{ fontWeight: 600 }}>View Invoices</h3>
            <p className="text-sm text-muted-foreground">Clients can view and download their invoices and payment history</p>
          </CardContent>
        </Card>
        <Card className="border-dashed">
          <CardContent className="p-6 text-center">
            <Shield className="w-8 h-8 mx-auto mb-3 text-brand-primary" />
            <h3 className="mb-1" style={{ fontWeight: 600 }}>View Statements</h3>
            <p className="text-sm text-muted-foreground">Access account statements, aging reports, and transaction history</p>
          </CardContent>
        </Card>
        <Card className="border-dashed">
          <CardContent className="p-6 text-center">
            <Users className="w-8 h-8 mx-auto mb-3 text-brand-primary" />
            <h3 className="mb-1" style={{ fontWeight: 600 }}>Full Portal</h3>
            <p className="text-sm text-muted-foreground">Complete access including document sharing and communication tools</p>
          </CardContent>
        </Card>
      </div>

      <FormDialog open={showInvite} onClose={() => setShowInvite(false)} title="Invite Client" onSubmit={handleCreateInvite} loading={loading} submitLabel="Send Invitation">
        <div className="space-y-4">
          <div><Label>Client Name</Label><Input className="mt-1.5" value={form.clientName} onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))} placeholder="e.g. TechStart Inc." /></div>
          <div><Label>Client Email</Label><Input type="email" className="mt-1.5" value={form.clientEmail} onChange={e => setForm(f => ({ ...f, clientEmail: e.target.value }))} placeholder="billing@client.com" /></div>
          <div><Label>Access Level</Label>
            <select className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.accessLevel} onChange={e => setForm(f => ({ ...f, accessLevel: e.target.value as any }))}>
              <option value="view_invoices">View Invoices - Can view and download invoices</option>
              <option value="view_statements">View Statements - Invoices + account statements</option>
              <option value="full_portal">Full Portal - Complete access with document sharing</option>
            </select>
          </div>
          <div className="bg-brand-primary-light/50 p-4 rounded-lg text-sm">
            <p style={{ fontWeight: 500 }} className="text-brand-primary mb-1">What happens next?</p>
            <p className="text-muted-foreground">An email invitation will be sent to the client. They will be able to create an account and access the portal based on the access level you select.</p>
          </div>
        </div>
      </FormDialog>
    </div>
  );
}
