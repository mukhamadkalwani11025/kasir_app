import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { logout } from "../login/actions";

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p>
        Halo, <strong>{user.name}</strong>. Peran Anda: <strong>{user.role}</strong>
      </p>
      <div className="flex gap-3 text-sm underline">
        <Link href="/pos">Buka Kasir</Link>
        <Link href="/transactions">Riwayat Transaksi</Link>
      </div>
      {user.role === "admin" && (
        <div className="flex gap-3 text-sm underline">
          <Link href="/products">Produk</Link>
          <Link href="/categories">Kategori</Link>
          <Link href="/stock">Stok</Link>
        </div>
      )}

      <form action={logout}>
        <Button type="submit" variant="outline">Keluar</Button>
      </form>
    </main>
  );
}