"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/src/prisma/db";
import { requireRole } from "@/lib/auth";
import { MAX_CASHIER_DISCOUNT_PERCENT, TAX_RATE_PERCENT } from "@/lib/config";

const saleSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1, "Jumlah minimal 1").max(999, "Jumlah terlalu besar"),
      }),
    )
    .min(1, "Keranjang masih kosong"),
  paymentMethod: z.enum(["cash", "qris", "transfer"]),
  amountPaid: z.number().int().min(0),
  discountType: z.enum(["amount", "percent"]),
  discountValue: z
    .number()
    .min(0, "Diskon tidak boleh negatif")
    .max(1_000_000_000, "Diskon terlalu besar"),
});

class SaleError extends Error {}

type Line = {
  productId: number;
  name: string;
  price: number;
  costPrice: number;
  stock: number;
  quantity: number;
  subtotal: number;
};

export type SaleResult =
  | { ok: true; saleId: number; invoiceNo: string; total: number; change: number }
  | { ok: false; error: string };

function makeInvoiceNo() {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  const stamp = `${get("year")}${get("month")}${get("day")}-${get("hour")}${get("minute")}${get("second")}`;
  const rand = String(Math.floor(Math.random() * 1000)).padStart(3, "0");
  return `INV-${stamp}-${rand}`;
}

export async function createSale(input: unknown): Promise<SaleResult> {
  const user = await requireRole(["admin", "cashier"]);

  const parsed = saleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  // Gabungkan jika produk yang sama muncul lebih dari sekali
  const qtyByProduct = new Map<number, number>();
  for (const item of parsed.data.items) {
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
  }

  try {
    const result = await db.transaction(async (tx) => {
      // 1. Baca ulang produk dari database: harga dan stok yang dipakai adalah milik server
      const lines: Line[] = [];
      let subtotal = 0;

      for (const [productId, quantity] of qtyByProduct) {
        const product = await tx.orm.public.Product.where({ id: productId }).first();
        if (!product || !product.isActive) {
          throw new SaleError("Ada produk yang sudah tidak tersedia");
        }
        if (product.stock < quantity) {
          throw new SaleError(`Stok ${product.name} tidak cukup (sisa ${product.stock})`);
        }

        const lineSubtotal = product.sellPrice * quantity;
        subtotal += lineSubtotal;
        lines.push({
          productId: product.id,
          name: product.name,
          price: product.sellPrice,
          costPrice: product.costPrice,
          stock: product.stock,
          quantity,
          subtotal: lineSubtotal,
        });
      }

      // 2. Hitung diskon di server, lalu periksa batasnya
      const { discountType, discountValue } = parsed.data;
      if (discountType === "percent" && discountValue > 100) {
        throw new SaleError("Diskon persen maksimal 100");
      }
      const discount =
        discountType === "percent"
          ? Math.round((subtotal * discountValue) / 100)
          : Math.round(discountValue);

      if (discount > subtotal) {
        throw new SaleError("Diskon melebihi subtotal");
      }
      if (user.role === "cashier") {
        const maxDiscount = Math.floor((subtotal * MAX_CASHIER_DISCOUNT_PERCENT) / 100);
        if (discount > maxDiscount) {
          throw new SaleError(`Diskon kasir maksimal ${MAX_CASHIER_DISCOUNT_PERCENT}% dari subtotal`);
        }
      }

      // 3. Hitung pajak (setelah diskon) dan total
      const taxable = subtotal - discount;
      const tax = Math.round((taxable * TAX_RATE_PERCENT) / 100);
      const total = taxable + tax;

      // 4. Hitung pembayaran
      const isCash = parsed.data.paymentMethod === "cash";
      if (isCash && parsed.data.amountPaid < total) {
        throw new SaleError("Uang yang dibayarkan kurang");
      }
      const amountPaid = isCash ? parsed.data.amountPaid : total;
      const change = amountPaid - total;

      // 5. Simpan penjualan
      const invoiceNo = makeInvoiceNo();
      const sale = await tx.orm.public.Sale.create({
        invoiceNo,
        subtotal,
        discount,
        tax,
        total,
        paymentMethod: parsed.data.paymentMethod,
        amountPaid,
        changeAmount: change,
        cashierId: user.id,
      });

      // 6. Simpan item, kurangi stok, catat pergerakan stok
      for (const line of lines) {
        // Hanya berhasil jika stok belum berubah sejak dibaca di atas
        const updated = await tx.orm.public.Product
          .where({ id: line.productId, stock: line.stock })
          .update({ stock: line.stock - line.quantity });
        if (!updated) {
          throw new SaleError("Stok berubah saat transaksi diproses, silakan coba lagi");
        }

        await tx.orm.public.SaleItem.create({
          saleId: sale.id,
          productId: line.productId,
          productName: line.name,
          price: line.price,
          costPrice: line.costPrice,
          quantity: line.quantity,
          subtotal: line.subtotal,
        });

        await tx.orm.public.StockMovement.create({
          productId: line.productId,
          userId: user.id,
          type: "sold",
          quantity: -line.quantity,
          note: `Penjualan ${invoiceNo}`,
        });
      }

      return { saleId: sale.id, invoiceNo, total, change };
    });

    revalidatePath("/products");
    return { ok: true, ...result };
  } catch (e) {
    if (e instanceof SaleError) {
      return { ok: false, error: e.message };
    }
    console.error(e);
    return { ok: false, error: "Terjadi kesalahan saat menyimpan transaksi" };
  }
}