import { requireRole } from "@/lib/auth";
import { getStoreInfo } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveStoreSettings } from "./actions";

export const metadata = { title: "Pengaturan" };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole(["admin"]);
  const { error, success } = await searchParams;
  const store = await getStoreInfo();

  return (
    <main className="mx-auto max-w-lg space-y-6 p-4 sm:p-6">
      <h1 className="text-2xl font-bold">Pengaturan Toko</h1>

      {error && (
        <p className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}
      {success && (
        <p className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-700">{success}</p>
      )}

      <form action={saveStoreSettings} className="space-y-4 rounded-lg border p-4">
        <div className="space-y-1">
          <label htmlFor="name" className="text-sm font-medium">Nama toko</label>
          <Input id="name" name="name" defaultValue={store.name} maxLength={60} required />
        </div>

        <div className="space-y-1">
          <label htmlFor="address" className="text-sm font-medium">Alamat</label>
          <textarea
            id="address"
            name="address"
            rows={3}
            maxLength={200}
            defaultValue={store.address}
            className="w-full rounded-md border bg-transparent px-3 py-2 text-sm"
          />
          <p className="text-xs text-muted-foreground">
            Boleh lebih dari satu baris. Tampil di bagian atas struk.
          </p>
        </div>

        <Button type="submit">Simpan</Button>
      </form>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">Tampilan di struk (data tersimpan)</h2>
        <div className="rounded-lg border p-4 text-center font-mono text-sm">
          <div className="text-base font-bold">{store.name}</div>
          <div className="whitespace-pre-line">{store.address}</div>
        </div>
      </section>
    </main>
  );
}