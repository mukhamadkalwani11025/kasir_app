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