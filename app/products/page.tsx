import Link from "next/link";
import { db } from "@/src/prisma/db";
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
  const products = await db.orm.public.Product.orderBy((p) => p.name.asc()).all();
  const categories = await db.orm.public.Category.all();
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <main className="mx-auto max-w-4xl p-6">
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
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((p) => (
            <TableRow key={p.id}>
              <TableCell>{p.sku}</TableCell>
              <TableCell>{p.name}</TableCell>
              <TableCell>{categoryName.get(p.categoryId)}</TableCell>
              <TableCell className="text-right">{rupiah.format(p.sellPrice)}</TableCell>
              <TableCell className="text-right">{p.stock}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </main>
  );
}