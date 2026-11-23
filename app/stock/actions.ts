"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/src/prisma/db";
import { requireRole } from "@/lib/auth";

class StockError extends Error {}

type ChangeResult =
  | { ok: true; name: string; newStock: number; delta: number }
  | { ok: false; error: string };

function back(kind: "error" | "success", message: string): never {
  redirect(`/stock?${kind}=${encodeURIComponent(message)}`);
}

const restockSchema = z.object({
  productId: z.coerce.number().int().positive("Pilih produk terlebih dahulu"),
  quantity: z.coerce
    .number()
    .int()
    .min(1, "Jumlah minimal 1")
    .max(100000, "Jumlah terlalu besar"),
  note: z.string().trim().max(200, "Catatan maksimal 200 karakter").optional(),
});

const adjustSchema = z.object({
  productId: z.coerce.number().int().positive("Pilih produk terlebih dahulu"),
  // Wajib diisi: kolom kosong tidak boleh dianggap "stok 0"
    // Wajib diisi: kolom kosong tidak boleh dianggap "stok 0"
  actualStock: z
    .string()
    .trim()
    .min(1, "Stok sebenarnya wajib diisi")
    .transform((v) => Number(v))
    .pipe(
      z
        .number({ error: "Stok sebenarnya harus berupa angka" })
        .int("Stok harus berupa bilangan bulat")
        .min(0, "Stok sebenarnya tidak boleh negatif")
        .max(1000000, "Angka terlalu besar"),
    ),
  note: z.string().trim().min(1, "Alasan koreksi wajib diisi").max(200, "Alasan maksimal 200 karakter"),
});

async function applyChange(opts: {
  productId: number;
  userId: number;
  type: "restock" | "adjustment";
  note?: string;
  compute: (currentStock: number) => number;
}): Promise<ChangeResult> {
  try {
    return await db.transaction(async (tx) => {
      const product = await tx.orm.public.Product.where({ id: opts.productId }).first();
      if (!product) throw new StockError("Produk tidak ditemukan");

      const newStock = opts.compute(product.stock);
      if (newStock < 0) throw new StockError("Stok tidak boleh menjadi negatif");

      const delta = newStock - product.stock;
      if (delta === 0) throw new StockError("Tidak ada perubahan stok");

      // Hanya berhasil jika stok belum berubah sejak dibaca di atas
      const updated = await tx.orm.public.Product
        .where({ id: opts.productId, stock: product.stock })
        .update({ stock: newStock });
      if (!updated) {
        throw new StockError("Stok berubah saat diproses, silakan coba lagi");
      }

      await tx.orm.public.StockMovement.create({
        productId: opts.productId,
        userId: opts.userId,
        type: opts.type,
        quantity: delta,
        note: opts.note ? opts.note : undefined,
      });

      return { ok: true as const, name: product.name, newStock, delta };
    });
  } catch (e) {
    if (e instanceof StockError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Terjadi kesalahan saat menyimpan perubahan stok" };
  }
}

export async function restockProduct(formData: FormData) {
  const user = await requireRole(["admin"]);

  const parsed = restockSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) back("error", parsed.error.issues[0].message);

  const { productId, quantity, note } = parsed.data;
  const result = await applyChange({
    productId,
    userId: user.id,
    type: "restock",
    note,
    compute: (current) => current + quantity,
  });
  if (!result.ok) back("error", result.error);

  revalidatePath("/stock");
  revalidatePath("/products");
  revalidatePath("/pos");
  back("success", `Stok ${result.name} bertambah ${result.delta}, sekarang ${result.newStock}`);
}

export async function adjustProductStock(formData: FormData) {
  const user = await requireRole(["admin"]);

  const parsed = adjustSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) back("error", parsed.error.issues[0].message);

  const { productId, actualStock, note } = parsed.data;
  const result = await applyChange({
    productId,
    userId: user.id,
    type: "adjustment",
    note,
    compute: () => actualStock,
  });
  if (!result.ok) back("error", result.error);

  revalidatePath("/stock");
  revalidatePath("/products");
  revalidatePath("/pos");
  const sign = result.delta > 0 ? "+" : "";
  back("success", `Stok ${result.name} dikoreksi (${sign}${result.delta}), sekarang ${result.newStock}`);
}