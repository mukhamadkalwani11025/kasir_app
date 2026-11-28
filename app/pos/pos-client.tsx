"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSale } from "./actions";

type ProductItem = {
  id: number;
  sku: string;
  name: string;
  price: number;
  stock: number;
  categoryId: number;
};
type CategoryItem = { id: number; name: string };
type CartLine = { productId: number; name: string; price: number; quantity: number; stock: number };
type Method = "cash" | "qris" | "transfer";
type DiscountType = "amount" | "percent";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export default function PosClient({
  products,
  categories,
  taxRate,
  taxLabel,
  maxDiscountPercent,
}: {
  products: ProductItem[];
  categories: CategoryItem[];
  taxRate: number;
  taxLabel: string;
  maxDiscountPercent: number;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [method, setMethod] = useState<Method>("cash");
  const [paid, setPaid] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("amount");
  const [discountInput, setDiscountInput] = useState("");
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string; saleId?: number } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        (categoryId === null || p.categoryId === categoryId) &&
        (q === "" || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)),
    );
  }, [products, search, categoryId]);

  // Perhitungan untuk tampilan. Angka resmi tetap dihitung ulang di server.
  const subtotal = cart.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const cartCount = cart.reduce((sum, l) => sum + l.quantity, 0);
  const discountValue = Math.max(Number(discountInput) || 0, 0);
  const rawDiscount =
    discountType === "percent"
      ? Math.round((subtotal * discountValue) / 100)
      : Math.round(discountValue);
  const maxDiscount = Math.floor((subtotal * maxDiscountPercent) / 100);
  const discountTooHigh = rawDiscount > maxDiscount;
  const discount = Math.min(rawDiscount, subtotal);
  const tax = Math.round(((subtotal - discount) * taxRate) / 100);
  const total = subtotal - discount + tax;

  const paidNumber = Number(paid) || 0;
  const change = paidNumber - total;
  const canCheckout =
    cart.length > 0 &&
    !isPending &&
    !discountTooHigh &&
    (method !== "cash" || paidNumber >= total);

  function addToCart(p: ProductItem) {
    setMessage(null);
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === p.id);
      if (existing) {
        if (existing.quantity >= p.stock) return prev;
        return prev.map((l) =>
          l.productId === p.id ? { ...l, quantity: l.quantity + 1 } : l,
        );
      }
      if (p.stock < 1) return prev;
      return [
        ...prev,
        { productId: p.id, name: p.name, price: p.price, quantity: 1, stock: p.stock },
      ];
    });
  }

  function changeQty(productId: number, delta: number) {
    setCart((prev) =>
      prev.flatMap((l) => {
        if (l.productId !== productId) return [l];
        const q = l.quantity + delta;
        if (q < 1) return []; // jumlah 0 = hapus dari keranjang
        if (q > l.stock) return [l];
        return [{ ...l, quantity: q }];
      }),
    );
  }

  function clearCart() {
    setCart([]);
    setDiscountInput("");
    setPaid("");
  }

  function checkout() {
    setMessage(null);
    startTransition(async () => {
      const result = await createSale({
        items: cart.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        paymentMethod: method,
        amountPaid: method === "cash" ? paidNumber : total,
        discountType,
        discountValue,
      });

      if (result.ok) {
        setMessage({
          type: "success",
          text: `Transaksi ${result.invoiceNo} berhasil. Total ${rupiah.format(result.total)}, kembalian ${rupiah.format(result.change)}.`,
          saleId: result.saleId,
        });
        clearCart();
        router.refresh(); // muat ulang data produk agar stok terbaru tampil
      } else {
        setMessage({ type: "error", text: result.error });
      }
    });
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-4 p-4 pb-28 sm:p-6 sm:pb-28 md:grid-cols-3 md:pb-6">
      {/* Kiri: daftar produk */}
      <section className="space-y-4 md:col-span-2">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Kasir</h1>
        </div>

        <Input
          placeholder="Cari nama atau SKU produk..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={categoryId === null ? "default" : "outline"}
            onClick={() => setCategoryId(null)}
          >
            Semua
          </Button>
          {categories.map((c) => (
            <Button
              key={c.id}
              type="button"
              size="sm"
              variant={categoryId === c.id ? "default" : "outline"}
              onClick={() => setCategoryId(c.id)}
            >
              {c.name}
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {filtered.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={p.stock < 1}
              onClick={() => addToCart(p)}
              className="min-h-20 rounded-lg border p-3 text-left transition hover:bg-muted active:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              <div className="font-medium">{p.name}</div>
              <div className="text-sm">{rupiah.format(p.price)}</div>
              <div className="text-xs text-muted-foreground">
                {p.stock < 1 ? "Stok habis" : `Stok: ${p.stock}`}
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="col-span-full text-sm text-muted-foreground">Produk tidak ditemukan.</p>
          )}
        </div>
      </section>

      {/* Kanan: keranjang dan pembayaran */}
      <aside
        id="cart"
        className="scroll-mt-4 space-y-4 rounded-lg border p-4 md:sticky md:top-6 md:self-start"
      >
        <h2 className="text-lg font-semibold">Keranjang</h2>

        {message && (
          <div
            className={
              message.type === "error"
                ? "rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700"
                : "rounded border border-green-300 bg-green-50 p-3 text-sm text-green-700"
            }
          >
            <p>{message.text}</p>
            {message.saleId && (
              <Link
                href={`/receipt/${message.saleId}`}
                target="_blank"
                className="mt-2 inline-block font-medium underline"
              >
                Cetak struk
              </Link>
            )}
          </div>
        )}

        {cart.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada barang.</p>
        ) : (
          <ul className="space-y-3">
            {cart.map((l) => (
              <li key={l.productId} className="flex items-center justify-between gap-2 text-sm">
                <div className="flex-1">
                  <div className="font-medium">{l.name}</div>
                  <div className="text-muted-foreground">{rupiah.format(l.price)}</div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    aria-label="Kurangi"
                    className="h-10 w-10 text-lg"
                    onClick={() => changeQty(l.productId, -1)}
                  >
                    -
                  </Button>
                  <span className="w-8 text-center text-base">{l.quantity}</span>
                  <Button
                    type="button"
                    variant="outline"
                    aria-label="Tambah"
                    className="h-10 w-10 text-lg"
                    onClick={() => changeQty(l.productId, 1)}
                  >
                    +
                  </Button>
                </div>
                <div className="w-24 text-right">{rupiah.format(l.price * l.quantity)}</div>
              </li>
            ))}
          </ul>
        )}

        {/* Diskon */}
        <div className="space-y-2 border-t pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">Diskon</span>
            <div className="flex gap-1">
              <Button
                type="button"
                size="sm"
                variant={discountType === "amount" ? "default" : "outline"}
                onClick={() => setDiscountType("amount")}
              >
                Rp
              </Button>
              <Button
                type="button"
                size="sm"
                variant={discountType === "percent" ? "default" : "outline"}
                onClick={() => setDiscountType("percent")}
              >
                %
              </Button>
            </div>
          </div>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            className="h-11"
            placeholder={discountType === "percent" ? "Diskon (%)" : "Diskon (Rp)"}
            value={discountInput}
            onChange={(e) => setDiscountInput(e.target.value)}
          />
          {discountTooHigh && (
            <p className="text-xs text-red-600">
              Diskon melebihi batas ({maxDiscountPercent}% dari subtotal ={" "}
              {rupiah.format(maxDiscount)}).
            </p>
          )}
        </div>

        {/* Ringkasan */}
        <div className="space-y-1 border-t pt-3 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{rupiah.format(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between">
              <span>Diskon</span>
              <span>-{rupiah.format(discount)}</span>
            </div>
          )}
          {taxRate > 0 && (
            <div className="flex justify-between">
              <span>
                {taxLabel} {taxRate}%
              </span>
              <span>{rupiah.format(tax)}</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span>{rupiah.format(total)}</span>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="method" className="text-sm font-medium">Metode Pembayaran</label>
          <select
            id="method"
            value={method}
            onChange={(e) => setMethod(e.target.value as Method)}
            className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
          >
            <option value="cash">Tunai</option>
            <option value="qris">QRIS</option>
            <option value="transfer">Transfer</option>
          </select>
        </div>

        {method === "cash" && (
          <div className="space-y-2">
            <label htmlFor="paid" className="text-sm font-medium">Uang Diterima (Rp)</label>
            <Input
              id="paid"
              type="number"
              inputMode="numeric"
              min={0}
              className="h-11 text-lg"
              value={paid}
              onChange={(e) => setPaid(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-10"
                onClick={() => setPaid(String(total))}
                disabled={total === 0}
              >
                Uang pas
              </Button>
              {[10000, 20000, 50000, 100000].map((nominal) => (
                <Button
                  key={nominal}
                  type="button"
                  variant="outline"
                  className="h-10"
                  onClick={() => setPaid(String(nominal))}
                >
                  {nominal / 1000}rb
                </Button>
              ))}
            </div>
            <div className="flex justify-between text-sm">
              <span>Kembalian</span>
              <span className={change < 0 ? "text-red-600" : ""}>
                {rupiah.format(Math.max(change, 0))}
              </span>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button
            type="button"
            className="h-12 flex-1 text-base"
            disabled={!canCheckout}
            onClick={checkout}
          >
            {isPending ? "Memproses..." : "Bayar"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-12"
            disabled={cart.length === 0 || isPending}
            onClick={clearCart}
          >
            Kosongkan
          </Button>
        </div>
      </aside>

      {/* Bilah bawah: hanya tampil di layar kecil */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-background p-3 md:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div>
            <div className="text-xs text-muted-foreground">{cartCount} barang</div>
            <div className="text-lg font-bold">{rupiah.format(total)}</div>
          </div>
          <Button
            type="button"
            className="h-11 px-6"
            disabled={cart.length === 0}
            onClick={() =>
              document.getElementById("cart")?.scrollIntoView({ behavior: "smooth" })
            }
          >
            Lihat Keranjang
          </Button>
        </div>
      </div>
    </main>
  );
}