import { useState } from 'react';
import type { Tab } from './types';
import HomeScreen from './screens/HomeScreen';
import FavoritesScreen from './screens/FavoritesScreen';
import HistoryScreen from './screens/HistoryScreen';
import SettingsScreen from './screens/SettingsScreen';
import BottomNav from './components/BottomNav';
import StorageWarning, { StorageAlertDialog } from './components/StorageWarning';

/**
 * Opens straight on the communication home: no splash, onboarding, login or
 * account. Everything is saved on this device only.
 *
 * The home stays mounted while another tab is open, so the phrase being built
 * (the child's voice) is never lost by switching tabs.
 */
export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('home');

  return (
    <div className="flex items-start justify-center min-h-screen" style={{ background: '#1E1E2E' }}>
      <div
        className="relative flex flex-col w-full overflow-hidden"
        style={{
          maxWidth: 430,
          minHeight: '100svh',
          height: '100svh',
          background: 'var(--surface-sunken)',
          boxShadow: '0 0 60px rgba(0,0,0,0.5)',
        }}
      >
        <StorageWarning compact />
        <main className="flex-1 min-h-0 overflow-hidden">
          <div className="h-full" style={{ display: activeTab === 'home' ? 'block' : 'none' }}>
            <HomeScreen />
          </div>
          {activeTab === 'favorites' && <FavoritesScreen />}
          {activeTab === 'history' && <HistoryScreen />}
          {activeTab === 'settings' && <SettingsScreen />}
        </main>
        <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
        <StorageAlertDialog />
      </div>
    </div>
  );
}
