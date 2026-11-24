import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import NavLinks from "./nav-links";

export default async function AppNav() {
  const user = await getCurrentUser();
  if (!user) return null;

  const links = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/pos", label: "Kasir" },
    { href: "/transactions", label: "Transaksi" },
  ];

  if (user.role === "admin") {
    links.push(
      { href: "/products", label: "Produk" },
      { href: "/categories", label: "Kategori" },
      { href: "/stock", label: "Stok" },
      { href: "/reports", label: "Laporan" },
      { href: "/users", label: "Pengguna" },
    );
  }

  return (
    <header className="border-b print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-6 py-3">
        <nav className="flex flex-1 flex-wrap items-center gap-1">
          <NavLinks links={links} />
        </nav>
        <span className="text-sm text-muted-foreground">{user.name}</span>
        <form action={logout}>
          <Button type="submit" size="sm" variant="outline">Keluar</Button>
        </form>
      </div>
    </header>
  );
}