
"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <select aria-label="Choose theme" disabled>
        <option>Theme</option>
      </select>
    );
  }

  return (
    <select
      aria-label="Choose theme"
      value={theme}
      onChange={(event) => setTheme(event.target.value)}
      className="rounded-md border border-current/20 bg-background px-3 py-2 text-foreground"
    >
      <option value="system">System</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  );
}
