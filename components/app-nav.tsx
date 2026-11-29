import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import NavLinks from "./nav-links";
import ThemeToggle from "./theme-toggle";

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
      { href: "/settings", label: "Pengaturan" },
    );
  }

  return (
    <header className="border-b print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2 sm:px-6 md:flex-row md:items-center md:gap-4">
        <nav className="order-2 flex gap-1 overflow-x-auto pb-1 md:order-1 md:flex-1 md:pb-0">
          <NavLinks links={links} />
        </nav>
        <div className="order-1 flex items-center gap-2 md:order-2 md:justify-end">
          <Link
            href="/account"
            className="min-w-0 flex-1 truncate text-sm text-muted-foreground underline-offset-4 hover:underline md:flex-none"
          >
            {user.name}
          </Link>
          <ThemeToggle />
          <form action={logout}>
            <Button type="submit" size="sm" variant="outline">Keluar</Button>
          </form>
        </div>
      </div>
    </header>
  );
}