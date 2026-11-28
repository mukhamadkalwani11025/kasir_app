// Pengaturan toko dan aturan penjualan.
// Ubah nilainya di sini, lalu commit dan deploy ulang.

export const STORE = {
  name: "Toko Saya",
  address: "Alamat toko Anda",
};

// Persentase pajak yang ditambahkan setelah diskon. 0 = tanpa pajak, 11 = 11%.
export const TAX_RATE_PERCENT = 0;
export const TAX_LABEL = "PPN";

// Batas diskon yang boleh diberikan kasir (persen dari subtotal). Admin tidak dibatasi.
export const MAX_CASHIER_DISCOUNT_PERCENT = 20;