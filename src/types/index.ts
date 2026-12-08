export type Tab = "home" | "favorites" | "history" | "settings";

export interface CAACard {
  id: string;
  emoji: string;
  word: string;
  name?: string;
  image?: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  category: string;
  subcategory?: string;
  categoryId?: string;
  subcategoryId?: string;
  favorite?: boolean;
  order?: number;
  custom?: boolean;
  isCore?: boolean;
}

export interface Subcategory {
  id: string;
  name: string;
  emoji: string;
  items: CAACard[];
}

export interface Category {
  id: string;
  name: string;
  emoji: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  cardCount: number;
  description?: string;
  subcategories?: Subcategory[];
}


