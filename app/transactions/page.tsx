import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/src/prisma/db";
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

export const metadata = { title: "Transaksi" };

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

const METHOD_LABEL: Record<string, string> = {
  cash: "Tunai",
  qris: "QRIS",
  transfer: "Transfer",
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Tanggal hari ini di WIB, formatnya YYYY-MM-DD
function todayJakarta() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
}

function validDate(value: string | undefined, fallback: string) {
  if (
    value &&
    DATE_RE.test(value) &&
    !Number.isNaN(new Date(`${value}T00:00:00+07:00`).getTime())
  ) {
    return value;
  }
  return fallback;
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; page?: string }>;
}) {
  const user = await requireRole(["admin", "cashier"]);
  const params = await searchParams;

  const today = todayJakarta();
  let from = validDate(params.from, today);
  let to = validDate(params.to, today);
  if (from > to) [from, to] = [to, from];

  const start = new Date(`${from}T00:00:00+07:00`);
  const end = new Date(`${to}T23:59:59.999+07:00`);

  const base = db.orm.public.Sale
    .where((s) => s.createdAt.gte(start))
    .where((s) => s.createdAt.lte(end));

  // Kasir hanya melihat transaksinya sendiri, admin melihat semuanya
  const sales =
    user.role === "cashier"
      ? await base.where({ cashierId: user.id }).orderBy((s) => s.createdAt.desc()).all()
      : await base.orderBy((s) => s.createdAt.desc()).all();

  const users = await db.orm.public.User.all();
  const userName = new Map(users.map((u) => [u.id, u.name]));

  const activeSales = sales.filter((s) => !s.voidedAt);
  const grandTotal = activeSales.reduce((sum, s) => sum + s.total, 0);
  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(sales.length / PAGE_SIZE));
  const page = Math.min(
    Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1),
    totalPages,
  );
  const pageSales = sales.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageHref = (p: number) => `/transactions?from=${from}&to=${to}&page=${p}`;

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Riwayat Transaksi</h1>
      </div>

      <form action="/transactions" method="get" className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label htmlFor="from" className="text-sm font-medium">Dari</label>
          <Input id="from" name="from" type="date" defaultValue={from} />
        </div>
        <div className="space-y-1">
          <label htmlFor="to" className="text-sm font-medium">Sampai</label>
          <Input id="to" name="to" type="date" defaultValue={to} />
        </div>
        <Button type="submit">Terapkan</Button>
        <Link href="/transactions" className="inline-flex h-9 items-center rounded-md border px-4 text-sm">
          Hari ini
        </Link>
      </form>

      {user.role === "cashier" && (
        <p className="text-sm text-muted-foreground">Menampilkan transaksi Anda saja.</p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border p-4">
          <div className="text-sm text-muted-foreground">Jumlah transaksi</div>
          <div className="text-2xl font-bold">{sales.length}</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-sm text-muted-foreground">Total penjualan</div>
          <div className="text-2xl font-bold">{rupiah.format(grandTotal)}</div>
        </div>
      </div>

    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Waktu</TableHead>
          <TableHead className="hidden sm:table-cell">Kasir</TableHead>
          <TableHead>Metode</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {pageSales.map((s) => (
          <TableRow key={s.id} className={s.voidedAt ? "opacity-60" : ""}>
            <TableCell>{s.invoiceNo}</TableCell>
            <TableCell>{dateTime.format(new Date(s.createdAt))}</TableCell>
            <TableCell className="hidden sm:table-cell">{userName.get(s.cashierId) ?? "-"}</TableCell>
            <TableCell>{METHOD_LABEL[s.paymentMethod] ?? s.paymentMethod}</TableCell>
            <TableCell className={`text-right ${s.voidedAt ? "line-through" : ""}`}>
              {rupiah.format(s.total)}
            </TableCell>
            <TableCell>{s.voidedAt ? "Dibatalkan" : "Selesai"}</TableCell>
            <TableCell>
              <div className="flex justify-end gap-3 text-sm">
                <Link href={`/receipt/${s.id}`} target="_blank" className="underline">
                  Struk
                </Link>
                {user.role === "admin" && (
                  <Link href={`/transactions/${s.id}/void`} className="underline">
                    {s.voidedAt ? "Detail" : "Batalkan"}
                  </Link>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
        {sales.length === 0 && (
          <TableRow>
            <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
              Tidak ada transaksi pada periode ini.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
        {totalPages > 1 && (
          <div className="flex items-center justify-between text-sm">
            {page > 1 ? (
              <Link href={pageHref(page - 1)} className="underline">← Sebelumnya</Link>
            ) : (
              <span />
            )}
            <span>Halaman {page} dari {totalPages}</span>
            {page < totalPages ? (
              <Link href={pageHref(page + 1)} className="underline">Berikutnya →</Link>
            ) : (
              <span />
            )}
          </div>
        )}
    </main>
  );
}