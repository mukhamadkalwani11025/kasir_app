import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { db } from "@/src/prisma/db";
import { toggleProductActive } from "./actions";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export default async function ProductsPage() {
  await requireRole(["admin"]);
  const products = await db.orm.public.Product.orderBy((p) => p.name.asc()).all();
  const categories = await db.orm.public.Category.all();
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <main className="mx-auto max-w-5xl p-6">
      <Link href="/dashboard" className="mb-4 inline-block text-sm underline">← Dashboard</Link>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Daftar Produk</h1>
        <Link
          href="/products/new"
          className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm text-primary-foreground"
        >
          Tambah Produk
        </Link>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>SKU</TableHead>
            <TableHead>Nama</TableHead>
            <TableHead>Kategori</TableHead>
            <TableHead className="text-right">Harga</TableHead>
            <TableHead className="text-right">Stok</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((p) => (
            <TableRow key={p.id} className={p.isActive ? "" : "opacity-50"}>
              <TableCell>{p.sku}</TableCell>
              <TableCell>{p.name}</TableCell>
              <TableCell>{categoryName.get(p.categoryId)}</TableCell>
              <TableCell className="text-right">{rupiah.format(p.sellPrice)}</TableCell>
              <TableCell className="text-right">{p.stock}</TableCell>
              <TableCell>{p.isActive ? "Aktif" : "Nonaktif"}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Link
                    href={`/products/${p.id}/edit`}
                    className="inline-flex h-8 items-center rounded-md border px-3 text-sm"
                  >
                    Edit
                  </Link>
                  <form action={toggleProductActive.bind(null, p.id)}>
                    <Button type="submit" variant="outline" size="sm">
                      {p.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                  </form>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </main>
  );
}