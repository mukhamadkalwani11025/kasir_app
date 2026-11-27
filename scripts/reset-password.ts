import bcrypt from "bcryptjs";
import { db } from "../src/prisma/db";

async function main() {
  const [rawEmail, password] = process.argv.slice(2);

  if (!rawEmail || !password) {
    console.log("Cara pakai: npx tsx scripts/reset-password.ts email passwordBaru");
    process.exit(1);
  }
  if (password.length < 8) {
    console.log("Password minimal 8 karakter.");
    process.exit(1);
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.log("DATABASE_URL belum diatur.");
    process.exit(1);
  }
  // Tampilkan host agar terlihat database mana yang sedang diubah (tanpa kredensial)
  console.log(`Database: ${new URL(dbUrl).host}`);

  const email = rawEmail.trim().toLowerCase();
  const user = await db.orm.public.User.where({ email }).first();
  if (!user) {
    console.log("Email tidak ditemukan.");
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);
  await db.orm.public.User.where({ id: user.id }).update({
    password: hash,
    failedLogins: 0,
    lockedUntil: new Date(0), // membuka kunci akun jika sempat terkunci
  });

  console.log(`Password ${email} berhasil diganti.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.close();
  });