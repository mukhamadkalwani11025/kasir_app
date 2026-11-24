"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/src/prisma/db";
import { requireRole } from "@/lib/auth";

function back(kind: "error" | "success", message: string): never {
  redirect(`/users?${kind}=${encodeURIComponent(message)}`);
}

const passwordSchema = z
  .string()
  .min(8, "Password minimal 8 karakter")
  .max(72, "Password maksimal 72 karakter");

const createUserSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80, "Nama maksimal 80 karakter"),
  email: z.string().trim().toLowerCase().email("Email tidak valid"),
  password: passwordSchema,
  role: z.enum(["admin", "cashier"], { error: "Pilih peran pengguna" }),
});

export async function createUser(formData: FormData) {
  await requireRole(["admin"]);

  const parsed = createUserSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) back("error", parsed.error.issues[0].message);

  const { name, email, password, role } = parsed.data;

  const existing = await db.orm.public.User.where({ email }).first();
  if (existing) back("error", "Email sudah terdaftar");

  const hash = await bcrypt.hash(password, 10);
  await db.orm.public.User.create({ name, email, password: hash, role });

  revalidatePath("/users");
  back("success", `Akun ${email} berhasil dibuat`);
}

export async function toggleUserActive(id: number) {
  const admin = await requireRole(["admin"]);

  if (id === admin.id) {
    back("error", "Anda tidak bisa menonaktifkan akun Anda sendiri");
  }

  const user = await db.orm.public.User.where({ id }).first();
  if (!user) back("error", "Pengguna tidak ditemukan");

  await db.orm.public.User.where({ id }).update({ isActive: !user.isActive });

  revalidatePath("/users");
  back("success", `Akun ${user.email} ${user.isActive ? "dinonaktifkan" : "diaktifkan kembali"}`);
}

export async function resetUserPassword(id: number, formData: FormData) {
  await requireRole(["admin"]);

  const parsed = passwordSchema.safeParse(formData.get("password"));
  if (!parsed.success) back("error", parsed.error.issues[0].message);

  const user = await db.orm.public.User.where({ id }).first();
  if (!user) back("error", "Pengguna tidak ditemukan");

  const hash = await bcrypt.hash(parsed.data, 10);
  await db.orm.public.User.where({ id }).update({ password: hash });

  revalidatePath("/users");
  back("success", `Password ${user.email} berhasil diganti`);
}