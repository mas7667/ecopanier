import { StyleSheet } from 'react-native';

export const dashboardStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  darkContainer: {
    backgroundColor: '#111827',
  },
  content: {
    paddingBottom: 80,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  darkSectionTitle: {
    color: '#fff',
  },
  seeAllLink: {
    fontSize: 14,
    color: '#00C8B4',
    fontWeight: '600',
  },
  horizontalScroll: {
    flexDirection: 'row',
    paddingLeft: 16,
  },
  promoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#fef9c3',
    gap: 12,
  },
  darkPromoCard: {
    backgroundColor: '#1f2937',
    borderColor: '#374151',
  },
  promoIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#fef9c3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoText: {
    flex: 1,
  },
  promoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  darkPromoTitle: {
    color: '#fff',
  },
  promoSubtitle: {
    fontSize: 12,
    color: '#6b7280',
    lineHeight: 16,
  },
  darkPromoSubtitle: {
    color: '#9ca3af',
  },
});
