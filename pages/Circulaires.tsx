import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { InventoryItem } from '../types';
import { circulairesService, CirculaireResult } from '../services/CirculairesService';
import { useAppContext } from '../context/AppContext';

interface CirculairesProps {
  inventory: InventoryItem[];
  onBack: () => void;
}

const BANNER_COLORS: Record<string, string> = {
  IGA: '#e53e3e',
  Metro: '#276749',
  Maxi: '#d69e2e',
  Provigo: '#3182ce',
  'No Frills': '#f6ad55',
};

function bannerColor(banner: string): string {
  for (const key of Object.keys(BANNER_COLORS)) {
    if (banner.toLowerCase().includes(key.toLowerCase())) return BANNER_COLORS[key];
  }
  return '#6b7280';
}

const Circulaires: React.FC<CirculairesProps> = ({ inventory, onBack }) => {
  const { isDarkMode } = useAppContext();
  const [activeTab, setActiveTab] = useState<'inventory' | 'deals'>('inventory');
  const [postalCode, setPostalCode] = useState('G0R3A0');
  const [editingPostal, setEditingPostal] = useState(false);
  const [postalInput, setPostalInput] = useState('G0R3A0');
  const [loading, setLoading] = useState(false);
  const [pricesMap, setPricesMap] = useState<Map<string, CirculaireResult[]>>(new Map());

  const load = async (postal: string) => {
    setLoading(true);
    try {
      const map = await circulairesService.matchInventory(inventory, postal);
      setPricesMap(map);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(postalCode);
  }, []);

  const handlePostalConfirm = () => {
    const cleaned = postalInput.replace(/\s/g, '').toUpperCase();
    setPostalCode(cleaned);
    setEditingPostal(false);
    load(cleaned);
  };

  const deals = circulairesService.getDealsFromResults(pricesMap);

  const bg = isDarkMode ? '#111827' : '#f9fafb';
  const cardBg = isDarkMode ? '#1f2937' : '#fff';
  const textColor = isDarkMode ? '#fff' : '#111827';
  const subColor = isDarkMode ? '#9ca3af' : '#6b7280';
  const borderColor = isDarkMode ? '#374151' : '#f3f4f6';

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: borderColor }]}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>Circulaires</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Code postal */}
      <View style={[styles.postalRow, { backgroundColor: cardBg, borderBottomColor: borderColor }]}>
        <Ionicons name="location-outline" size={16} color="#00C8B4" />
        {editingPostal ? (
          <>
            <TextInput
              style={[styles.postalInput, { color: textColor, borderColor: '#00C8B4' }]}
              value={postalInput}
              onChangeText={setPostalInput}
              autoCapitalize="characters"
              maxLength={7}
              autoFocus
            />
            <TouchableOpacity onPress={handlePostalConfirm}>
              <Ionicons name="checkmark-circle" size={22} color="#00C8B4" />
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={[styles.postalText, { color: subColor }]}>
              Code postal : <Text style={{ color: textColor, fontWeight: '700' }}>{postalCode}</Text>
            </Text>
            <TouchableOpacity onPress={() => { setPostalInput(postalCode); setEditingPostal(true); }}>
              <Ionicons name="pencil-outline" size={16} color={subColor} />
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Tabs */}
      <View style={[styles.tabs, { backgroundColor: cardBg, borderColor: borderColor }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'inventory' && styles.tabActive]}
          onPress={() => setActiveTab('inventory')}
        >
          <Ionicons name="basket-outline" size={14} color={activeTab === 'inventory' ? '#fff' : subColor} />
          <Text style={[styles.tabText, { color: activeTab === 'inventory' ? '#fff' : subColor }]}>
            Mon inventaire
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'deals' && styles.tabActive]}
          onPress={() => setActiveTab('deals')}
        >
          <Ionicons name="pricetag-outline" size={14} color={activeTab === 'deals' ? '#fff' : subColor} />
          <Text style={[styles.tabText, { color: activeTab === 'deals' ? '#fff' : subColor }]}>
            Promotions {deals.length > 0 && `(${deals.length})`}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#00C8B4" />
          <Text style={[styles.loadingText, { color: subColor }]}>Recherche des prix…</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {activeTab === 'inventory' ? (
            inventory.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="basket-outline" size={60} color={isDarkMode ? '#374151' : '#e5e7eb'} />
                <Text style={[styles.emptyText, { color: subColor }]}>Votre inventaire est vide</Text>
              </View>
            ) : (
              inventory.map(item => {
                const prices = pricesMap.get(item.id) ?? [];
                if (prices.length === 0) return null;
                const cheapest = [...prices].sort((a, b) => a.currentPrice - b.currentPrice)[0];
                return (
                  <View key={item.id} style={[styles.itemCard, { backgroundColor: cardBg, borderColor }]}>
                    <Text style={[styles.itemName, { color: textColor }]}>{item.name}</Text>
                    <View style={styles.priceList}>
                      {prices.map((p, i) => (
                        <View key={i} style={[
                          styles.priceRow,
                          p === cheapest && styles.cheapestRow,
                        ]}>
                          <View style={[styles.bannerBadge, { backgroundColor: bannerColor(p.banner) }]}>
                            <Text style={styles.bannerText}>{p.banner.split(' ')[0]}</Text>
                          </View>
                          <Text style={[styles.productNameSmall, { color: subColor }]} numberOfLines={1}>
                            {p.productName}
                          </Text>
                          <View style={styles.priceCol}>
                            {p.onSale && p.originalPrice && (
                              <Text style={styles.originalPrice}>${p.originalPrice.toFixed(2)}</Text>
                            )}
                            <Text style={[styles.price, p === cheapest && styles.cheapestPrice]}>
                              ${p.currentPrice.toFixed(2)}
                            </Text>
                          </View>
                          {p === cheapest && (
                            <Ionicons name="checkmark-circle" size={16} color="#00C8B4" />
                          )}
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })
            )
          ) : (
            deals.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="pricetag-outline" size={60} color={isDarkMode ? '#374151' : '#e5e7eb'} />
                <Text style={[styles.emptyText, { color: subColor }]}>Aucune promotion trouvée</Text>
              </View>
            ) : (
              deals.map((deal, i) => {
                const saving = deal.originalPrice ? deal.originalPrice - deal.currentPrice : 0;
                return (
                  <View key={i} style={[styles.dealCard, { backgroundColor: cardBg, borderColor }]}>
                    <View style={styles.dealHeader}>
                      <View style={[styles.bannerBadge, { backgroundColor: bannerColor(deal.banner) }]}>
                        <Text style={styles.bannerText}>{deal.banner.split(' ')[0]}</Text>
                      </View>
                      {saving > 0 && (
                        <View style={styles.savingBadge}>
                          <Text style={styles.savingText}>-${saving.toFixed(2)}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.dealName, { color: textColor }]}>{deal.productName}</Text>
                    <View style={styles.dealPriceRow}>
                      {deal.originalPrice && (
                        <Text style={styles.originalPrice}>${deal.originalPrice.toFixed(2)}</Text>
                      )}
                      <Text style={styles.cheapestPrice}>${deal.currentPrice.toFixed(2)}</Text>
                      <Text style={[styles.dealUnit, { color: subColor }]}>{deal.unit}</Text>
                    </View>
                    {deal.validTo && (
                      <Text style={[styles.validTo, { color: subColor }]}>
                        Valide jusqu'au {new Date(deal.validTo).toLocaleDateString('fr-CA')}
                      </Text>
                    )}
                  </View>
                );
              })
            )
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  postalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  postalText: { flex: 1, fontSize: 13 },
  postalInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    borderBottomWidth: 1,
    paddingVertical: 2,
  },
  tabs: {
    flexDirection: 'row',
    margin: 16,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  tabActive: { backgroundColor: '#111827' },
  tabText: { fontSize: 12, fontWeight: '600' },
  loadingContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12,
  },
  loadingText: { fontSize: 14 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  empty: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 60, gap: 12,
  },
  emptyText: { fontSize: 14, textAlign: 'center' },
  itemCard: {
    borderRadius: 16, padding: 16, marginBottom: 12,
    borderWidth: 1,
  },
  itemName: { fontSize: 16, fontWeight: '700', marginBottom: 10 },
  priceList: { gap: 8 },
  priceRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 6, paddingHorizontal: 8, borderRadius: 8,
  },
  cheapestRow: { backgroundColor: '#f0fdf4' },
  bannerBadge: {
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 6, minWidth: 44, alignItems: 'center',
  },
  bannerText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  productNameSmall: { flex: 1, fontSize: 12 },
  priceCol: { alignItems: 'flex-end' },
  originalPrice: {
    fontSize: 11, color: '#9ca3af',
    textDecorationLine: 'line-through',
  },
  price: { fontSize: 14, fontWeight: '700', color: '#374151' },
  cheapestPrice: { fontSize: 15, fontWeight: '800', color: '#00C8B4' },
  dealCard: {
    borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1,
  },
  dealHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  savingBadge: {
    backgroundColor: '#dc2626', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 6,
  },
  savingText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  dealName: { fontSize: 15, fontWeight: '700', marginBottom: 6 },
  dealPriceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  dealUnit: { fontSize: 12 },
  validTo: { fontSize: 11, marginTop: 6 },
});

export default Circulaires;
