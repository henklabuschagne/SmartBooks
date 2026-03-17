import { useState } from 'react';
import { Plug, CheckCircle2, Clock, Key, Settings, ExternalLink, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../ui/dialog';
import { toast } from 'sonner';

interface Integration {
  id: string;
  name: string;
  description: string;
  status: 'connected' | 'available';
  category: string;
  icon: string;
  lastSync?: string;
  config?: Record<string, string>;
}

const integrations: Integration[] = [
  { id: '1', name: 'Bank Feeds', description: 'Automatic bank transaction imports via Open Banking', status: 'connected', category: 'Banking', icon: 'bank', lastSync: '2026-03-17T08:00:00Z', config: { provider: 'Plaid', syncFrequency: 'Every 6 hours' } },
  { id: '2', name: 'Stripe', description: 'Payment processing, invoicing, and reconciliation', status: 'connected', category: 'Payments', icon: 'payment', lastSync: '2026-03-17T07:30:00Z', config: { mode: 'Live', webhooks: 'Enabled' } },
  { id: '3', name: 'PayPal', description: 'PayPal payment collection and payout tracking', status: 'available', category: 'Payments', icon: 'payment' },
  { id: '4', name: 'Payroll Provider', description: 'Auto-post payroll journals and accruals', status: 'available', category: 'HR', icon: 'hr' },
  { id: '5', name: 'CRM (Salesforce)', description: 'Sync customers, contacts, and opportunities', status: 'available', category: 'CRM', icon: 'crm' },
  { id: '6', name: 'Webhooks', description: 'Custom event notifications to external systems', status: 'connected', category: 'Developer', icon: 'dev', config: { endpoints: '3 active', events: 'invoice.created, payment.received, approval.completed' } },
  { id: '7', name: 'Tax Engine', description: 'Automated tax calculations and compliance', status: 'available', category: 'Tax', icon: 'tax' },
  { id: '8', name: 'Document OCR', description: 'AI-powered document scanning and data extraction', status: 'available', category: 'Automation', icon: 'ai' },
];

export function IntegrationsPage() {
  const [configuring, setConfiguring] = useState<Integration | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [localIntegrations, setLocalIntegrations] = useState(integrations);
  const [apiKeys] = useState([
    { id: 'ak1', name: 'Production API Key', key: 'cpf_live_****************************7a3b', created: '2026-01-15', lastUsed: '2026-03-17', status: 'active' },
    { id: 'ak2', name: 'Test API Key', key: 'cpf_test_****************************9f2c', created: '2026-02-01', lastUsed: '2026-03-10', status: 'active' },
  ]);

  const connected = localIntegrations.filter(i => i.status === 'connected');
  const available = localIntegrations.filter(i => i.status === 'available');

  const handleConnect = async (id: string) => {
    setConnecting(id);
    await new Promise(r => setTimeout(r, 1500));
    setLocalIntegrations(prev => prev.map(i => i.id === id ? { ...i, status: 'connected' as const, lastSync: new Date().toISOString() } : i));
    setConnecting(null);
    toast.success('Integration connected');
  };

  const handleDisconnect = (id: string) => {
    setLocalIntegrations(prev => prev.map(i => i.id === id ? { ...i, status: 'available' as const } : i));
    setConfiguring(null);
    toast.success('Integration disconnected');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Integrations</h1>
        <p className="text-muted-foreground">Connect external services and manage API access</p>
      </div>

      <Tabs defaultValue="integrations">
        <TabsList>
          <TabsTrigger value="integrations">Integrations ({localIntegrations.length})</TabsTrigger>
          <TabsTrigger value="api-keys">API Keys ({apiKeys.length})</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
        </TabsList>

        <TabsContent value="integrations" className="space-y-6">
          {connected.length > 0 && (
            <div>
              <h3 className="mb-3 text-brand-primary" style={{ fontWeight: 600 }}>Connected ({connected.length})</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {connected.map(int => (
                  <Card key={int.id} className="hover:shadow-lg transition-shadow border-l-4 border-l-brand-success">
                    <CardHeader className="pb-2">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-brand-success-light rounded-lg"><Plug className="w-5 h-5 text-brand-success" /></div>
                        <div>
                          <CardTitle className="text-base">{int.name}</CardTitle>
                          <CardDescription className="text-xs">{int.description}</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div>
                          <Badge className="bg-brand-success-light text-brand-success border-0 text-xs gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Connected
                          </Badge>
                          {int.lastSync && (
                            <p className="text-[10px] text-muted-foreground mt-1">
                              Last sync: {new Date(int.lastSync).toLocaleString()}
                            </p>
                          )}
                        </div>
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setConfiguring(int)}>
                          <Settings className="h-3 w-3 mr-1" /> Configure
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="mb-3 text-muted-foreground" style={{ fontWeight: 600 }}>Available ({available.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {available.map(int => (
                <Card key={int.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-brand-primary-light rounded-lg"><Plug className="w-5 h-5 text-brand-primary" /></div>
                      <div>
                        <CardTitle className="text-base">{int.name}</CardTitle>
                        <CardDescription className="text-xs">{int.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <Badge className="bg-muted text-muted-foreground border-0 text-xs gap-1">
                        <Clock className="h-3 w-3" /> Available
                      </Badge>
                      <Button size="sm" className="h-7 text-xs gap-1" onClick={() => handleConnect(int.id)} disabled={connecting === int.id}>
                        {connecting === int.id ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                        Connect
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="api-keys">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2"><Key className="h-5 w-5" /> API Keys</CardTitle>
                  <CardDescription>Manage API keys for external access to SmartBooks</CardDescription>
                </div>
                <Button size="sm" className="text-xs" onClick={() => toast.success('New API key generated: cpf_live_****...new (mock)')}>Generate New Key</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {apiKeys.map(key => (
                <div key={key.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <p className="text-sm" style={{ fontWeight: 500 }}>{key.name}</p>
                    <p className="font-mono text-xs text-muted-foreground mt-1">{key.key}</p>
                    <div className="flex gap-4 mt-1 text-xs text-muted-foreground">
                      <span>Created: {key.created}</span>
                      <span>Last used: {key.lastUsed}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-brand-success-light text-brand-success border-0 text-xs">Active</Badge>
                    <Button size="sm" variant="outline" className="h-7 text-xs text-brand-error" onClick={() => toast.success('API key revoked (mock)')}>Revoke</Button>
                  </div>
                </div>
              ))}
              <div className="p-4 bg-brand-warning-light rounded-lg border border-brand-warning/30">
                <p className="text-sm text-brand-warning" style={{ fontWeight: 500 }}>Security Notice</p>
                <p className="text-xs text-muted-foreground mt-1">API keys provide full access to your financial data. Keep them secure and rotate regularly.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="webhooks">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Webhook Endpoints</CardTitle>
                  <CardDescription>Configure webhook endpoints for real-time event notifications</CardDescription>
                </div>
                <Button size="sm" className="text-xs" onClick={() => toast.success('Webhook endpoint added (mock)')}>Add Endpoint</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { url: 'https://api.example.com/webhooks/smartbooks', events: ['invoice.created', 'payment.received'], status: 'active', lastDelivery: '2026-03-17T07:45:00Z' },
                { url: 'https://hooks.slack.com/services/T0/B0/xxx', events: ['approval.completed', 'approval.rejected'], status: 'active', lastDelivery: '2026-03-16T14:30:00Z' },
                { url: 'https://n8n.internal.com/webhook/finance', events: ['bill.created', 'journal.posted'], status: 'active', lastDelivery: '2026-03-17T06:00:00Z' },
              ].map((wh, i) => (
                <div key={i} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-brand-success-light text-brand-success border-0 text-xs">{wh.status}</Badge>
                      <code className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">{wh.url}</code>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => toast.success(`Webhook test sent to ${wh.url} (mock)`)}>Test</Button>
                      <Button size="sm" variant="ghost" className="h-7 text-xs text-brand-error" onClick={() => toast.success('Webhook deleted (mock)')}>Delete</Button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Events:</span>
                    {wh.events.map(e => <Badge key={e} className="bg-muted text-muted-foreground border-0 text-[10px]">{e}</Badge>)}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">Last delivery: {new Date(wh.lastDelivery).toLocaleString()}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Configure Dialog */}
      <Dialog open={!!configuring} onOpenChange={() => setConfiguring(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configure {configuring?.name}</DialogTitle>
            <DialogDescription>{configuring?.description}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {configuring?.config && Object.entries(configuring.config).map(([key, value]) => (
              <div key={key}>
                <Label>{key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}</Label>
                <Input className="mt-1.5" value={value} readOnly />
              </div>
            ))}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="text-sm" style={{ fontWeight: 500 }}>Auto-sync</p>
                <p className="text-xs text-muted-foreground">Automatically sync data on schedule</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="text-sm" style={{ fontWeight: 500 }}>Error Notifications</p>
                <p className="text-xs text-muted-foreground">Get notified when sync fails</p>
              </div>
              <Switch defaultChecked />
            </div>
            {configuring?.lastSync && (
              <p className="text-xs text-muted-foreground">Last synchronized: {new Date(configuring.lastSync).toLocaleString()}</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" className="text-brand-error" onClick={() => configuring && handleDisconnect(configuring.id)}>Disconnect</Button>
            <Button onClick={() => { setConfiguring(null); toast.success('Configuration saved'); }}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}