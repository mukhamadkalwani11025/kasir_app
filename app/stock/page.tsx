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
import { restockProduct, adjustProductStock } from "./actions";

const dateTime = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

const TYPE_LABEL: Record<string, string> = {
  restock: "Stok masuk",
  sold: "Penjualan",
  adjustment: "Koreksi",
};

const selectClass = "h-9 w-full rounded-md border bg-transparent px-3 text-sm";

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole(["admin"]);
  const { error, success } = await searchParams;

  const allProducts = await db.orm.public.Product.orderBy((p) => p.name.asc()).all();
  const activeProducts = allProducts.filter((p) => p.isActive);
  const productName = new Map(allProducts.map((p) => [p.id, p.name]));

  const users = await db.orm.public.User.all();
  const userName = new Map(users.map((u) => [u.id, u.name]));

  const movements = await db.orm.public.StockMovement
    .orderBy((m) => m.createdAt.desc())
    .limit(20)
    .all();

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Manajemen Stok</h1>
        <Link href="/dashboard" className="text-sm underline">← Dashboard</Link>
      </div>

      {error && (
        <p className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}
      {success && (
        <p className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-700">{success}</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <form action={restockProduct} className="space-y-3 rounded-lg border p-4">
          <h2 className="font-semibold">Stok Masuk</h2>
          <select name="productId" required defaultValue="" className={selectClass}>
            <option value="" disabled>Pilih produk</option>
            {activeProducts.map((p) => (
              <option key={p.id} value={p.id}>{p.name} (stok: {p.stock})</option>
            ))}
          </select>
          <Input name="quantity" type="number" min={1} placeholder="Jumlah yang masuk" required />
          <Input name="note" placeholder="Catatan (opsional), mis. dari Supplier A" />
          <Button type="submit">Tambah Stok</Button>
        </form>

        <form action={adjustProductStock} className="space-y-3 rounded-lg border p-4">
          <h2 className="font-semibold">Koreksi Stok</h2>
          <p className="text-xs text-muted-foreground">
            Isi dengan jumlah hasil hitung fisik. Selisihnya dicatat otomatis.
          </p>
          <select name="productId" required defaultValue="" className={selectClass}>
            <option value="" disabled>Pilih produk</option>
            {activeProducts.map((p) => (
              <option key={p.id} value={p.id}>{p.name} (stok: {p.stock})</option>
            ))}
          </select>
          <Input name="actualStock" type="number" min={0} placeholder="Stok sebenarnya" required />
          <Input name="note" placeholder="Alasan koreksi (wajib), mis. barang rusak" required />
          <Button type="submit" variant="outline">Simpan Koreksi</Button>
        </form>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Stok Saat Ini</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead className="text-right">Stok</TableHead>
              <TableHead className="text-right">Batas Minimum</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {activeProducts.map((p) => (
              <TableRow key={p.id} className={p.stock <= p.minStock ? "bg-red-50" : ""}>
                <TableCell>{p.sku}</TableCell>
                <TableCell>{p.name}</TableCell>
                <TableCell className="text-right">{p.stock}</TableCell>
                <TableCell className="text-right">{p.minStock}</TableCell>
                <TableCell>
                  {p.stock === 0 ? "Habis" : p.stock <= p.minStock ? "Menipis" : "Aman"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Pergerakan Stok Terbaru</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Waktu</TableHead>
              <TableHead>Produk</TableHead>
              <TableHead>Jenis</TableHead>
              <TableHead className="text-right">Jumlah</TableHead>
              <TableHead>Oleh</TableHead>
              <TableHead>Catatan</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {movements.map((m) => (
              <TableRow key={m.id}>
                <TableCell>{dateTime.format(new Date(m.createdAt))}</TableCell>
                <TableCell>{productName.get(m.productId) ?? "-"}</TableCell>
                <TableCell>{TYPE_LABEL[m.type] ?? m.type}</TableCell>
                <TableCell className="text-right">
                  {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                </TableCell>
                <TableCell>{userName.get(m.userId) ?? "-"}</TableCell>
                <TableCell>{m.note ?? "-"}</TableCell>
              </TableRow>
            ))}
            {movements.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-muted-foreground">
                  Belum ada pergerakan stok.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>
    </main>
  );
}