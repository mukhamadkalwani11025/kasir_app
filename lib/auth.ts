import "server-only";
import { redirect } from "next/navigation";
import { db } from "@/src/prisma/db";
import { getSession } from "./session";

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  const user = await db.orm.public.User.where({ id: session.userId }).first();
  if (!user || !user.isActive) return null;

  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(roles: Array<"admin" | "cashier">) {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard");
  return user;
}