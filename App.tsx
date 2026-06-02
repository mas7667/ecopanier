import React, { useState, useEffect } from 'react';
import { View, StatusBar, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Session } from '@supabase/supabase-js';
import { AppProvider, useAppContext } from './context/AppContext';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import ScanEcran from './pages/ScanEcran';
import Recipes from './pages/Recipes';
import Settings from './pages/Settings';
import Circulaires from './pages/Circulaires';
import AuthScreen from './pages/AuthScreen';
import { appStyles as styles } from './styles/appStyles';
import { ViewState, InventoryItem } from './types';
import { inventoryService } from './services/inventoryService';
import { supabase } from './services/supabaseClient';

const AppContent: React.FC = () => {
  const { isDarkMode } = useAppContext();
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);

  // La session Supabase est restaurée au démarrage, puis maintenue à jour via un listener
  // qui réagit aux connexions et déconnexions pendant toute la durée de vie de l'app.
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // L'inventaire est rechargé depuis Supabase chaque fois que la session change
  // (connexion d'un autre utilisateur, déconnexion, etc.).
  useEffect(() => {
    if (!session) {
      setInventory([]);
      return;
    }
    (async () => {
      setInventoryLoading(true);
      try {
        const items = await inventoryService.loadInventory();
        setInventory(items);
      } catch (err) {
        console.warn('[App] Erreur chargement inventaire:', err);
        setInventory([]);
      } finally {
        setInventoryLoading(false);
      }
    })();
  }, [session]);

  const handleAddItem = async (item: InventoryItem) => {
    try {
      const saved = await inventoryService.addItem(item);
      setInventory(prev => [...prev, saved]);
    } catch (err) {
      console.warn('[App] Erreur ajout item, ajout local uniquement:', err);
      setInventory(prev => [...prev, item]);
    }
  };

  // La suppression et la mise à jour sont appliquées immédiatement en local
  // pour que l'interface réagisse sans délai, puis synchronisées avec Supabase en arrière-plan.
  const handleDeleteItem = async (id: string) => {
    setInventory(prev => prev.filter(i => i.id !== id));
    try { await inventoryService.deleteItem(id); } catch {}
  };

  const handleUpdateItem = async (updatedItem: InventoryItem) => {
    setInventory(prev => prev.map(i => i.id === updatedItem.id ? updatedItem : i));
    try { await inventoryService.updateItem(updatedItem); } catch {}
  };

  if (authLoading) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f9fafb' }} edges={['top', 'bottom', 'left', 'right']}>
        <ActivityIndicator size="large" color="#00C8B4" />
      </SafeAreaView>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  const renderView = () => {
    if (inventoryLoading) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#00C8B4" />
        </View>
      );
    }

    switch (currentView) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentView} inventory={inventory} onAdd={handleAddItem} />;
      case 'inventory':
        return (
          <Inventory
            inventory={inventory}
            onAdd={handleAddItem}
            onDelete={handleDeleteItem}
            onUpdate={handleUpdateItem}
            onNavigate={setCurrentView}
          />
        );
      case 'scan':
        return <ScanEcran onAdd={handleAddItem} onFinish={() => setCurrentView('inventory')} />;
      case 'recipes':
        return <Recipes inventory={inventory} />;
      case 'circulaires':
        return <Circulaires inventory={inventory} onBack={() => setCurrentView('dashboard')} />;
      case 'settings':
        return <Settings onLogout={async () => { await supabase.auth.signOut(); }} />;
      default:
        return <Dashboard onNavigate={setCurrentView} inventory={inventory} onAdd={handleAddItem} />;
    }
  };

  return (
    <>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={isDarkMode ? '#111827' : '#f9fafb'}
        translucent={false}
      />
      <SafeAreaView
        style={[styles.container, isDarkMode && { backgroundColor: '#111827' }]}
        edges={['top', 'bottom', 'left', 'right']}
      >
        <View style={styles.content}>
          {renderView()}
        </View>
        {currentView !== 'circulaires' && (
          <Navbar currentView={currentView} onChangeView={setCurrentView} />
        )}
      </SafeAreaView>
    </>
  );
};

const App: React.FC = () => (
  <AppProvider>
    <AppContent />
  </AppProvider>
);

export default App;
