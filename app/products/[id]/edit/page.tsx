import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/src/prisma/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateProduct } from "../../actions";

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(["admin"]);
  const { id } = await params;
  const { error } = await searchParams;

  const productId = Number(id);
  if (!Number.isInteger(productId)) notFound();

  const product = await db.orm.public.Product.where({ id: productId }).first();
  if (!product) notFound();

  const categories = await db.orm.public.Category.orderBy((c) => c.name.asc()).all();
  const action = updateProduct.bind(null, product.id);

  return (
    <main className="mx-auto max-w-lg p-6">
      <h1 className="mb-4 text-2xl font-bold">Edit Produk</h1>

      {error && (
        <p className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <form action={action} className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="sku" className="text-sm font-medium">SKU</label>
          <Input id="sku" name="sku" defaultValue={product.sku} required />
        </div>

        <div className="space-y-1">
          <label htmlFor="name" className="text-sm font-medium">Nama Produk</label>
          <Input id="name" name="name" defaultValue={product.name} required />
        </div>

        <div className="space-y-1">
          <label htmlFor="categoryId" className="text-sm font-medium">Kategori</label>
          <select
            id="categoryId"
            name="categoryId"
            required
            defaultValue={product.categoryId}
            className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="costPrice" className="text-sm font-medium">Harga Beli (Rp)</label>
            <Input id="costPrice" name="costPrice" type="number" min={0} defaultValue={product.costPrice} required />
          </div>
          <div className="space-y-1">
            <label htmlFor="sellPrice" className="text-sm font-medium">Harga Jual (Rp)</label>
            <Input id="sellPrice" name="sellPrice" type="number" min={0} defaultValue={product.sellPrice} required />
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Stok saat ini: <strong>{product.stock}</strong> (diubah lewat fitur stok, bukan dari form ini)
        </p>

        <div className="flex gap-2">
          <Button type="submit">Simpan Perubahan</Button>
          <Link href="/products" className="inline-flex h-9 items-center rounded-md border px-4 text-sm">
            Batal
          </Link>
        </div>
      </form>
    </main>
  );
}