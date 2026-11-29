"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { setSetting } from "@/lib/settings";

function back(kind: "error" | "success", message: string): never {
  redirect(`/settings?${kind}=${encodeURIComponent(message)}`);
}

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama toko wajib diisi")
    .max(60, "Nama toko maksimal 60 karakter"),
  address: z.string().trim().max(200, "Alamat maksimal 200 karakter"),
});

export async function saveStoreSettings(formData: FormData) {
  await requireRole(["admin"]);

  const parsed = schema.safeParse({
    name: formData.get("name") ?? "",
    address: formData.get("address") ?? "",
  });
  if (!parsed.success) back("error", parsed.error.issues[0].message);

  await setSetting("store.name", parsed.data.name);
  await setSetting("store.address", parsed.data.address);

  revalidatePath("/settings");
  back("success", "Pengaturan toko disimpan");
}