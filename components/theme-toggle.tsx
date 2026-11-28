"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const OPTIONS = [
  { value: "light", label: "Terang" },
  { value: "dark", label: "Gelap" },
  { value: "system", label: "Sistem" },
];

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  // Hindari ketidakcocokan tampilan server dan browser saat pertama dimuat
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  if (!mounted) return <div className="h-9 w-24" aria-hidden />;

  return (
    <select
      aria-label="Tema tampilan"
      value={theme ?? "system"}
      onChange={(e) => setTheme(e.target.value)}
      className="h-9 rounded-md border bg-background px-2 text-sm text-foreground"
    >
      {OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}