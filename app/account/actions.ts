"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/src/prisma/db";
import { requireUser } from "@/lib/auth";
import { deleteSession } from "@/lib/session";
import { LOCK_MINUTES, MAX_LOGIN_ATTEMPTS } from "@/lib/config";

function back(kind: "error" | "success", message: string): never {
  redirect(`/account?${kind}=${encodeURIComponent(message)}`);
}

const newPasswordSchema = z
  .string()
  .min(8, "Password baru minimal 8 karakter")
  .max(72, "Password baru maksimal 72 karakter");

export async function changeOwnPassword(formData: FormData) {
  const user = await requireUser();

  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (!current) back("error", "Password lama wajib diisi");

  const parsedNew = newPasswordSchema.safeParse(next);
  if (!parsedNew.success) back("error", parsedNew.error.issues[0].message);
  if (next !== confirm) back("error", "Konfirmasi password baru tidak sama");
  if (next === current) back("error", "Password baru tidak boleh sama dengan password lama");

  const currentOk = await bcrypt.compare(current, user.password);

  if (!currentOk) {
    // Salah password lama dihitung sebagai percobaan gagal
    const failed = user.failedLogins + 1;
    const shouldLock = failed >= MAX_LOGIN_ATTEMPTS;

    await db.orm.public.User.where({ id: user.id }).update({
      failedLogins: shouldLock ? 0 : failed,
      lockedUntil: shouldLock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : undefined,
    });

    if (shouldLock) {
      await deleteSession();
      redirect(
        `/login?error=${encodeURIComponent(
          `Terlalu banyak percobaan gagal. Akun dikunci selama ${LOCK_MINUTES} menit.`,
        )}`,
      );
    }

    back("error", "Password lama salah");
  }

  const hash = await bcrypt.hash(next, 10);
  await db.orm.public.User.where({ id: user.id }).update({
    password: hash,
    failedLogins: 0,
  });

  back("success", "Password berhasil diganti");
}