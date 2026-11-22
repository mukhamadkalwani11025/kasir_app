"use server";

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

function backWithError(message: string): never {
  redirect(`/products/new?error=${encodeURIComponent(message)}`);
}

export async function createProduct(formData: FormData) {
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    backWithError(parsed.error.issues[0].message);
  }

  const existing = await db.orm.public.Product.where({ sku: parsed.data.sku }).first();
  if (existing) {
    backWithError("SKU sudah dipakai produk lain");
  }

  await db.orm.public.Product.create(parsed.data);

  revalidatePath("/products");
  redirect("/products");
}