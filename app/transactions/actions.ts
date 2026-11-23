"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/src/prisma/db";
import { requireRole } from "@/lib/auth";

class VoidError extends Error {}

const reasonSchema = z
  .string()
  .trim()
  .min(3, "Alasan pembatalan minimal 3 karakter")
  .max(200, "Alasan maksimal 200 karakter");

export async function voidSale(saleId: number, formData: FormData) {
  const user = await requireRole(["admin"]);
  const page = `/transactions/${saleId}/void`;

  const parsed = reasonSchema.safeParse(formData.get("reason"));
  if (!parsed.success) {
    redirect(`${page}?error=${encodeURIComponent(parsed.error.issues[0].message)}`);
  }
  const reason = parsed.data;

  let errorMessage: string | null = null;

  try {
    await db.transaction(async (tx) => {
      const sale = await tx.orm.public.Sale.where({ id: saleId }).first();
      if (!sale) throw new VoidError("Transaksi tidak ditemukan");
      if (sale.voidedAt) throw new VoidError("Transaksi ini sudah dibatalkan");

      const items = await tx.orm.public.SaleItem.where({ saleId }).all();

      // Kembalikan stok setiap barang yang terjual
      for (const item of items) {
        const product = await tx.orm.public.Product.where({ id: item.productId }).first();
        if (!product) throw new VoidError(`Produk ${item.productName} tidak ditemukan`);

        // Hanya berhasil jika stok belum berubah sejak dibaca di atas
        const updated = await tx.orm.public.Product
          .where({ id: product.id, stock: product.stock })
          .update({ stock: product.stock + item.quantity });
        if (!updated) {
          throw new VoidError("Stok berubah saat diproses, silakan coba lagi");
        }

        await tx.orm.public.StockMovement.create({
          productId: product.id,
          userId: user.id,
          type: "adjustment",
          quantity: item.quantity,
          note: `Pembatalan ${sale.invoiceNo}: ${reason}`,
        });
      }

      // Tandai transaksi sebagai dibatalkan
      await tx.orm.public.Sale.where({ id: saleId }).update({
        voidedAt: new Date(),
        voidedById: user.id,
        voidReason: reason,
      });
    });
  } catch (e) {
    if (e instanceof VoidError) {
      errorMessage = e.message;
    } else {
      console.error(e);
      errorMessage = "Terjadi kesalahan saat membatalkan transaksi";
    }
  }

  if (errorMessage) {
    redirect(`${page}?error=${encodeURIComponent(errorMessage)}`);
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
  revalidatePath("/products");
  revalidatePath("/stock");
  revalidatePath("/pos");
  redirect(page);
}