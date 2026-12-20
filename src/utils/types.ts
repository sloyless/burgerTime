import type { FieldValue } from 'firebase/firestore';

export interface Burger {
  address?: string;
  appearance?: number;
  bun?: number;
  burgerName?: string;
  cheese?: number;
  /** Cheese not on this burger — excluded from score. */
  cheeseNA?: boolean;
  cookType?: string;
  id?: string;
  image?: string;
  /** Smaller WebP for list/card layouts (optional; older reviews use `image` only). */
  imageCard?: string;
  /** Resized copy of a large older `image`, for the review page (optional). */
  imageMedium?: string;
  meat?: number;
  notes?: string;
  price?: number;
  sauce?: number;
  /** Sauces not on this burger — excluded from score. */
  sauceNA?: boolean;
  slug?: string;
  timestamp?: FieldValue;
  total?: number;
  userId?: string;
  veg?: number;
  /** Vegetables not on this burger — excluded from score. */
  vegNA?: boolean;
  venue?: string;
}
