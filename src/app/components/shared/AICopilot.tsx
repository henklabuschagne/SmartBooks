import { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, X, TrendingUp, AlertTriangle, BarChart3, HelpCircle, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { useAppStore } from '../../hooks/useAppStore';
import type { CopilotMessage, CopilotSuggestion } from '../../types/finance.types';

const quickPrompts = [
  { label: 'Explain my cash position', icon: <TrendingUp className="h-3 w-3" /> },
  { label: 'Analyze overdue invoices', icon: <AlertTriangle className="h-3 w-3" /> },
  { label: 'Summarize month-end status', icon: <BarChart3 className="h-3 w-3" /> },
  { label: 'What approvals need attention?', icon: <HelpCircle className="h-3 w-3" /> },
];

function generateMockResponse(query: string, context: any): { content: string; suggestions: CopilotSuggestion[] } {
  const q = query.toLowerCase();

  if (q.includes('cash') || q.includes('balance')) {
    return {
      content: `Your current cash position across all accounts for **${context.entityName}** is **${context.fmt(context.cashBalance)}**.\n\n**Operating Account**: ${context.fmt(245000)} (Chase Bank)\n**Savings Account**: ${context.fmt(150000)} (Chase Bank)\n\nYou have **3 unreconciled** bank transactions totaling ${context.fmt(39300)} in inflows. I'd recommend reconciling these to get an accurate picture.\n\nYour net cash flow this month is trending positively at ${context.fmt(66770)}, driven mainly by strong collections.`,
      suggestions: [
        { id: '1', label: 'Go to Banking', action: '/banking', type: 'navigate' },
        { id: '2', label: 'Show cash flow report', action: 'cash_flow', type: 'action' },
      ],
    };
  }

  if (q.includes('overdue') || q.includes('receivable')) {
    return {
      content: `You have **${context.overdueInvoices} overdue invoice(s)** totaling **${context.fmt(context.overdueAmount)}**.\n\n**INV-002** - GlobalTrade Ltd. - ${context.fmt(49500)} (15 days overdue)\n\nThis customer has a **medium** risk score and their outstanding balance is ${context.fmt(45000)} against a ${context.fmt(100000)} credit limit (45% utilization).\n\n**Recommendation**: Consider sending a payment reminder and reviewing their credit terms. The overdue amount represents **34%** of your total AR.`,
      suggestions: [
        { id: '1', label: 'View overdue invoices', action: '/sales', type: 'navigate' },
        { id: '2', label: 'Aged receivables report', action: 'aged_receivables', type: 'action' },
      ],
    };
  }

  if (q.includes('month-end') || q.includes('close') || q.includes('summarize')) {
    return {
      content: `**March 2026 Close Status:**\n\n**Completed**: 3 of 8 tasks (37.5%)\n- Bank reconciliation (US)\n- Run depreciation (US)\n\n**In Progress**: 2 tasks\n- Post month-end journals (US)\n- Review accruals (US)\n\n**Blocked**: 1 task\n- Consolidation eliminations (waiting for UK journals)\n\n**Not Started**: 2 tasks (UK & EU entities)\n\n**Key Metrics**:\n- Revenue: ${context.fmt(context.totalRevenue)}\n- Expenses: ${context.fmt(context.totalExpenses)}\n- Net Income: ${context.fmt(context.netIncome)}\n\nI'd suggest focusing on the UK entity journals to unblock the consolidation.`,
      suggestions: [
        { id: '1', label: 'Go to Group Close', action: '/group-finance', type: 'navigate' },
        { id: '2', label: 'Generate P&L', action: 'profit_loss', type: 'action' },
      ],
    };
  }

  if (q.includes('approval')) {
    return {
      content: `You have **${context.pendingApprovals} pending approvals** requiring your attention:\n\n1. **BILL-001** - Office Supplies Co. - ${context.fmt(3520)}\n   Office furniture purchase (1 approver needed)\n\n2. **PO-003** - Professional Services Ltd. - ${context.fmt(45000)}\n   Consulting engagement (2 approvers needed, multi-step)\n\n3. **JE-003** - Payroll accrual - ${context.fmt(28000)}\n   Monthly payroll journal entry\n\n**Total value pending**: ${context.fmt(76520)}\n\nThe PO-003 is the highest priority as it's been pending for 3 days and requires CFO sign-off after yours.`,
      suggestions: [
        { id: '1', label: 'Go to Approvals', action: '/approvals', type: 'navigate' },
      ],
    };
  }

  if (q.includes('anomal') || q.includes('unusual') || q.includes('risk')) {
    return {
      content: `**Anomaly Detection Summary:**\n\n**High Priority**:\n- GlobalTrade Ltd. invoice is **15 days overdue** (${context.fmt(49500)}) - unusual for this customer\n- Cloud Hosting bill is overdue and **unmatched** to a PO\n\n**Medium Priority**:\n- MegaCorp Industries has a **high** risk score with ${context.fmt(62800)} outstanding\n- 3 unreconciled bank transactions from 2+ days ago\n\n**Observations**:\n- Operating expenses are tracking 3.2% below last month (positive)\n- Revenue growth is +12.5% month-over-month\n- Inventory item "Steel Sheet" is approaching reorder point (350 vs 100 threshold)`,
      suggestions: [
        { id: '1', label: 'View customer risks', action: '/sales', type: 'navigate' },
        { id: '2', label: 'Check inventory alerts', action: '/inventory', type: 'navigate' },
      ],
    };
  }

  return {
    content: `I can help you with financial analysis and insights for **${context.entityName}**. Here's a quick overview:\n\n- **Revenue**: ${context.fmt(context.totalRevenue)} (+12.5% MoM)\n- **Expenses**: ${context.fmt(context.totalExpenses)} (-3.2% MoM)\n- **Cash Balance**: ${context.fmt(context.cashBalance)}\n- **Pending Approvals**: ${context.pendingApprovals}\n- **Overdue Items**: ${context.overdueInvoices} invoices\n\nTry asking me about specific areas like cash position, overdue invoices, month-end status, or anomaly detection.`,
    suggestions: [
      { id: '1', label: 'Analyze cash position', action: 'cash', type: 'explain' },
      { id: '2', label: 'Check for anomalies', action: 'anomalies', type: 'explain' },
      { id: '3', label: 'Month-end summary', action: 'month-end', type: 'explain' },
    ],
  };
}

interface AICopilotProps {
  open: boolean;
  onClose: () => void;
}

export function AICopilot({ open, onClose }: AICopilotProps) {
  const { selectedEntity, reads, approvals, invoices } = useAppStore('entities', 'invoices', 'bills', 'approvals', 'bankAccounts');
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const metrics = reads.getDashboardMetrics();
  const entityInvoices = invoices.filter(i => i.entityId === selectedEntity?.id);
  const overdueInvoices = entityInvoices.filter(i => i.status === 'overdue');

  const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: selectedEntity?.currency || 'USD', minimumFractionDigits: 0 }).format(n);

  const context = {
    entityName: selectedEntity?.name || 'Unknown',
    cashBalance: metrics.cashBalance,
    totalRevenue: metrics.totalRevenue,
    totalExpenses: metrics.totalExpenses,
    netIncome: metrics.netIncome,
    pendingApprovals: metrics.pendingApprovals,
    overdueInvoices: overdueInvoices.length,
    overdueAmount: overdueInvoices.reduce((s, i) => s + i.total, 0),
    fmt,
  };

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMsg: CopilotMessage = {
      id: Math.random().toString(36).substring(2),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // Simulate AI response delay
    await new Promise(r => setTimeout(r, 800 + Math.random() * 1200));

    const response = generateMockResponse(text, context);

    const assistantMsg: CopilotMessage = {
      id: Math.random().toString(36).substring(2),
      role: 'assistant',
      content: response.content,
      timestamp: new Date().toISOString(),
      suggestions: response.suggestions,
    };

    setMessages(prev => [...prev, assistantMsg]);
    setIsTyping(false);
  };

  const handleSuggestionClick = (suggestion: CopilotSuggestion) => {
    if (suggestion.type === 'navigate') {
      onClose();
      window.history.pushState({}, '', suggestion.action);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } else {
      sendMessage(suggestion.label);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-[420px] bg-white border-l border-border shadow-2xl z-50 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between bg-gradient-to-r from-[#092E50] to-[#456E92]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-white/20 rounded-lg">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-white" style={{ fontWeight: 600 }}>Finance Copilot</h3>
            <p className="text-white/70 text-xs">AI-powered insights for {selectedEntity?.name}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10" onClick={onClose}>
          <X className="h-5 w-5" />
        </Button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="space-y-4">
            <div className="text-center py-6">
              <Sparkles className="h-10 w-10 text-brand-primary mx-auto mb-3 opacity-50" />
              <p className="text-sm text-muted-foreground">Ask me anything about your finances</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground px-1" style={{ fontWeight: 500 }}>Quick Actions</p>
              {quickPrompts.map((prompt, i) => (
                <button
                  key={i}
                  className="w-full text-left p-3 rounded-lg border hover:bg-brand-primary-light hover:border-brand-primary transition-colors text-sm flex items-center gap-2"
                  onClick={() => sendMessage(prompt.label)}
                >
                  <span className="text-brand-primary">{prompt.icon}</span>
                  {prompt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[90%] rounded-lg p-3 ${msg.role === 'user' ? 'bg-brand-primary text-white' : 'bg-muted/50 border'}`}>
              <div className="text-sm whitespace-pre-wrap">
                {msg.content.split(/(\*\*[^*]+\*\*)/).map((part, i) => {
                  if (part.startsWith('**') && part.endsWith('**')) {
                    return <span key={i} style={{ fontWeight: 600 }}>{part.slice(2, -2)}</span>;
                  }
                  return <span key={i}>{part}</span>;
                })}
              </div>
              {msg.suggestions && msg.suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {msg.suggestions.map(s => (
                    <button
                      key={s.id}
                      className="text-xs px-2.5 py-1 rounded-full bg-brand-primary-light text-brand-primary hover:bg-brand-primary hover:text-white transition-colors"
                      style={{ fontWeight: 500 }}
                      onClick={() => handleSuggestionClick(s)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
              <p className={`text-[10px] mt-1.5 ${msg.role === 'user' ? 'text-white/60' : 'text-muted-foreground'}`}>
                {new Date(msg.timestamp).toLocaleTimeString()}
              </p>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-muted/50 border rounded-lg p-3 flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-brand-primary" />
              <span className="text-sm text-muted-foreground">Analyzing...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t bg-white">
        <form
          onSubmit={e => { e.preventDefault(); sendMessage(input); }}
          className="flex items-center gap-2"
        >
          <Input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask about your finances..."
            className="flex-1"
            disabled={isTyping}
          />
          <Button type="submit" size="icon" disabled={!input.trim() || isTyping} className="shrink-0">
            <Send className="h-4 w-4" />
          </Button>
        </form>
        <p className="text-[10px] text-muted-foreground text-center mt-2">
          AI responses are simulated. Connect to a real AI backend for production use.
        </p>
      </div>
    </div>
  );
}