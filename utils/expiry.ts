import { InventoryItem } from '../types';

export function computeExpiryStatus(expiryDate: string): {
  daysUntilExpiry: number;
  status: InventoryItem['status'];
} {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
  const daysUntilExpiry = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  let status: InventoryItem['status'];
  if (daysUntilExpiry <= 3) status = 'urgent';
  else if (daysUntilExpiry <= 7) status = 'soon';
  else status = 'safe';

  return { daysUntilExpiry, status };
}
