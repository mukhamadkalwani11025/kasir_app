import "server-only";
import { db } from "@/src/prisma/db";
import { STORE } from "./config";

export type StoreInfo = { name: string; address: string };

// Membaca nama dan alamat toko. Jika belum diatur, memakai nilai bawaan di lib/config.ts.
export async function getStoreInfo(): Promise<StoreInfo> {
  try {
    const rows = await db.orm.public.Setting.all();
    const map = new Map(rows.map((r) => [r.key, r.value]));
    return {
      name: map.has("store.name") ? map.get("store.name")! : STORE.name,
      address: map.has("store.address") ? map.get("store.address")! : STORE.address,
    };
  } catch (e) {
    // Struk tetap bisa dicetak walaupun pengaturan gagal dibaca
    console.error("Gagal membaca pengaturan toko:", e);
    return { name: STORE.name, address: STORE.address };
  }
}

export async function setSetting(key: string, value: string) {
  const existing = await db.orm.public.Setting.where({ key }).first();
  if (existing) {
    await db.orm.public.Setting.where({ id: existing.id }).update({ value });
  } else {
    await db.orm.public.Setting.create({ key, value });
  }
}