import { useLocation, useNavigate } from 'react-router-dom';
import { Home, PlusCircle, BarChart3, TrendingUp, PiggyBank, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/dashboard', icon: Home, label: 'Home' },
  { path: '/summary', icon: BarChart3, label: 'Resumo' },
  { path: '/savings', icon: TrendingUp, label: 'Economia' },
  { path: '/caixinha', icon: PiggyBank, label: 'Caixinha' },
  { path: '/settings', icon: Settings, label: 'Config' },
];

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border">
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {navItems.map(item => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                "flex flex-col items-center py-2 px-3 min-w-0 flex-1 transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[10px] mt-0.5 font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
