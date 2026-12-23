import { useCallback, useState } from "react";
import type { Wish } from "../types/christmas";

const KEY = "christmas-galaxy:voeux";
export const WISH_LIMITS = { name: 40, message: 240, minMessage: 3, stored: 40 } as const;

function isWish(w: unknown): w is Wish {
  const x = w as Wish;
  return !!x && typeof x.id === "string" && typeof x.name === "string" && typeof x.message === "string";
}

function read(): Wish[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter(isWish).slice(0, WISH_LIMITS.stored) : [];
  } catch {
    return [];
  }
}

export interface WishErrors {
  name?: string;
  message?: string;
}

export function validateWish(name: string, message: string): WishErrors {
  const errors: WishErrors = {};
  if (!name.trim()) errors.name = "Indiquez un nom ou un pseudonyme.";
  else if (name.trim().length > WISH_LIMITS.name) errors.name = `${WISH_LIMITS.name} caractères maximum.`;
  if (message.trim().length < WISH_LIMITS.minMessage) errors.message = "Écrivez quelques mots avant d'envoyer.";
  else if (message.trim().length > WISH_LIMITS.message) errors.message = `${WISH_LIMITS.message} caractères maximum.`;
  return errors;
}

/** Voeux conservés uniquement dans ce navigateur. */
export function useChristmasWishes() {
  const [wishes, setWishes] = useState<Wish[]>(read);
  const [persisted, setPersisted] = useState(true);

  const save = useCallback((list: Wish[]) => {
    setWishes(list);
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
      setPersisted(true);
    } catch {
      setPersisted(false);
    }
  }, []);

  const add = useCallback(
    (name: string, message: string) => {
      const createdAt = Date.now();
      const wish: Wish = {
        id: `${createdAt.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        name: name.trim(),
        message: message.trim(),
        createdAt,
      };
      save([wish, ...wishes].slice(0, WISH_LIMITS.stored));
      return wish;
    },
    [save, wishes],
  );
  const remove = useCallback((id: string) => save(wishes.filter((w) => w.id !== id)), [save, wishes]);

  return { wishes, add, remove, persisted };
}
