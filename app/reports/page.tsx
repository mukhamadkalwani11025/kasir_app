import { requireRole } from "@/lib/auth";
import { db } from "@/src/prisma/db";
import { dayKey } from "@/lib/dates";
import {
  METHOD_LABEL,
  costBySale,
  getItemsForSales,
  getSalesInRange,
  normalizeRange,
} from "@/lib/reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata = { title: "Laporan" };

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const dayFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}

function SimpleTable({
  title,
  headers,
  rows,
}: {
  title: string;
  headers: string[];
  rows: (string | number)[][];
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <Table>
        <TableHeader>
          <TableRow>
            {headers.map((h, i) => (
              <TableHead key={h} className={i > 0 ? "text-right" : ""}>
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, r) => (
            <TableRow key={r}>
              {row.map((cell, c) => (
                <TableCell key={c} className={c > 0 ? "text-right" : ""}>
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={headers.length}
                className="text-center text-sm text-muted-foreground"
              >
                Tidak ada data pada periode ini.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </section>
  );
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await requireRole(["admin"]);
  const params = await searchParams;
  const { from, to } = normalizeRange(params.from, params.to);

  const sales = await getSalesInRange(from, to);
  const items = await getItemsForSales(sales.map((s) => s.id));
  const users = await db.orm.public.User.all();
  const userName = new Map(users.map((u) => [u.id, u.name]));
  const cogsBySale = costBySale(items);

  // Ringkasan
  const revenue = sales.reduce((sum, s) => sum + s.total, 0);
  const netSales = sales.reduce((sum, s) => sum + s.subtotal - s.discount, 0);
  const cogs = [...cogsBySale.values()].reduce((a, b) => a + b, 0);
  const profit = netSales - cogs;
  const taxTotal = sales.reduce((sum, s) => sum + s.tax, 0);

  // Pengelompokan
  const byDay = new Map<string, { count: number; total: number; profit: number }>();
  const byCashier = new Map<number, { count: number; total: number }>();
  const byMethod = new Map<string, { count: number; total: number }>();

  for (const s of sales) {
    const key = dayKey(new Date(s.createdAt));
    const day = byDay.get(key) ?? { count: 0, total: 0, profit: 0 };
    day.count += 1;
    day.total += s.total;
    day.profit += s.subtotal - s.discount - (cogsBySale.get(s.id) ?? 0);
    byDay.set(key, day);

    const cashier = byCashier.get(s.cashierId) ?? { count: 0, total: 0 };
    cashier.count += 1;
    cashier.total += s.total;
    byCashier.set(s.cashierId, cashier);

    const method = byMethod.get(s.paymentMethod) ?? { count: 0, total: 0 };
    method.count += 1;
    method.total += s.total;
    byMethod.set(s.paymentMethod, method);
  }

  const byProduct = new Map<
    number,
    { name: string; quantity: number; revenue: number; profit: number }
  >();
  for (const it of items) {
    const p = byProduct.get(it.productId) ?? {
      name: it.productName,
      quantity: 0,
      revenue: 0,
      profit: 0,
    };
    p.quantity += it.quantity;
    p.revenue += it.subtotal;
    p.profit += it.subtotal - it.costPrice * it.quantity;
    byProduct.set(it.productId, p);
  }

  const dayRows = [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([d, v]) => [
      dayFormat.format(new Date(`${d}T00:00:00Z`)),
      v.count,
      rupiah.format(v.total),
      rupiah.format(v.profit),
    ]);

  const productRows = [...byProduct.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .map((p) => [p.name, p.quantity, rupiah.format(p.revenue), rupiah.format(p.profit)]);

  const cashierRows = [...byCashier.entries()]
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([id, v]) => [userName.get(id) ?? "-", v.count, rupiah.format(v.total)]);

  const methodRows = [...byMethod.entries()]
    .sort(([, a], [, b]) => b.total - a.total)
    .map(([m, v]) => [METHOD_LABEL[m] ?? m, v.count, rupiah.format(v.total)]);

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Laporan Penjualan</h1>
      </div>

      <form
        action="/reports"
        method="get"
        className="flex flex-wrap items-end gap-3 print:hidden"
      >
        <div className="space-y-1">
          <label htmlFor="from" className="text-sm font-medium">Dari</label>
          <Input id="from" name="from" type="date" defaultValue={from} />
        </div>
        <div className="space-y-1">
          <label htmlFor="to" className="text-sm font-medium">Sampai</label>
          <Input id="to" name="to" type="date" defaultValue={to} />
        </div>
        <Button type="submit">Terapkan</Button>
        <a
          href={`/reports/export?from=${from}&to=${to}&delimiter=comma`}
          className="inline-flex h-9 items-center rounded-md border px-4 text-sm"
        >
          Unduh CSV
        </a>
        <a
          href={`/reports/export?from=${from}&to=${to}&delimiter=semicolon`}
          className="inline-flex h-9 items-center rounded-md border px-4 text-sm"
        >
          Unduh CSV (titik koma)
        </a>
      </form>

      <p className="text-sm text-muted-foreground">
        Periode: {from} sampai {to}. Laba kotor = (subtotal − diskon) − harga beli saat transaksi.
        Pajak yang dipungut tidak dihitung sebagai laba. Transaksi lama yang dicatat sebelum fitur
        harga beli dianggap bermodal 0.
      </p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Jumlah transaksi" value={String(sales.length)} />
        <StatCard label="Omzet (termasuk pajak)" value={rupiah.format(revenue)} />
        <StatCard label="HPP (modal)" value={rupiah.format(cogs)} />
        <StatCard label="Laba kotor" value={rupiah.format(profit)} />
        <StatCard label="Pajak dipungut" value={rupiah.format(taxTotal)} />
      </div>

      <SimpleTable
        title="Rekap per Hari"
        headers={["Tanggal", "Transaksi", "Omzet", "Laba Kotor"]}
        rows={dayRows}
      />
      <SimpleTable
        title="Rekap per Produk"
        headers={["Produk", "Terjual", "Omzet", "Laba Kotor"]}
        rows={productRows}
      />
      <SimpleTable
        title="Rekap per Kasir"
        headers={["Kasir", "Transaksi", "Omzet"]}
        rows={cashierRows}
      />
      <SimpleTable
        title="Rekap per Metode Pembayaran"
        headers={["Metode", "Transaksi", "Omzet"]}
        rows={methodRows}
      />
    </main>
  );
}