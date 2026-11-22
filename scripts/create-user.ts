import bcrypt from "bcryptjs";
import { db } from "../src/prisma/db";

async function main() {
  const [name, rawEmail, password, role] = process.argv.slice(2);

  if (!name || !rawEmail || !password || (role !== "admin" && role !== "cashier")) {
    console.log('Cara pakai: npx tsx scripts/create-user.ts "Nama" email password role');
    console.log("role: admin atau cashier");
    process.exit(1);
  }
  if (password.length < 8) {
    console.log("Password minimal 8 karakter.");
    process.exit(1);
  }

  const email = rawEmail.trim().toLowerCase();

  const existing = await db.orm.public.User.where({ email }).first();
  if (existing) {
    console.log("Email sudah terdaftar.");
    return;
  }

  const hash = await bcrypt.hash(password, 10);
  await db.orm.public.User.create({ name, email, password: hash, role });

  console.log(`Akun ${email} (${role}) berhasil dibuat.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.close();
  });