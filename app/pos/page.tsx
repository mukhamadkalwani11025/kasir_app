import { requireRole } from "@/lib/auth";
import { db } from "@/src/prisma/db";
import PosClient from "./pos-client";

export default async function PosPage() {
  await requireRole(["admin", "cashier"]);

  const products = await db.orm.public.Product
    .where({ isActive: true })
    .orderBy((p) => p.name.asc())
    .all();
  const categories = await db.orm.public.Category.orderBy((c) => c.name.asc()).all();

  return (
    <PosClient
      products={products.map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        price: p.sellPrice,
        stock: p.stock,
        categoryId: p.categoryId,
      }))}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}