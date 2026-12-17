"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

const accents = {
  teal: { accent: "#0f8b8d", strong: "#0f6f72" },
  violet: { accent: "#7c3aed", strong: "#5b21b6" },
  emerald: { accent: "#10b981", strong: "#047857" }
};

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [accent, setAccent] = useState<keyof typeof accents>("teal");

  useEffect(() => {
    const stored = window.localStorage.getItem("totalrei-theme");
    const storedAccent = window.localStorage.getItem("totalrei-accent") as keyof typeof accents | null;
    const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const next = stored === "dark" || stored === "light" ? stored : preferred;
    const nextAccent = storedAccent && accents[storedAccent] ? storedAccent : "teal";
    setTheme(next);
    setAccent(nextAccent);
    document.documentElement.dataset.theme = next;
    applyAccent(nextAccent);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("totalrei-theme", next);
  }

  function chooseAccent(next: keyof typeof accents) {
    setAccent(next);
    applyAccent(next);
    window.localStorage.setItem("totalrei-accent", next);
  }

  const Icon = theme === "dark" ? Sun : Moon;

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggle}
        className="focus-ring ghost-button inline-flex h-9 w-9 items-center justify-center"
        aria-label="Toggle color theme"
        title="Toggle color theme"
      >
        <Icon size={16} aria-hidden />
      </button>
      <div className="hidden items-center gap-1 lg:flex" aria-label="Accent color">
        {Object.entries(accents).map(([key, value]) => (
          <button
            key={key}
            type="button"
            onClick={() => chooseAccent(key as keyof typeof accents)}
            className="focus-ring h-4 w-4 rounded-full ring-2 ring-offset-1 ring-offset-transparent"
            style={{
              background: value.accent,
              borderColor: value.strong,
              boxShadow: accent === key ? `0 0 0 2px ${value.strong}` : undefined
            }}
            aria-label={`${key} accent`}
            title={`${key} accent`}
          />
        ))}
      </div>
    </div>
  );
}

function applyAccent(name: keyof typeof accents) {
  const root = document.documentElement;
  root.style.setProperty("--accent", accents[name].accent);
  root.style.setProperty("--accent-strong", accents[name].strong);
}
