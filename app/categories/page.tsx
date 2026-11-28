import ConfirmButton from "@/components/confirm-button";
import { requireRole } from "@/lib/auth";
import { db } from "@/src/prisma/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createCategory, updateCategory, deleteCategory } from "./actions";

export const metadata = { title: "Kategori" };

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(["admin"]);
  const { error } = await searchParams;
  const categories = await db.orm.public.Category.orderBy((c) => c.name.asc()).all();

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-4 text-2xl font-bold">Kategori</h1>
      {error && (
        <p className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <form action={createCategory} className="mb-6 flex gap-2">
        <Input name="name" placeholder="Nama kategori baru" required />
        <Button type="submit">Tambah</Button>
      </form>

      <div className="space-y-2">
        {categories.map((c) => (
          <div key={c.id} className="flex items-center gap-2">
            <form action={updateCategory.bind(null, c.id)} className="flex flex-1 gap-2">
              <Input name="name" defaultValue={c.name} required />
              <Button type="submit" variant="outline">Simpan</Button>
            </form>
            <form action={deleteCategory.bind(null, c.id)}>
              <ConfirmButton
                type="submit"
                variant="outline"
                message={`Hapus kategori "${c.name}"?`}
              >
                Hapus
              </ConfirmButton>
            </form>
          </div>
        ))}
        {categories.length === 0 && (
          <p className="text-sm text-muted-foreground">Belum ada kategori.</p>
        )}
      </div>
    </main>
  );
}