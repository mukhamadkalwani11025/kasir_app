import "server-only";
import { db } from "@/src/prisma/db";
import {
  addDays,
  daysBetween,
  endOfDay,
  startOfDay,
  todayJakarta,
  validDate,
} from "./dates";

export const METHOD_LABEL: Record<string, string> = {
  cash: "Tunai",
  qris: "QRIS",
  transfer: "Transfer",
};

// Default: tanggal 1 bulan ini sampai hari ini (WIB), maksimal 366 hari
export function normalizeRange(fromParam?: string | null, toParam?: string | null) {
  const today = todayJakarta();
  let from = validDate(fromParam, `${today.slice(0, 8)}01`);
  let to = validDate(toParam, today);
  if (from > to) [from, to] = [to, from];
  if (daysBetween(from, to) > 366) from = addDays(to, -366);
  return { from, to };
}

export async function getSalesInRange(from: string, to: string) {
  const start = startOfDay(from);
  const end = endOfDay(to);
  const sales = await db.orm.public.Sale
    .where((s) => s.createdAt.gte(start))
    .where((s) => s.createdAt.lte(end))
    .orderBy((s) => s.createdAt.asc())
    .all();
  // Transaksi yang dibatalkan tidak dihitung di laporan
  return sales.filter((s) => !s.voidedAt);
}

export async function getItemsForSales(saleIds: number[]) {
  if (saleIds.length === 0) return [];
  return db.orm.public.SaleItem.where((i) => i.saleId.in(saleIds)).all();
}

// Total harga beli (HPP) per penjualan
export function costBySale(items: { saleId: number; costPrice: number; quantity: number }[]) {
  const map = new Map<number, number>();
  for (const it of items) {
    map.set(it.saleId, (map.get(it.saleId) ?? 0) + it.costPrice * it.quantity);
  }
  return map;
}