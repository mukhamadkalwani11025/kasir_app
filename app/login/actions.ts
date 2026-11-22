"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/src/prisma/db";
import { createSession, deleteSession } from "@/lib/session";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

function backWithError(message: string): never {
  redirect(`/login?error=${encodeURIComponent(message)}`);
}

export async function login(formData: FormData) {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    backWithError(parsed.error.issues[0].message);
  }

  const user = await db.orm.public.User.where({ email: parsed.data.email }).first();
  const passwordOk = user ? await bcrypt.compare(parsed.data.password, user.password) : false;

  // Pesan sengaja sama untuk email salah maupun password salah
  if (!user || !user.isActive || !passwordOk) {
    backWithError("Email atau password salah");
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}