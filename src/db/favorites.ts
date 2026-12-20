import { asc, eq } from 'drizzle-orm';
import { create } from 'zustand';

import { normalizeTag } from '@/lib/text';

import { db } from './client';
import { favorites } from './schema';

export async function getFavorites() {
  return db.query.favorites.findMany({ with: { category: true }, orderBy: [asc(favorites.id)] });
}

export type Favorite = Awaited<ReturnType<typeof getFavorites>>[number];

export type FavoriteInput = {
  place: string | null;
  note: string | null;
  amountCents: number | null;
  categoryId: number;
  tags: string[];
};

export function addFavorite(input: FavoriteInput) {
  const tags = [...new Set(input.tags.map(normalizeTag).filter(Boolean))];
  db.insert(favorites)
    .values({ ...input, tags })
    .run();
}

export const deleteFavorite = (id: number) => void db.delete(favorites).where(eq(favorites.id, id)).run();

/** What a favourite is called in lists: its place, or else its category. */
export const favoriteName = (favorite: Favorite) => favorite.place ?? favorite.category.name;

/** Hands the favourite picked on the favourites screen back to the open transaction form. */
export const usePickedFavorite = create<{
  picked: Favorite | null;
  pick: (favorite: Favorite | null) => void;
}>((set) => ({ picked: null, pick: (picked) => set({ picked }) }));
