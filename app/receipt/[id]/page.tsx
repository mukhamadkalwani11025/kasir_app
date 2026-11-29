import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/src/prisma/db";
import PrintButton from "./print-button";
import { TAX_LABEL } from "@/lib/config";
import { getStoreInfo } from "@/lib/settings";

export const metadata = { title: "Receipt" };

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

const METHOD_LABEL: Record<string, string> = {
  cash: "Tunai",
  qris: "QRIS",
  transfer: "Transfer",
};

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole(["admin", "cashier"]);
  const store = await getStoreInfo();
  const { id } = await params;
  const saleId = Number(id);
  if (!Number.isInteger(saleId)) notFound();

  const sale = await db.orm.public.Sale.where({ id: saleId }).first();
  if (!sale) notFound();

  // Kasir hanya boleh melihat struk miliknya sendiri
  if (user.role === "cashier" && sale.cashierId !== user.id) notFound();

  const items = await db.orm.public.SaleItem
    .where({ saleId })
    .orderBy((i) => i.id.asc())
    .all();
  const cashier = await db.orm.public.User.where({ id: sale.cashierId }).first();

  return (
    <main className="mx-auto w-full max-w-[80mm] p-4 font-mono text-sm">
      <div className="text-center">
        <div className="text-base font-bold">{store.name}</div>
        <div className="whitespace-pre-line">{store.address}</div>
      </div>

      <hr className="my-2 border-dashed" />
        {sale.voidedAt && (
          <div className="my-2 border border-dashed p-2 text-center font-bold">
            DIBATALKAN
            {sale.voidReason && (
              <div className="text-xs font-normal">{sale.voidReason}</div>
            )}
          </div>
        )}

      <div className="space-y-0.5">
        <div>No: {sale.invoiceNo}</div>
        <div>Tanggal: {dateFormat.format(new Date(sale.createdAt))}</div>
        <div>Kasir: {cashier?.name ?? "-"}</div>
      </div>

      <hr className="my-2 border-dashed" />

      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.id}>
            <div>{item.productName}</div>
            <div className="flex justify-between">
              <span>
                {item.quantity} x {rupiah.format(item.price)}
              </span>
              <span>{rupiah.format(item.subtotal)}</span>
            </div>
          </div>
        ))}
      </div>

      <hr className="my-2 border-dashed" />

      <div className="space-y-0.5">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{rupiah.format(sale.subtotal)}</span>
        </div>
        {sale.discount > 0 && (
          <div className="flex justify-between">
            <span>Diskon</span>
            <span>-{rupiah.format(sale.discount)}</span>
          </div>
        )}
        {sale.tax > 0 && (
          <div className="flex justify-between">
            <span>{TAX_LABEL}</span>
            <span>{rupiah.format(sale.tax)}</span>
          </div>
        )}
        <div className="flex justify-between text-base font-bold">
          <span>Total</span>
          <span>{rupiah.format(sale.total)}</span>
        </div>
        <div className="flex justify-between">
          <span>Bayar ({METHOD_LABEL[sale.paymentMethod] ?? sale.paymentMethod})</span>
          <span>{rupiah.format(sale.amountPaid)}</span>
        </div>
        <div className="flex justify-between">
          <span>Kembalian</span>
          <span>{rupiah.format(sale.changeAmount)}</span>
        </div>
      </div>

      <hr className="my-2 border-dashed" />

      <p className="text-center">Terima kasih atas kunjungan Anda</p>

      <div className="mt-6 flex gap-2 print:hidden">
        <PrintButton />
        <Link
          href="/pos"
          className="inline-flex h-9 items-center rounded-md border px-4 text-sm"
        >
          Kembali ke Kasir
        </Link>
      </div>
    </main>
  );
}