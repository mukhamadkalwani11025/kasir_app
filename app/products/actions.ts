"use server";

import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/src/prisma/db";

const productSchema = z.object({
  sku: z.string().trim().min(1, "SKU wajib diisi"),
  name: z.string().trim().min(1, "Nama produk wajib diisi"),
  categoryId: z.coerce.number().int().positive("Kategori wajib dipilih"),
  costPrice: z.coerce.number().int().min(0, "Harga beli tidak boleh negatif"),
  sellPrice: z.coerce.number().int().min(0, "Harga jual tidak boleh negatif"),
  stock: z.coerce.number().int().min(0, "Stok tidak boleh negatif"),
});

function backWithError(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function createProduct(formData: FormData) {
  const user = await requireRole(["admin"]);
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    backWithError("/products/new", parsed.error.issues[0].message);
  }

  const existing = await db.orm.public.Product.where({ sku: parsed.data.sku }).first();
  if (existing) {
    backWithError("/products/new", "SKU sudah dipakai produk lain");
  }

  await db.transaction(async (tx) => {
  const product = await tx.orm.public.Product.create(parsed.data);

    if (parsed.data.stock > 0) {
      await tx.orm.public.StockMovement.create({
        productId: product.id,
        userId: user.id,
        type: "restock",
        quantity: parsed.data.stock,
        note: "Stok awal",
      });
    }
  });

  revalidatePath("/products");
  redirect("/products");
}

export async function updateProduct(id: number, formData: FormData) {
  const user = await requireRole(["admin"]);
  const editPath = `/products/${id}/edit`;

  // Stok tidak diubah dari sini (lihat catatan di bawah)
  const parsed = productSchema.omit({ stock: true }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    backWithError(editPath, parsed.error.issues[0].message);
  }

  const sameSku = await db.orm.public.Product.where({ sku: parsed.data.sku }).first();
  if (sameSku && sameSku.id !== id) {
    backWithError(editPath, "SKU sudah dipakai produk lain");
  }

  await db.orm.public.Product.where({ id }).update(parsed.data);

  revalidatePath("/products");
  redirect("/products");
}

export async function toggleProductActive(id: number) {
  const user = await requireRole(["admin"]);
  const product = await db.orm.public.Product.where({ id }).first();
  if (!product) return;

  await db.orm.public.Product.where({ id }).update({ isActive: !product.isActive });

  revalidatePath("/products");
}