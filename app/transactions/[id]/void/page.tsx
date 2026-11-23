import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/src/prisma/db";
import { Button } from "@/components/ui/button";
import { voidSale } from "../../actions";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const dateTime = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export default async function VoidSalePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(["admin"]);

  const { id } = await params;
  const { error } = await searchParams;

  const saleId = Number(id);
  if (!Number.isInteger(saleId)) notFound();

  const sale = await db.orm.public.Sale.where({ id: saleId }).first();
  if (!sale) notFound();

  const items = await db.orm.public.SaleItem
    .where({ saleId })
    .orderBy((i) => i.id.asc())
    .all();
  const cashier = await db.orm.public.User.where({ id: sale.cashierId }).first();
  const voidedBy = sale.voidedById
    ? await db.orm.public.User.where({ id: sale.voidedById }).first()
    : null;

  const action = voidSale.bind(null, sale.id);

  return (
    <main className="mx-auto max-w-lg space-y-4 p-6">
      <h1 className="text-2xl font-bold">
        {sale.voidedAt ? "Detail Transaksi Dibatalkan" : "Batalkan Transaksi"}
      </h1>

      {error && (
        <p className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="space-y-1 rounded-lg border p-4 text-sm">
        <div><strong>{sale.invoiceNo}</strong></div>
        <div>Waktu: {dateTime.format(new Date(sale.createdAt))}</div>
        <div>Kasir: {cashier?.name ?? "-"}</div>
        <ul className="my-2 space-y-1 border-y py-2">
          {items.map((item) => (
            <li key={item.id} className="flex justify-between">
              <span>{item.productName} × {item.quantity}</span>
              <span>{rupiah.format(item.subtotal)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between text-base font-bold">
          <span>Total</span>
          <span>{rupiah.format(sale.total)}</span>
        </div>
      </div>

      {sale.voidedAt ? (
        <div className="space-y-1 rounded border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          <div className="font-semibold">Transaksi ini sudah dibatalkan</div>
          <div>Waktu: {dateTime.format(new Date(sale.voidedAt))}</div>
          <div>Oleh: {voidedBy?.name ?? "-"}</div>
          <div>Alasan: {sale.voidReason ?? "-"}</div>
        </div>
      ) : (
        <form action={action} className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Stok semua barang di transaksi ini akan dikembalikan, dan transaksi tidak lagi
            dihitung di dashboard maupun laporan. Tindakan ini tidak bisa dibatalkan.
          </p>
          <div className="space-y-1">
            <label htmlFor="reason" className="text-sm font-medium">Alasan pembatalan</label>
            <textarea
              id="reason"
              name="reason"
              required
              rows={3}
              maxLength={200}
              className="w-full rounded-md border bg-transparent px-3 py-2 text-sm"
              placeholder="Contoh: salah input jumlah barang"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="destructive">Batalkan Transaksi</Button>
            <Link
              href="/transactions"
              className="inline-flex h-9 items-center rounded-md border px-4 text-sm"
            >
              Kembali
            </Link>
          </div>
        </form>
      )}

      {sale.voidedAt && (
        <Link href="/transactions" className="inline-block text-sm underline">
          ← Kembali ke riwayat transaksi
        </Link>
      )}
    </main>
  );
}