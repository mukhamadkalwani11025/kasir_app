import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/src/prisma/db";
import { Button } from "@/components/ui/button";
import { addDays, dayKey, endOfDay, startOfDay, todayJakarta } from "@/lib/dates";
import { logout } from "../login/actions";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const dayLabel = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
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

type TopProduct = { name: string; quantity: number; revenue: number };
type LowStockItem = { id: number; name: string; stock: number; minStock: number };

export default async function DashboardPage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";

  // Rentang 7 hari terakhir (termasuk hari ini), dalam WIB
  const today = todayJakarta();
  const weekStartKey = addDays(today, -6);
  const rangeStart = startOfDay(weekStartKey);
  const rangeEnd = endOfDay(today);

  const base = db.orm.public.Sale
    .where((s) => s.createdAt.gte(rangeStart))
    .where((s) => s.createdAt.lte(rangeEnd));

  // Admin melihat semua penjualan, kasir hanya miliknya sendiri
  const allSales = isAdmin ? await base.all() : await base.where({ cashierId: user.id }).all();
  const sales = allSales.filter((s) => !s.voidedAt);

  const todaySales = sales.filter((s) => dayKey(new Date(s.createdAt)) === today);
  const todayTotal = todaySales.reduce((sum, s) => sum + s.total, 0);
  const weekTotal = sales.reduce((sum, s) => sum + s.total, 0);

  // Omzet per hari untuk grafik batang
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStartKey, i));
  const totalByDay = new Map<string, number>(days.map((d) => [d, 0]));
  for (const s of sales) {
    const key = dayKey(new Date(s.createdAt));
    totalByDay.set(key, (totalByDay.get(key) ?? 0) + s.total);
  }
  const maxDay = Math.max(1, ...days.map((d) => totalByDay.get(d) ?? 0));

  // Data khusus admin
  let topProducts: TopProduct[] = [];
  let lowStock: LowStockItem[] = [];

  if (isAdmin) {
    const saleIds = sales.map((s) => s.id);
    if (saleIds.length > 0) {
      const items = await db.orm.public.SaleItem.where((i) => i.saleId.in(saleIds)).all();

      const byProduct = new Map<number, TopProduct>();
      for (const it of items) {
        const current = byProduct.get(it.productId) ?? {
          name: it.productName,
          quantity: 0,
          revenue: 0,
        };
        current.quantity += it.quantity;
        current.revenue += it.subtotal;
        byProduct.set(it.productId, current);
      }
      topProducts = [...byProduct.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5);
    }

    const activeProducts = await db.orm.public.Product.where({ isActive: true }).all();
    lowStock = activeProducts
      .filter((p) => p.stock <= p.minStock)
      .map((p) => ({ id: p.id, name: p.name, stock: p.stock, minStock: p.minStock }))
      .sort((a, b) => a.stock - b.stock);
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Halo, <strong>{user.name}</strong> ({user.role})
          </p>
        </div>
        <form action={logout}>
          <Button type="submit" variant="outline">Keluar</Button>
        </form>
      </div>

      <nav className="flex flex-wrap gap-4 text-sm underline">
        <Link href="/pos">Buka Kasir</Link>
        <Link href="/transactions">Riwayat Transaksi</Link>
        {isAdmin && (
          <>
            <Link href="/products">Produk</Link>
            <Link href="/categories">Kategori</Link>
            <Link href="/stock">Stok</Link>
            <Link href="/reports">Laporan</Link>
            <Link href="/users">Pengguna</Link>
          </>
        )}
      </nav>

      {isAdmin ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Omzet hari ini" value={rupiah.format(todayTotal)} />
          <StatCard label="Transaksi hari ini" value={String(todaySales.length)} />
          <StatCard label="Omzet 7 hari" value={rupiah.format(weekTotal)} />
          <StatCard label="Stok menipis" value={String(lowStock.length)} />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Penjualan Anda hari ini" value={rupiah.format(todayTotal)} />
          <StatCard label="Transaksi Anda hari ini" value={String(todaySales.length)} />
        </div>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">
          {isAdmin ? "Omzet 7 Hari Terakhir" : "Penjualan Anda 7 Hari Terakhir"}
        </h2>
        <div className="space-y-2">
          {days.map((d) => {
            const value = totalByDay.get(d) ?? 0;
            return (
              <div key={d} className="flex items-center gap-3 text-sm">
                <div className="w-28 shrink-0 text-muted-foreground">
                  {dayLabel.format(new Date(`${d}T00:00:00Z`))}
                </div>
                <div className="h-5 flex-1 rounded bg-muted">
                  <div
                    className="h-5 rounded bg-primary"
                    style={{ width: `${(value / maxDay) * 100}%` }}
                  />
                </div>
                <div className="w-28 shrink-0 text-right">{rupiah.format(value)}</div>
              </div>
            );
          })}
        </div>
      </section>

      {isAdmin && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Produk Terlaris (7 hari)</h2>
            {topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada penjualan.</p>
            ) : (
              <ol className="space-y-2 text-sm">
                {topProducts.map((p, i) => (
                  <li key={p.name} className="flex justify-between gap-2 rounded border p-3">
                    <span>
                      {i + 1}. {p.name}
                    </span>
                    <span className="text-right">
                      {p.quantity} terjual
                      <span className="block text-xs text-muted-foreground">
                        {rupiah.format(p.revenue)}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Stok Menipis</h2>
              <Link href="/stock" className="text-sm underline">Kelola stok</Link>
            </div>
            {lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">Semua stok aman.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {lowStock.slice(0, 8).map((p) => (
                  <li key={p.id} className="flex justify-between gap-2 rounded border border-red-200 bg-red-50 p-3">
                    <span>{p.name}</span>
                    <span>
                      {p.stock === 0 ? "Habis" : `Sisa ${p.stock}`}
                      <span className="text-xs text-muted-foreground"> (min {p.minStock})</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
}