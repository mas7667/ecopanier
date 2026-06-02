import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, TouchableOpacity, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ItemDetailModal from '../components/ItemDetailModal';
import ItemEditModal from '../components/ItemEditModal';
import Header from '../components/Header';
import { CATEGORIES } from '../constants';
import { InventoryItem, InventoryProps } from '../types';
import { useAppContext } from '../context/AppContext';
import { getCategoryStyle } from '../utils/inventoryDefaultImages';

const ItemImage: React.FC<{ item: InventoryItem }> = ({ item }) => {
  const [imgError, setImgError] = useState(false);
  const catStyle = getCategoryStyle(item.category);
  if (catStyle.defaultImage) {
    return <Image source={catStyle.defaultImage} style={styles.image} resizeMode="cover" />;
  }
  if (item.image && !imgError) {
    return <Image source={{ uri: item.image }} style={styles.image} onError={() => setImgError(true)} />;
  }
  return (
    <View style={[styles.image, styles.imagePlaceholder, { backgroundColor: catStyle.bgColor }]}>
      <Text style={styles.placeholderEmoji}>{catStyle.emoji}</Text>
    </View>
  );
};

const Inventory: React.FC<InventoryProps> = ({ inventory, onAdd, onDelete, onUpdate, onNavigate }) => {
  const { isDarkMode, shoppingList, removeFromShoppingList } = useAppContext();
  const [activeTab, setActiveTab] = useState<'inventory' | 'shopping'>('inventory');
  const [activeCategory, setActiveCategory] = useState('Toutes');
  const [search, setSearch] = useState('');
  const [isModalVisible, setModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  

  const filteredItems = inventory.filter(item => {
    const matchesCategory = activeCategory === 'Toutes' || item.category === activeCategory;
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  }).sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

  const getStatusColor = (status: InventoryItem['status']) => {
    switch (status) {
      case 'urgent': return { color: '#dc2626', bg: '#fee2e2' };
      case 'soon': return { color: '#d97706', bg: '#fef3c7' };
      case 'safe': return { color: '#059669', bg: '#d1fae5' };
      default: return { color: '#9ca3af', bg: '#f3f4f6' };
    }
  };

  const renderItem = ({ item }: { item: InventoryItem }) => {
    const statusStyle = getStatusColor(item.status);
    return (
      <TouchableOpacity
        style={[styles.card, isDarkMode && styles.darkCard]}
        onPress={() => {
          setSelectedItem(item);
          setShowDetailModal(true);
        }}
      >
        <ItemImage item={item} />
        <View style={styles.cardContent}>
          <Text style={[styles.itemName, isDarkMode && styles.darkItemName]} numberOfLines={1}>{item.name}</Text>
          <Text style={[styles.itemCategory, isDarkMode && styles.darkItemCategory]}>{item.category}</Text>
          <Text style={[styles.itemExpiry, isDarkMode && styles.darkItemExpiry]}>Exp: {item.expiryDate}</Text>
        </View>
        <View style={styles.rightContent}>
          <Text style={[styles.quantity, isDarkMode && styles.darkQuantity]}>{item.quantity} {item.unit}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  // Render shopping list item
  const renderShoppingItem = ({ item }: { item: InventoryItem }) => {
    return (
      <View style={[styles.card, isDarkMode && styles.darkCard]}>
        <ItemImage item={item} />
        <View style={styles.cardContent}>
          <Text style={[styles.itemName, isDarkMode && styles.darkItemName]} numberOfLines={1}>{item.name}</Text>
          <Text style={[styles.itemCategory, isDarkMode && styles.darkItemCategory]}>{item.category}</Text>
        </View>
        <View style={styles.rightContent}>
          <Text style={[styles.quantity, isDarkMode && styles.darkQuantity]}>{item.quantity} {item.unit}</Text>
          <TouchableOpacity 
            style={styles.removeBtn}
            onPress={() => removeFromShoppingList(item.id)}
          >
            <Ionicons name="trash-outline" size={18} color="#dc2626" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, isDarkMode && styles.darkContainer]}>
      <Header
        appName="EcoPanier"
        onAddPress={() => setModalVisible(true)}
        onScanPress={() => onNavigate?.('scan')}
      />
      <View style={[styles.headerContent, isDarkMode && styles.darkHeaderContent]}>
        {/* Tabs */}
        <View style={[styles.tabs, isDarkMode && styles.darkTabs]}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'inventory' && styles.tabActive, isDarkMode && styles.darkTab, activeTab === 'inventory' && isDarkMode && styles.darkTabActive]}
            onPress={() => setActiveTab('inventory')}
          >
            <Text style={[styles.tabText, activeTab === 'inventory' && styles.tabTextActive, isDarkMode && styles.darkTabText, activeTab === 'inventory' && isDarkMode && styles.darkTabTextActive]}>Inventaire</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'shopping' && styles.tabActive, isDarkMode && styles.darkTab, activeTab === 'shopping' && isDarkMode && styles.darkTabActive]}
            onPress={() => setActiveTab('shopping')}
          >
            <Text style={[styles.tabText, activeTab === 'shopping' && styles.tabTextActive, isDarkMode && styles.darkTabText, activeTab === 'shopping' && isDarkMode && styles.darkTabTextActive]}>Épicerie</Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'inventory' && (
          <>
            <View style={[styles.searchContainer, isDarkMode && styles.darkSearchContainer]}>
              <Ionicons name="search" size={20} color={isDarkMode ? '#6b7280' : '#9ca3af'} style={styles.searchIcon} />
              <TextInput
                style={[styles.searchInput, isDarkMode && styles.darkSearchInput]}
                placeholder="Rechercher..."
                placeholderTextColor={isDarkMode ? '#6b7280' : '#9ca3af'}
                value={search}
                onChangeText={setSearch}
              />
              <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
                <Ionicons name="add" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <View style={styles.categories}>
          <FlatList
            horizontal
            data={CATEGORIES}
            showsHorizontalScrollIndicator={false}
            keyExtractor={item => item}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => setActiveCategory(item)}
                style={[
                  styles.categoryPill,
                  activeCategory === item && styles.categoryPillActive,
                  isDarkMode && styles.darkCategoryPill,
                  activeCategory === item && isDarkMode && styles.darkCategoryPillActive
                ]}
              >
                <Text style={[
                  styles.categoryText,
                  activeCategory === item && styles.categoryTextActive,
                  isDarkMode && styles.darkCategoryText,
                  activeCategory === item && isDarkMode && styles.darkCategoryTextActive
                ]}>{item}</Text>
              </TouchableOpacity>
            )}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 4 }}
          />
        </View>
          </>
        )}
      </View>

      {activeTab === 'inventory' ? (
        <FlatList
          data={filteredItems}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={[styles.listContent, isDarkMode && styles.darkListContent]}
          ListEmptyComponent={
            <Text style={[styles.emptyText, isDarkMode && styles.darkEmptyText]}>Aucun aliment trouvé</Text>
          }
        />
      ) : (
        <FlatList
          data={shoppingList}
          renderItem={renderShoppingItem}
          keyExtractor={item => item.id}
          contentContainerStyle={[styles.listContent, isDarkMode && styles.darkListContent]}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="cart-outline" size={64} color={isDarkMode ? '#6b7280' : '#d1d5db'} />
              <Text style={[styles.emptyText, isDarkMode && styles.darkEmptyText]}>Votre liste d'épicerie est vide</Text>
              <Text style={[styles.emptySubtext, isDarkMode && styles.darkEmptySubtext]}>Ajoutez des articles depuis votre inventaire</Text>
            </View>
          }
        />
      )}

      {/* Add Item Modal */}
      <ItemEditModal
        visible={isModalVisible}
        item={null}
        onClose={() => setModalVisible(false)}
        onSave={(item) => {
          onAdd(item);
          setModalVisible(false);
        }}
      />

      {/* Item Detail Modal */}
      <ItemDetailModal
        visible={showDetailModal}
        item={selectedItem}
        onClose={() => setShowDetailModal(false)}
        onAddToShoppingList={(item) => {
          Alert.alert('Succès', `${item.name} ajouté à la liste d'épicerie`);
        }}
        onEdit={(item) => {
          setEditingItem(item);
          setEditModalVisible(true);
        }}
        onDelete={(id) => {
          onDelete(id);
          Alert.alert('Succès', 'Article supprimé');
        }}
      />

      {/* Item Edit Modal */}
      <ItemEditModal
        visible={isEditModalVisible}
        item={editingItem}
        onClose={() => {
          setEditModalVisible(false);
          setEditingItem(null);
        }}
        onSave={(updatedItem) => {
          onUpdate(updatedItem);
          setSelectedItem(updatedItem);
          setEditModalVisible(false);
          setEditingItem(null);
          Alert.alert('Succès', 'Article mis à jour');
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  darkContainer: {
    backgroundColor: '#111827',
  },
  headerContent: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  darkHeaderContent: {
    backgroundColor: '#1f2937',
    borderBottomColor: '#374151',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 16,
    gap: 8,
  },
  darkSearchContainer: {
    backgroundColor: '#374151',
  },
  searchIcon: {
    marginRight: 0,
  },
  searchInput: {
    flex: 1,
    height: 44,
    color: '#1f2937',
    fontSize: 14,
  },
  darkSearchInput: {
    color: '#fff',
  },
  addBtn: {
    backgroundColor: '#111827',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categories: {
    flexDirection: 'row',
  },
  categoryPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    marginRight: 8,
  },
  darkCategoryPill: {
    backgroundColor: '#374151',
  },
  categoryPillActive: {
    backgroundColor: '#111827',
  },
  darkCategoryPillActive: {
    backgroundColor: '#00C8B4',
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  darkCategoryText: {
    color: '#d1d5db',
  },
  categoryTextActive: {
    color: '#fff',
  },
  darkCategoryTextActive: {
    color: '#111827',
  },
  listContent: {
    padding: 16,
  },
  darkListContent: {
    backgroundColor: '#111827',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  darkCard: {
    backgroundColor: '#1f2937',
    shadowOpacity: 0.3,
  },
  image: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderEmoji: {
    fontSize: 28,
  },
  cardContent: {
    flex: 1,
    marginLeft: 12,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  darkItemName: {
    color: '#fff',
  },
  itemCategory: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  darkItemCategory: {
    color: '#d1d5db',
  },
  itemExpiry: {
    fontSize: 10,
    color: '#9ca3af',
    marginTop: 2,
  },
  darkItemExpiry: {
    color: '#9ca3af',
  },
  rightContent: {
    alignItems: 'flex-end',
  },
  quantity: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  darkQuantity: {
    color: '#fff',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 80,
    paddingHorizontal: 32,
  },
  emptyText: {
    textAlign: 'center',
    color: '#9ca3af',
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
  },
  darkEmptyText: {
    color: '#6b7280',
  },
  emptySubtext: {
    textAlign: 'center',
    color: '#d1d5db',
    marginTop: 8,
    fontSize: 14,
  },
  darkEmptySubtext: {
    color: '#6b7280',
  },
  removeBtn: {
    marginTop: 8,
    padding: 4,
  },
  // Tabs styles
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  darkTabs: {
    // No specific dark styles needed
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
    flexDirection: 'row',
    gap: 6,
  },
  darkTab: {
    backgroundColor: '#374151',
  },
  tabActive: {
    backgroundColor: '#111827',
  },
  darkTabActive: {
    backgroundColor: '#00C8B4',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
  },
  darkTabText: {
    color: '#d1d5db',
  },
  tabTextActive: {
    color: '#fff',
  },
  darkTabTextActive: {
    color: '#111827',
  },
});

export default Inventory;