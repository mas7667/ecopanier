import { supabase } from './supabaseClient';
import { InventoryItem } from '../types';
import { computeExpiryStatus } from '../utils/expiry';

const TABLE = 'inventory_items';

// Convertit une ligne brute de Supabase en objet InventoryItem typé,
// en calculant le statut d'expiration à la volée plutôt que de le stocker en base.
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
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data ?? []).map(rowToItem);
  },

  async addItem(item: InventoryItem): Promise<InventoryItem> {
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

    if (error) throw error;
    return rowToItem(data);
  },

  async updateItem(item: InventoryItem): Promise<void> {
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

    if (error) throw error;
  },

  async deleteItem(id: string): Promise<void> {
    const { error } = await supabase
      .from(TABLE)
      .delete()
      .eq('id', Number(id));

    if (error) throw error;
  },
};
