import { db } from "../src/prisma/db";

async function main() {
  const existing = await db.orm.public.Category.all();
  if (existing.length > 0) {
    console.log("Data sudah ada, seed dilewati.");
    return;
  }

  const makanan = await db.orm.public.Category.create({ name: "Makanan" });
  const minuman = await db.orm.public.Category.create({ name: "Minuman" });
  const snack = await db.orm.public.Category.create({ name: "Snack" });

  const products = [
    { sku: "MKN-001", name: "Nasi Goreng", costPrice: 10000, sellPrice: 15000, stock: 50, categoryId: makanan.id },
    { sku: "MKN-002", name: "Mie Goreng", costPrice: 9000, sellPrice: 14000, stock: 40, categoryId: makanan.id },
    { sku: "MNM-001", name: "Es Teh Manis", costPrice: 2000, sellPrice: 5000, stock: 100, categoryId: minuman.id },
    { sku: "MNM-002", name: "Kopi Hitam", costPrice: 3000, sellPrice: 7000, stock: 80, categoryId: minuman.id },
    { sku: "MNM-003", name: "Air Mineral", costPrice: 2500, sellPrice: 4000, stock: 120, categoryId: minuman.id },
    { sku: "SNK-001", name: "Keripik Kentang", costPrice: 6000, sellPrice: 9000, stock: 30, categoryId: snack.id },
    { sku: "SNK-002", name: "Roti Cokelat", costPrice: 4000, sellPrice: 6500, stock: 25, categoryId: snack.id },
  ];

  for (const p of products) {
    await db.orm.public.Product.create(p);
  }

  console.log("Seed selesai: 3 kategori dan 7 produk dibuat.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.close();
  });