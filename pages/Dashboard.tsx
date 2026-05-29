import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import StatCard from '../components/StatCard';
import ItemCard from '../components/ItemCard';
import TipCard from '../components/TipCard';
import ItemEditModal from '../components/ItemEditModal';
import { dashboardStyles as styles } from '../styles/dashboardStyles';
import { DashboardProps, InventoryItem } from '../types';
import { useAppContext } from '../context/AppContext';
import { translations } from '../i18n/translations';

const Dashboard: React.FC<DashboardProps> = ({ onNavigate, inventory, onAdd }) => {
  const { isDarkMode, language } = useAppContext();
  const t = translations[language];
  const [isModalVisible, setModalVisible] = useState(false);
  
  const urgentItems = inventory.filter(i => i.status === 'urgent').slice(0, 3);
  const urgentCount = inventory.filter(i => i.status === 'urgent').length;
  const soonCount = inventory.filter(i => i.status === 'soon').length;

  return (
    <ScrollView style={[styles.container, isDarkMode && styles.darkContainer]} contentContainerStyle={styles.content}>
      <Header 
        appName="EcoPanier"
        onAddPress={() => setModalVisible(true)}
        onScanPress={() => onNavigate?.('scan')}
      />
      {/* Stats Cards */}
      <View style={styles.statsRow}>
        <StatCard
          icon={<Ionicons name="alert-circle" size={28} color="#dc2626" />}
          value={soonCount}
          label={t.soonToConsume}
          backgroundColor="#fee2e2"
        />

        <StatCard
          icon={<Ionicons name="water" size={28} color="#00C8B4" />}
          value={inventory.length}
          label={t.totalFoods}
          backgroundColor="#ccf0ee"
        />
      </View>

      {/* Urgents Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, isDarkMode && styles.darkSectionTitle]}>{t.urgents} ({urgentCount})</Text>
          <TouchableOpacity onPress={() => onNavigate('inventory')}>
            <Text style={styles.seeAllLink}>{t.seeAll}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalScroll}
        >
          {urgentItems.map((item, index) => (
            <ItemCard key={index} item={item} />
          ))}
          <View style={{ width: 10 }} />
        </ScrollView>
      </View>

      {/* Circulaires Section */}
      <TouchableOpacity
        style={[styles.promoCard, isDarkMode && styles.darkPromoCard]}
        onPress={() => onNavigate('circulaires')}
        activeOpacity={0.8}
      >
        <View style={styles.promoIcon}>
          <Ionicons name="pricetag" size={28} color="#d69e2e" />
        </View>
        <View style={styles.promoText}>
          <Text style={[styles.promoTitle, isDarkMode && styles.darkPromoTitle]}>{t.promotionsTitle}</Text>
          <Text style={[styles.promoSubtitle, isDarkMode && styles.darkPromoSubtitle]}>
            {t.promotionsSubtitle}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={isDarkMode ? '#9ca3af' : '#9ca3af'} />
      </TouchableOpacity>

      {/* Tip Section */}
      <TipCard
        title={t.tipLabel}
        heading={t.tipHeading}
        text={t.tipText}
        onReadMore={() => {}}
      />

      <ItemEditModal
        visible={isModalVisible}
        item={null}
        onClose={() => setModalVisible(false)}
        onSave={(item: InventoryItem) => {
          onAdd?.(item);
          setModalVisible(false);
        }}
      />
    </ScrollView>
  );
};

export default Dashboard;