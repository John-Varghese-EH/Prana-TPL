"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useTheme } from "@/components/controls/ThemeProvider";
import { LANGUAGE_OPTIONS } from "@/lib/data/i18n";
import type { LanguageCode } from "@/lib/types/domain";

interface LanguagePickerProps {
  value: LanguageCode;
  onChange: (code: LanguageCode) => void;
  variant?: "light" | "dark";
}

export function LanguagePicker({
  value,
  onChange,
  variant,
}: LanguagePickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const dark = (variant ?? resolvedTheme) === "dark";

  const current =
    LANGUAGE_OPTIONS.find((opt) => opt.code === value) ?? LANGUAGE_OPTIONS[0]!;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-block self-start sm:self-auto">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Select language (current: ${current.englishName})`}
        onClick={() => setOpen((v) => !v)}
        className={`prana-press inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium tracking-[-0.01em] ${
          dark
            ? "border-white/15 bg-white/[0.08] text-[#FAFAFA] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-white/[0.12]"
            : "border-black/[0.09] bg-white text-[#09090B] shadow-sm hover:bg-[#FAFAFA]"
        }`}
      >
        <Globe
          className={`h-3.5 w-3.5 ${dark ? "text-[#A1A1AA]" : "text-[#52525B]"}`}
          strokeWidth={1.75}
        />
        <span>{current.nativeLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-200 ${
            open ? "rotate-180" : "rotate-0"
          } ${dark ? "text-[#A1A1AA]" : "text-[#71717A]"}`}
          strokeWidth={1.75}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Triage languages"
          className={`absolute left-0 top-full z-50 mt-2 w-[268px] origin-top-left rounded-2xl border p-1.5 backdrop-blur-2xl sm:left-auto sm:right-0 sm:origin-top-right ${
            dark
              ? "border-white/15 bg-[#151519]/95 shadow-[0_18px_48px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.12)]"
              : "border-black/[0.09] bg-white/95 shadow-[0_18px_48px_rgba(9,9,11,0.16),inset_0_1px_0_rgba(255,255,255,1)]"
          }`}
        >
          <div
            className={`px-2.5 pb-1.5 pt-1 font-mono-data text-[10px] font-semibold uppercase tracking-[0.08em] ${
              dark ? "text-[#71717A]" : "text-[#71717A]"
            }`}
          >
            8 Clinical Languages
          </div>
          <div className="grid grid-cols-2 gap-1">
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = opt.code === value;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.code);
                    setOpen(false);
                  }}
                  className={`prana-press flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors ${
                    active
                      ? dark
                        ? "bg-white/[0.14] text-[#FAFAFA]"
                        : "bg-[#09090B] text-[#FAFAFA]"
                      : dark
                      ? "text-[#D4D4D8] hover:bg-white/[0.07]"
                      : "text-[#09090B] hover:bg-black/[0.045]"
                  }`}
                >
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-xs font-semibold">
                      {opt.nativeLabel}
                    </span>
                    <span
                      className={`block truncate text-[10px] ${
                        active
                          ? "text-[#A1A1AA]"
                          : dark
                          ? "text-[#71717A]"
                          : "text-[#71717A]"
                      }`}
                    >
                      {opt.englishName}
                    </span>
                  </span>
                  {active && (
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${
                        dark ? "text-[#34D399]" : "text-[#34D399]"
                      }`}
                      strokeWidth={2.25}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
