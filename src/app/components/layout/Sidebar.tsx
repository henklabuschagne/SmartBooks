import { NavLink, useLocation } from 'react-router';
import {
  LayoutDashboard, Receipt, ShoppingCart, Landmark, BookOpen, Package,
  HardDrive, FolderKanban, Building2, BarChart3, CheckSquare, FileText,
  Plug, Settings, LogOut, Bell, ChevronDown, Users, Briefcase,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { useAppStore } from '../../hooks/useAppStore';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

interface NavItemConfig {
  label: string;
  path: string;
  icon: React.ReactNode;
  badge?: number;
}

interface NavSection {
  label?: string;
  items: NavItemConfig[];
}

export function Sidebar() {
  const { currentUser, entities, selectedEntityId, selectedEntity, unreadNotificationCount, actions } = useAppStore('auth', 'entities', 'notifications', 'approvals');
  const location = useLocation();

  const pendingApprovals = useAppStore('approvals').approvals.filter(a => a.status === 'pending' && a.entityId === selectedEntityId).length;

  const sections: NavSection[] = [
    {
      items: [
        { label: 'Dashboard', path: '/', icon: <LayoutDashboard className="w-5 h-5" /> },
      ],
    },
    {
      label: 'Operations',
      items: [
        { label: 'Sales', path: '/sales', icon: <Receipt className="w-5 h-5" /> },
        { label: 'Purchases', path: '/purchases', icon: <ShoppingCart className="w-5 h-5" /> },
        { label: 'Banking', path: '/banking', icon: <Landmark className="w-5 h-5" /> },
        { label: 'General Ledger', path: '/general-ledger', icon: <BookOpen className="w-5 h-5" /> },
      ],
    },
    {
      label: 'Assets & Inventory',
      items: [
        { label: 'Inventory', path: '/inventory', icon: <Package className="w-5 h-5" /> },
        { label: 'Fixed Assets', path: '/fixed-assets', icon: <HardDrive className="w-5 h-5" /> },
        { label: 'Projects', path: '/projects', icon: <FolderKanban className="w-5 h-5" /> },
      ],
    },
    {
      label: 'Group Finance',
      items: [
        { label: 'Clients', path: '/clients', icon: <Briefcase className="w-5 h-5" /> },
        { label: 'Consolidation', path: '/group-finance', icon: <Building2 className="w-5 h-5" /> },
        { label: 'Reports', path: '/reports', icon: <BarChart3 className="w-5 h-5" /> },
      ],
    },
    {
      label: 'Controls',
      items: [
        { label: 'Approvals', path: '/approvals', icon: <CheckSquare className="w-5 h-5" />, badge: pendingApprovals },
        { label: 'Documents', path: '/documents', icon: <FileText className="w-5 h-5" /> },
        { label: 'Client Portal', path: '/collaboration', icon: <Users className="w-5 h-5" /> },
      ],
    },
    {
      label: 'System',
      items: [
        { label: 'Integrations', path: '/integrations', icon: <Plug className="w-5 h-5" /> },
        { label: 'Settings', path: '/settings', icon: <Settings className="w-5 h-5" /> },
      ],
    },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="w-64 h-screen flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border shrink-0">
      {/* Brand Header */}
      <div className="p-6 border-b border-sidebar-border">
        <h1 className="text-xl text-brand-main mb-1" style={{ fontWeight: 600 }}>SmartBooks</h1>
        <p className="text-sm text-brand-primary">Finance</p>
        {currentUser && (
          <div className="mt-3 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-brand-primary flex items-center justify-center text-xs text-white" style={{ fontWeight: 600 }}>
              {currentUser.displayName.split(' ').map(n => n[0]).join('')}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-brand-main truncate">{currentUser.displayName}</p>
              <p className="text-xs text-muted-foreground truncate">{currentUser.roles[0]}</p>
            </div>
          </div>
        )}
      </div>

      {/* Client Selector */}
      <div className="px-4 py-3 border-b border-sidebar-border">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5" style={{ fontWeight: 500 }}>Active Client</p>
        <Select value={selectedEntityId} onValueChange={(val) => actions.setSelectedEntity(val)}>
          <SelectTrigger className="w-full bg-sidebar-accent border-sidebar-border text-sidebar-foreground h-9 text-sm">
            <SelectValue placeholder="Select client" />
          </SelectTrigger>
          <SelectContent>
            {entities.map(entity => (
              <SelectItem key={entity.id} value={entity.id}>
                {entity.name} ({entity.currency})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {sections.map((section, sIdx) => (
          <div key={sIdx}>
            {section.label && (
              <>
                {sIdx > 0 && <div className="my-4 border-t border-sidebar-border" />}
                <p className="text-xs text-muted-foreground px-4 py-2 uppercase tracking-wider" style={{ fontWeight: 500 }}>
                  {section.label}
                </p>
              </>
            )}
            {section.items.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive(item.path)
                    ? 'bg-brand-primary text-white'
                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                }`}
                style={isActive(item.path) ? { fontWeight: 500 } : {}}
              >
                <span className={isActive(item.path) ? 'text-white' : 'text-muted-foreground'}>
                  {item.icon}
                </span>
                <span className="flex-1">{item.label}</span>
                {item.badge && item.badge > 0 && (
                  <Badge variant="destructive" className="text-xs px-1.5 py-0 min-w-[20px] h-5 flex items-center justify-center">
                    {item.badge}
                  </Badge>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border">
        <button className="flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors">
          <LogOut className="w-5 h-5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}