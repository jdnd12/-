import type { Timestamp } from 'firebase/firestore';

export type LostItemStatus = '보관중' | '반환 완료';

export interface LostItem {
  id: string;
  itemName: string;
  category: string;
  foundLocation: string;
  status: LostItemStatus;
  ownerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  returnedAt?: Timestamp | null;
}

export const LOST_ITEM_CONSTRAINTS = {
  MAX_ITEM_NAME_LENGTH: 100,
  MAX_CATEGORY_LENGTH: 50,
  MAX_FOUND_LOCATION_LENGTH: 120,
} as const;
