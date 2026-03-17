import {
  DollarSign, TrendingUp, TrendingDown, CreditCard, FileText,
  AlertTriangle, CheckSquare, ArrowUpRight, ArrowDownRight, Clock,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from 'recharts';
import { useAppStore } from '../../hooks/useAppStore';

export function Dashboard() {
  const { selectedEntity, approvals, reads } = useAppStore('entities', 'invoices', 'bills', 'approvals', 'bankAccounts', 'dashboard');

  const metrics = reads.getDashboardMetrics();
  const cashFlow = reads.getCashFlowData();
  const revenueByEntity = reads.getRevenueByEntity();

  const pendingApprovals = approvals.filter(a => a.status === 'pending');

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedEntity?.currency || 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
  };

  const kpiCards = [
    {
      label: 'Total Revenue',
      value: formatCurrency(metrics.totalRevenue),
      trend: `+${metrics.revenueGrowth}%`,
      trendUp: true,
      icon: <DollarSign className="w-6 h-6 text-brand-success" />,
      bgColor: 'bg-brand-success-light',
    },
    {
      label: 'Total Expenses',
      value: formatCurrency(metrics.totalExpenses),
      trend: `${metrics.expenseGrowth}%`,
      trendUp: false,
      icon: <CreditCard className="w-6 h-6 text-brand-error" />,
      bgColor: 'bg-brand-error-light',
    },
    {
      label: 'Cash Balance',
      value: formatCurrency(metrics.cashBalance),
      sub: 'Across all accounts',
      icon: <TrendingUp className="w-6 h-6 text-brand-primary" />,
      bgColor: 'bg-brand-primary-light',
    },
    {
      label: 'Pending Approvals',
      value: metrics.pendingApprovals.toString(),
      sub: 'Requires your action',
      icon: <CheckSquare className="w-6 h-6 text-brand-warning" />,
      bgColor: 'bg-brand-warning-light',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl mb-2" style={{ fontWeight: 700 }}>Finance Dashboard</h1>
        <p className="text-muted-foreground">
          Overview for {selectedEntity?.name || 'All Clients'} &middot; March 2026
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {kpiCards.map((kpi, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`p-3 ${kpi.bgColor} rounded-lg`}>
                  {kpi.icon}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{kpi.label}</p>
                  <p className="text-2xl" style={{ fontWeight: 700 }}>{kpi.value}</p>
                  {kpi.trend && (
                    <div className="flex items-center gap-1 mt-0.5">
                      {kpi.trendUp ? (
                        <ArrowUpRight className="h-3 w-3 text-brand-success" />
                      ) : (
                        <ArrowDownRight className="h-3 w-3 text-brand-success" />
                      )}
                      <span className="text-xs text-brand-success">{kpi.trend} vs last month</span>
                    </div>
                  )}
                  {kpi.sub && (
                    <p className="text-xs text-muted-foreground mt-0.5">{kpi.sub}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cash Flow Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Cash Flow</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={cashFlow}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" tickFormatter={v => `$${v / 1000}k`} />
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                <Legend />
                <Bar dataKey="inflows" name="Inflows" fill="#5F966C" radius={[4, 4, 0, 0]} id="bar-inflows" />
                <Bar dataKey="outflows" name="Outflows" fill="#AB5A5C" radius={[4, 4, 0, 0]} id="bar-outflows" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Revenue by Client */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue by Client</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={revenueByEntity}
                  dataKey="revenue"
                  nameKey="entity"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  id="pie-revenue"
                  label={({ entity, percent }) => `${entity} (${(percent * 100).toFixed(0)}%)`}
                >
                  {revenueByEntity.map((entry, index) => (
                    <Cell key={`cell-${entry.entity}-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Bottom row: AR/AP Summary + Pending Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AR/AP Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Receivables & Payables</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-brand-success-light rounded-lg">
                <div className="flex items-center gap-3">
                  <ArrowUpRight className="h-5 w-5 text-brand-success" />
                  <div>
                    <p className="text-sm" style={{ fontWeight: 500 }}>Accounts Receivable</p>
                    <p className="text-xs text-muted-foreground">{metrics.overdueInvoices} overdue invoice(s)</p>
                  </div>
                </div>
                <p className="text-xl" style={{ fontWeight: 700 }}>{formatCurrency(metrics.accountsReceivable)}</p>
              </div>
              <div className="flex items-center justify-between p-4 bg-brand-error-light rounded-lg">
                <div className="flex items-center gap-3">
                  <ArrowDownRight className="h-5 w-5 text-brand-error" />
                  <div>
                    <p className="text-sm" style={{ fontWeight: 500 }}>Accounts Payable</p>
                    <p className="text-xs text-muted-foreground">Outstanding bills</p>
                  </div>
                </div>
                <p className="text-xl" style={{ fontWeight: 700 }}>{formatCurrency(metrics.accountsPayable)}</p>
              </div>
              <div className="flex items-center justify-between p-4 bg-brand-primary-light rounded-lg">
                <div className="flex items-center gap-3">
                  <DollarSign className="h-5 w-5 text-brand-primary" />
                  <div>
                    <p className="text-sm" style={{ fontWeight: 500 }}>Net Position</p>
                    <p className="text-xs text-muted-foreground">AR - AP</p>
                  </div>
                </div>
                <p className="text-xl" style={{ fontWeight: 700 }}>{formatCurrency(metrics.accountsReceivable - metrics.accountsPayable)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pending Approvals */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-brand-warning" />
              Pending Approvals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingApprovals.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No pending approvals</div>
              ) : (
                pendingApprovals.map(apr => (
                  <div key={apr.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        apr.type === 'bill' ? 'bg-brand-error-light' :
                        apr.type === 'purchase_order' ? 'bg-brand-warning-light' :
                        'bg-brand-primary-light'
                      }`}>
                        {apr.type === 'bill' ? <FileText className="h-4 w-4 text-brand-error" /> :
                         apr.type === 'purchase_order' ? <FileText className="h-4 w-4 text-brand-warning" /> :
                         <FileText className="h-4 w-4 text-brand-primary" />}
                      </div>
                      <div>
                        <p className="text-sm" style={{ fontWeight: 500 }}>{apr.referenceNumber}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-[200px]">{apr.description}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm" style={{ fontWeight: 600 }}>{formatCurrency(apr.amount)}</p>
                      <Badge className="bg-brand-warning-light text-brand-warning border-0 text-xs">
                        Pending
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}