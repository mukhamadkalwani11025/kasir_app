import { requireUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { changeOwnPassword } from "./actions";

export const metadata = { title: "Account" };

const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  cashier: "Kasir",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const user = await requireUser();
  const { error, success } = await searchParams;

  return (
    <main className="mx-auto max-w-lg space-y-6 p-4 sm:p-6">
      <h1 className="text-2xl font-bold">Akun Saya</h1>

      {error && (
        <p className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}
      {success && (
        <p className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-700">{success}</p>
      )}

      <div className="space-y-1 rounded-lg border p-4 text-sm">
        <div>
          <span className="text-muted-foreground">Nama: </span>
          {user.name}
        </div>
        <div>
          <span className="text-muted-foreground">Email: </span>
          {user.email}
        </div>
        <div>
          <span className="text-muted-foreground">Peran: </span>
          {ROLE_LABEL[user.role] ?? user.role}
        </div>
      </div>

      <form action={changeOwnPassword} className="space-y-4 rounded-lg border p-4">
        <h2 className="font-semibold">Ganti Password</h2>

        <div className="space-y-1">
          <label htmlFor="currentPassword" className="text-sm font-medium">Password lama</label>
          <Input
            id="currentPassword"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="newPassword" className="text-sm font-medium">Password baru</label>
          <Input
            id="newPassword"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="confirmPassword" className="text-sm font-medium">Ulangi password baru</label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Minimal 8 karakter. Gunakan kombinasi huruf dan angka yang tidak dipakai di tempat lain.
        </p>

        <Button type="submit">Simpan Password Baru</Button>
      </form>
    </main>
  );
}