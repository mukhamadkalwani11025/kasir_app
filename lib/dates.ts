const TZ = "Asia/Jakarta";

const keyFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ });

// Tanggal (WIB) dari sebuah waktu, formatnya YYYY-MM-DD
export function dayKey(date: Date) {
  return keyFormat.format(date);
}

export function todayJakarta() {
  return dayKey(new Date());
}

// Menambah atau mengurangi hari pada teks tanggal YYYY-MM-DD
export function addDays(dateStr: string, days: number) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function startOfDay(dateStr: string) {
  return new Date(`${dateStr}T00:00:00+07:00`);
}

export function endOfDay(dateStr: string) {
  return new Date(`${dateStr}T23:59:59.999+07:00`);
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Mengembalikan teks tanggal jika valid, kalau tidak memakai nilai cadangan
export function validDate(value: string | undefined | null, fallback: string) {
  if (value && DATE_RE.test(value) && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime())) {
    return value;
  }
  return fallback;
}

// Selisih hari antara dua teks tanggal YYYY-MM-DD
export function daysBetween(from: string, to: string) {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000,
  );
}