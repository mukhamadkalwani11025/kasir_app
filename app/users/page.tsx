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
import { createUser, resetUserPassword, toggleUserActive } from "./actions";

const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  cashier: "Kasir",
};

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const me = await requireRole(["admin"]);
  const { error, success } = await searchParams;

  const users = await db.orm.public.User.orderBy((u) => u.name.asc()).all();

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Manajemen Pengguna</h1>
        <Link href="/dashboard" className="text-sm underline">← Dashboard</Link>
      </div>

      {error && (
        <p className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}
      {success && (
        <p className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-700">{success}</p>
      )}

      <form action={createUser} className="space-y-3 rounded-lg border p-4">
        <h2 className="font-semibold">Tambah Akun</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Input name="name" placeholder="Nama lengkap" required />
          <Input name="email" type="email" placeholder="Email" autoComplete="off" required />
          <Input
            name="password"
            type="password"
            placeholder="Password (minimal 8 karakter)"
            autoComplete="new-password"
            required
          />
          <select
            name="role"
            required
            defaultValue="cashier"
            className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
          >
            <option value="cashier">Kasir</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <Button type="submit">Buat Akun</Button>
      </form>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nama</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Peran</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id} className={u.isActive ? "" : "opacity-50"}>
              <TableCell>
                {u.name}
                {u.id === me.id && <span className="text-xs text-muted-foreground"> (Anda)</span>}
              </TableCell>
              <TableCell>{u.email}</TableCell>
              <TableCell>{ROLE_LABEL[u.role] ?? u.role}</TableCell>
              <TableCell>{u.isActive ? "Aktif" : "Nonaktif"}</TableCell>
              <TableCell>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <form action={resetUserPassword.bind(null, u.id)} className="flex gap-2">
                    <Input
                      name="password"
                      type="password"
                      placeholder="Password baru"
                      autoComplete="new-password"
                      className="w-40"
                      required
                    />
                    <Button type="submit" size="sm" variant="outline">Ganti</Button>
                  </form>
                  {u.id !== me.id && (
                    <form action={toggleUserActive.bind(null, u.id)}>
                      <Button type="submit" size="sm" variant="outline">
                        {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </Button>
                    </form>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </main>
  );
}