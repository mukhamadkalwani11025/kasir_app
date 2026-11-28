import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md space-y-4 p-6 text-center">
      <h1 className="text-xl font-bold">Halaman tidak ditemukan</h1>
      <p className="text-sm text-muted-foreground">
        Alamat yang Anda buka tidak ada, atau Anda tidak berhak mengaksesnya.
      </p>
      <Link
        href="/dashboard"
        className="inline-flex h-9 items-center rounded-md border px-4 text-sm"
      >
        Ke Dashboard
      </Link>
    </main>
  );
}