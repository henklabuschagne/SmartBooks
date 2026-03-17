import { useState } from 'react';
import { Settings, Building2, Users, Shield, Globe, Bell, Save, Loader2, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { useAppStore } from '../../hooks/useAppStore';
import { toast } from 'sonner';
import { useNavigate } from 'react-router';

const permissions = [
  { module: 'General Ledger', permissions: ['View accounts', 'Create journals', 'Post journals', 'Close periods'] },
  { module: 'Accounts Receivable', permissions: ['View invoices', 'Create invoices', 'Manage customers', 'Apply credit notes'] },
  { module: 'Accounts Payable', permissions: ['View bills', 'Create bills', 'Approve bills', 'Create purchase orders'] },
  { module: 'Banking', permissions: ['View transactions', 'Reconcile', 'Create transfers', 'Manage rules'] },
  { module: 'Fixed Assets', permissions: ['View assets', 'Create assets', 'Run depreciation', 'Dispose assets'] },
  { module: 'Inventory', permissions: ['View items', 'Create items', 'Stock movements', 'Valuations'] },
  { module: 'Reports', permissions: ['View reports', 'Generate reports', 'Export reports', 'Custom reports'] },
];

export function SettingsPage() {
  const { currentUser, currentTenant, selectedEntity } = useAppStore('auth', 'entities');
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [entitySettings, setEntitySettings] = useState({
    autoNumbering: true,
    multiCurrency: true,
    requireApprovals: true,
    twoWayMatching: true,
    budgetWarnings: true,
    fiscalYearEnd: 'December',
    defaultTaxRate: '10',
    numberPrefix: selectedEntity?.code || '',
  });

  const handleSave = async () => {
    setSaving(true);
    await new Promise(r => setTimeout(r, 600));
    setSaving(false);
    toast.success('Settings saved');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Settings</h1>
          <p className="text-muted-foreground">System configuration and preferences</p>
        </div>
        <Button className="gap-2" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Changes
        </Button>
      </div>

      <Tabs defaultValue="organization">
        <TabsList>
          <TabsTrigger value="organization">Organization</TabsTrigger>
          <TabsTrigger value="entity">Client Config</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
          <TabsTrigger value="automation">Automation</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="organization" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" /> Organization Details</CardTitle>
              <CardDescription>Managed by SmartBooks platform</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Organization Name</Label><Input value={currentTenant.name} readOnly className="mt-1.5" /></div>
                <div><Label>Base Currency</Label><Input value={currentTenant.baseCurrency} readOnly className="mt-1.5" /></div>
                <div><Label>Tenant ID</Label><Input value={currentTenant.id} readOnly className="mt-1.5 font-mono text-xs" /></div>
                <div><Label>Clients</Label><Input value={`${3} active clients`} readOnly className="mt-1.5" /></div>
              </div>
              <div className="p-4 bg-brand-primary-light rounded-lg border border-brand-secondary">
                <p className="text-sm text-brand-main" style={{ fontWeight: 500 }}>Organization settings are managed via the SmartBooks platform.</p>
                <p className="text-xs text-brand-primary mt-1">Contact your platform administrator for changes.</p>
              </div>
              <Button variant="outline" className="gap-2" onClick={() => navigate('/clients')}>
                <ExternalLink className="h-4 w-4" /> Manage Clients
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> Current User</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Display Name</Label><Input value={currentUser?.displayName || ''} readOnly className="mt-1.5" /></div>
                <div><Label>Email</Label><Input value={currentUser?.email || ''} readOnly className="mt-1.5" /></div>
              </div>
              <div><Label>Roles</Label>
                <div className="flex gap-2 mt-1.5">
                  {currentUser?.roles.map(role => (
                    <Badge key={role} className="bg-brand-primary-light text-brand-primary border-0">{role}</Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="entity" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Globe className="h-5 w-5" /> Client Configuration</CardTitle>
              <CardDescription>Settings for {selectedEntity?.name}. To manage client details, use the <button className="text-brand-primary underline" onClick={() => navigate('/clients')}>Clients page</button>.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Client Name</Label><Input value={selectedEntity?.name || ''} className="mt-1.5" readOnly /></div>
                <div><Label>Client Code</Label><Input value={selectedEntity?.code || ''} className="mt-1.5" readOnly /></div>
                <div><Label>Currency</Label><Input value={selectedEntity?.currency || ''} readOnly className="mt-1.5" /></div>
                <div><Label>Financial Year End</Label>
                  <Select value={entitySettings.fiscalYearEnd} onValueChange={v => setEntitySettings(s => ({ ...s, fiscalYearEnd: v }))}>
                    <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Default Tax Rate (%)</Label><Input type="number" className="mt-1.5" value={entitySettings.defaultTaxRate} onChange={e => setEntitySettings(s => ({ ...s, defaultTaxRate: e.target.value }))} /></div>
                <div><Label>Document Prefix</Label><Input className="mt-1.5" value={entitySettings.numberPrefix} onChange={e => setEntitySettings(s => ({ ...s, numberPrefix: e.target.value }))} /></div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Feature Toggles</CardTitle>
              <CardDescription>Enable or disable features for this entity</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { key: 'autoNumbering', label: 'Auto-numbering', desc: 'Automatically assign sequential numbers to transactions' },
                { key: 'multiCurrency', label: 'Multi-currency Support', desc: 'Enable foreign currency transactions' },
                { key: 'requireApprovals', label: 'Require Approvals', desc: 'Route transactions through approval workflows' },
                { key: 'twoWayMatching', label: 'Two-Way PO Matching', desc: 'Match bills to purchase orders automatically' },
                { key: 'budgetWarnings', label: 'Budget Warnings', desc: 'Alert when project costs exceed budget thresholds' },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <p className="text-sm" style={{ fontWeight: 500 }}>{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch
                    checked={(entitySettings as any)[item.key]}
                    onCheckedChange={v => setEntitySettings(s => ({ ...s, [item.key]: v }))}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="permissions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Shield className="h-5 w-5" /> Role Permissions Matrix</CardTitle>
              <CardDescription>Map SmartBooks roles to finance-specific permissions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-brand-primary-light rounded-lg border border-brand-secondary mb-6">
                <p className="text-sm text-brand-main" style={{ fontWeight: 500 }}>Company roles are defined in SmartBooks.</p>
                <p className="text-xs text-brand-primary mt-1">Here you map those roles to finance-specific permissions.</p>
              </div>
              <div className="space-y-6">
                {permissions.map(group => (
                  <div key={group.module}>
                    <h4 className="mb-3 text-brand-primary" style={{ fontWeight: 600 }}>{group.module}</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {group.permissions.map(perm => (
                        <div key={perm} className="flex items-center justify-between p-3 border rounded-lg">
                          <span className="text-sm">{perm}</span>
                          <Switch defaultChecked />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="automation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Automation Rules</CardTitle>
              <CardDescription>Configure automated workflows and scheduled tasks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { label: 'Auto-post Recurring Journals', desc: 'Automatically post recurring journal entries on schedule', enabled: true },
                { label: 'Send Invoice Reminders', desc: 'Email payment reminders for invoices approaching due date', enabled: true },
                { label: 'Bank Feed Auto-import', desc: 'Automatically import bank transactions daily', enabled: true },
                { label: 'Auto-apply Reconciliation Rules', desc: 'Run matching rules on new bank transactions', enabled: true },
                { label: 'Low Stock Alerts', desc: 'Send notifications when inventory falls below reorder point', enabled: false },
                { label: 'Auto-calculate Depreciation', desc: 'Schedule monthly depreciation calculations', enabled: false },
                { label: 'Overdue Invoice Escalation', desc: 'Escalate overdue invoices to management after 60 days', enabled: false },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <p className="text-sm" style={{ fontWeight: 500 }}>{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch defaultChecked={item.enabled} />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Bell className="h-5 w-5" /> Notification Preferences</CardTitle>
              <CardDescription>Choose what notifications you receive</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { label: 'Approval Requests', desc: 'When a new approval is assigned to you', channel: 'In-app + Email' },
                { label: 'Overdue Invoices', desc: 'When an invoice passes its due date', channel: 'In-app' },
                { label: 'Bank Feed Sync', desc: 'When new transactions are imported', channel: 'In-app' },
                { label: 'Period Close Reminders', desc: 'Reminders for upcoming period close dates', channel: 'In-app + Email' },
                { label: 'Budget Alerts', desc: 'When project costs exceed 80% of budget', channel: 'In-app' },
                { label: 'Inventory Alerts', desc: 'Low stock and reorder notifications', channel: 'In-app' },
                { label: 'System Updates', desc: 'Product updates and maintenance notices', channel: 'Email' },
              ].map((pref, i) => (
                <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <p className="text-sm" style={{ fontWeight: 500 }}>{pref.label}</p>
                    <p className="text-xs text-muted-foreground">{pref.desc}</p>
                    <Badge className="bg-muted text-muted-foreground border-0 text-[10px] mt-1">{pref.channel}</Badge>
                  </div>
                  <Switch defaultChecked />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}