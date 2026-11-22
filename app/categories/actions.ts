"use server";

import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/src/prisma/db";

const nameSchema = z
  .string()
  .trim()
  .min(1, "Nama kategori wajib diisi")
  .max(50, "Nama kategori maksimal 50 karakter");

function backWithError(message: string): never {
  redirect(`/categories?error=${encodeURIComponent(message)}`);
}

export async function createCategory(formData: FormData) {
  await requireRole(["admin"]);
  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) {
    backWithError(parsed.error.issues[0].message);
  }

  const existing = await db.orm.public.Category.where({ name: parsed.data }).first();
  if (existing) {
    backWithError("Nama kategori sudah ada");
  }

  await db.orm.public.Category.create({ name: parsed.data });

  revalidatePath("/categories");
  redirect("/categories");
}

export async function updateCategory(id: number, formData: FormData) {
  await requireRole(["admin"]);
  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) {
    backWithError(parsed.error.issues[0].message);
  }

  const same = await db.orm.public.Category.where({ name: parsed.data }).first();
  if (same && same.id !== id) {
    backWithError("Nama kategori sudah ada");
  }

  await db.orm.public.Category.where({ id }).update({ name: parsed.data });

  revalidatePath("/categories");
  revalidatePath("/products");
  redirect("/categories");
}

export async function deleteCategory(id: number) {
  await requireRole(["admin"]);
  const used = await db.orm.public.Product.where({ categoryId: id }).first();
  if (used) {
    backWithError("Kategori masih dipakai produk, tidak bisa dihapus");
  }

  await db.orm.public.Category.where({ id }).delete();

  revalidatePath("/categories");
  redirect("/categories");
}