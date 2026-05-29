import { supabase } from './supabaseClient';
import { InventoryItem } from '../types';
import { computeExpiryStatus } from '../utils/expiry';

const TABLE = 'inventory_items';

function rowToItem(row: any): InventoryItem {
  const expiryDate = row.expiry_date ?? '';
  const { daysUntilExpiry, status } = computeExpiryStatus(expiryDate);
  return {
    id: String(row.id),
    name: row.name,
    category: row.category ?? 'Autres',
    quantity: Number(row.quantity) ?? 1,
    unit: row.unit ?? 'unité',
    expiryDate,
    daysUntilExpiry,
    status,
    image: row.image_url ?? 'https://picsum.photos/200',
    barcode: row.barcode ?? undefined,
  };
}

async function getUserId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Non authentifié');
  return user.id;
}

export const inventoryService = {
  async loadInventory(): Promise<InventoryItem[]> {
    console.log('[inventoryService] Chargement inventaire...');
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('[inventoryService] Erreur load:', error.message);
      throw error;
    }
    const items = (data ?? []).map(rowToItem);
    console.log('[inventoryService] Chargé:', items.length, 'items');
    return items;
  },

  async addItem(item: InventoryItem): Promise<InventoryItem> {
    console.log('[inventoryService] Ajout:', item.name, '| cat:', item.category, '| image:', item.image?.slice(0, 60));
    const user_id = await getUserId();
    const { data, error } = await supabase
      .from(TABLE)
      .insert({
        user_id,
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        unit: item.unit,
        expiry_date: item.expiryDate || null,
        image_url: item.image,
        barcode: item.barcode ?? null,
      })
      .select()
      .single();

    if (error) {
      console.error('[inventoryService] Erreur add:', error.message);
      throw error;
    }
    const saved = rowToItem(data);
    console.log('[inventoryService] Item sauvé avec id:', saved.id);
    return saved;
  },

  async updateItem(item: InventoryItem): Promise<void> {
    console.log('[inventoryService] Mise à jour id:', item.id, '|', item.name);
    const { error } = await supabase
      .from(TABLE)
      .update({
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        unit: item.unit,
        expiry_date: item.expiryDate || null,
        image_url: item.image,
        barcode: item.barcode ?? null,
      })
      .eq('id', Number(item.id));

    if (error) {
      console.error('[inventoryService] Erreur update:', error.message);
      throw error;
    }
    console.log('[inventoryService] Mis à jour:', item.id);
  },

  async deleteItem(id: string): Promise<void> {
    console.log('[inventoryService] Suppression id:', id);
    const { error } = await supabase
      .from(TABLE)
      .delete()
      .eq('id', Number(id));

    if (error) {
      console.error('[inventoryService] Erreur delete:', error.message);
      throw error;
    }
    console.log('[inventoryService] Supprimé:', id);
  },
};
