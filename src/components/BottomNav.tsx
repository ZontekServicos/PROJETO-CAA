import type { Tab } from '../types';
import { Icon } from '../ui/icons';

interface BottomNavProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const tabs: { id: Tab; label: string; icon: typeof Icon.communication }[] = [
  { id: 'communication', label: 'Comunicar', icon: Icon.communication },
  { id: 'categories', label: 'Categorias', icon: Icon.categories },
  { id: 'favorites', label: 'Favoritos', icon: Icon.favorites },
  { id: 'history', label: 'Histórico', icon: Icon.history },
  { id: 'profile', label: 'Perfil', icon: Icon.profile },
];

export default function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  return (
    <nav
      className="flex items-stretch bg-white"
      style={{
        borderTop: '1px solid var(--hairline)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const TabIcon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className="press relative flex flex-col items-center justify-center flex-1 gap-1 pt-2 pb-1.5"
            style={{ minHeight: 58, color: isActive ? 'var(--color-primary)' : 'var(--ink-faint)' }}
            aria-label={tab.label}
            aria-current={isActive ? 'page' : undefined}
          >
            {isActive && (
              <span
                className="absolute top-0 rounded-full"
                style={{ width: 26, height: 3, background: 'var(--color-primary)' }}
              />
            )}
            <TabIcon size={23} strokeWidth={isActive ? 2.4 : 2} aria-hidden="true" />
            <span
              className="leading-none"
              style={{ fontSize: 11, fontWeight: isActive ? 800 : 600 }}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
