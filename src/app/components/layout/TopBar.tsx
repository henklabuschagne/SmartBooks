import { useState } from 'react';
import { Bell, Search, HelpCircle, Sparkles } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { useAppStore } from '../../hooks/useAppStore';
import { AICopilot } from '../shared/AICopilot';

export function TopBar() {
  const { notifications, unreadNotificationCount, actions } = useAppStore('notifications');
  const [copilotOpen, setCopilotOpen] = useState(false);

  return (
    <>
      <header className="h-14 border-b border-border bg-white flex items-center justify-between px-6 shrink-0">
        {/* Search */}
        <div className="flex items-center gap-3 flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search transactions, accounts, contacts..."
              className="pl-9 h-9 bg-muted/50 border-0"
            />
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* AI Copilot */}
          <Button
            variant={copilotOpen ? 'default' : 'ghost'}
            size="sm"
            className={`gap-1.5 ${copilotOpen ? '' : 'text-muted-foreground hover:text-brand-primary'}`}
            onClick={() => setCopilotOpen(!copilotOpen)}
          >
            <Sparkles className="h-4 w-4" />
            <span className="text-xs">Copilot</span>
          </Button>

          {/* Help */}
          <Button variant="ghost" size="icon" className="text-muted-foreground">
            <HelpCircle className="h-5 w-5" />
          </Button>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative text-muted-foreground">
                <Bell className="h-5 w-5" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-brand-error text-white text-[10px] rounded-full flex items-center justify-center" style={{ fontWeight: 600 }}>
                    {unreadNotificationCount}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>Notifications</span>
                {unreadNotificationCount > 0 && (
                  <button
                    className="text-xs text-brand-primary hover:underline"
                    onClick={() => actions.markAllNotificationsRead()}
                  >
                    Mark all read
                  </button>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {notifications.slice(0, 5).map(n => (
                <DropdownMenuItem key={n.id} className="flex flex-col items-start gap-1 py-3 cursor-pointer">
                  <div className="flex items-center gap-2 w-full">
                    {!n.isRead && <div className="w-2 h-2 rounded-full bg-brand-primary shrink-0" />}
                    <span className="text-sm truncate" style={{ fontWeight: n.isRead ? 400 : 500 }}>{n.title}</span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 pl-4">{n.message}</p>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* AI Copilot Panel */}
      <AICopilot open={copilotOpen} onClose={() => setCopilotOpen(false)} />
    </>
  );
}
