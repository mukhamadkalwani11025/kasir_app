import { getCurrentUser } from "@/lib/auth";
import { db } from "@/src/prisma/db";
import {
  METHOD_LABEL,
  costBySale,
  getItemsForSales,
  getSalesInRange,
  normalizeRange,
} from "@/lib/reports";

const timeFormat = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeStyle: "medium",
  timeZone: "Asia/Jakarta",
});

function csvCell(value: string | number) {
  if (typeof value === "number") return String(value);
  // Cegah teks yang diawali karakter rumus agar tidak dieksekusi Excel
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (user.role !== "admin") return new Response("Forbidden", { status: 403 });

  const url = new URL(request.url);
  const delimiter = url.searchParams.get("delimiter") === "semicolon" ? ";" : ",";
  const { from, to } = normalizeRange(
    url.searchParams.get("from"),
    url.searchParams.get("to"),
  );

  const sales = await getSalesInRange(from, to);
  const items = await getItemsForSales(sales.map((s) => s.id));
  const cogsBySale = costBySale(items);

  const users = await db.orm.public.User.all();
  const userName = new Map(users.map((u) => [u.id, u.name]));

  const header = [
    "Invoice",
    "Waktu (WIB)",
    "Kasir",
    "Metode",
    "Subtotal",
    "Diskon",
    "Pajak",
    "Total",
    "HPP",
    "Laba Kotor",
  ];

  const rows = sales.map((s) => {
    const cogs = cogsBySale.get(s.id) ?? 0;
    return [
      s.invoiceNo,
      timeFormat.format(new Date(s.createdAt)),
      userName.get(s.cashierId) ?? "-",
      METHOD_LABEL[s.paymentMethod] ?? s.paymentMethod,
      s.subtotal,
      s.discount,
      s.tax,
      s.total,
      cogs,
      s.subtotal - s.discount - cogs,
    ];
  });

  // BOM agar Excel membaca UTF-8 dengan benar; pemisah titik koma cocok untuk Excel Indonesia
  const csv =
  "\uFEFF" +
  [header, ...rows].map((row) => row.map(csvCell).join(delimiter)).join("\r\n");
  
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="penjualan_${from}_${to}.csv"`,
    },
  });
}