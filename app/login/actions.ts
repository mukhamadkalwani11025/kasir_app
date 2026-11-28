"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/src/prisma/db";
import { createSession, deleteSession } from "@/lib/session";
import { LOCK_MINUTES, MAX_LOGIN_ATTEMPTS as MAX_ATTEMPTS } from "@/lib/config";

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

  // Akun sedang terkunci: tolak, bahkan jika password benar
  if (user?.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    const minutes = Math.ceil((new Date(user.lockedUntil).getTime() - Date.now()) / 60000);
    backWithError(`Terlalu banyak percobaan gagal. Coba lagi dalam ${minutes} menit.`);
  }

  const passwordOk = user ? await bcrypt.compare(parsed.data.password, user.password) : false;

  if (!user || !user.isActive || !passwordOk) {
    if (user) {
      const failed = user.failedLogins + 1;
      const shouldLock = failed >= MAX_ATTEMPTS;

      await db.orm.public.User.where({ id: user.id }).update({
        failedLogins: shouldLock ? 0 : failed,
        lockedUntil: shouldLock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : undefined,
      });

      if (shouldLock) {
        backWithError(
          `Terlalu banyak percobaan gagal. Akun dikunci selama ${LOCK_MINUTES} menit.`,
        );
      }
    }

    // Pesan sengaja sama untuk email salah maupun password salah
    backWithError("Email atau password salah");
  }

  // Login berhasil: hitungan gagal dikembalikan ke 0
  if (user.failedLogins > 0) {
    await db.orm.public.User.where({ id: user.id }).update({ failedLogins: 0 });
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}