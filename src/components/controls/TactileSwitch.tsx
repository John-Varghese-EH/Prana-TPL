"use client";

import type { CSSProperties } from "react";
import { GlassSwitch } from "@/components/controls/switch-engine/glass-switch";
import "@/components/controls/switch-engine/glass.css";
import "@/components/controls/switch-engine/glass-switch.css";
import { useTheme } from "@/components/controls/ThemeProvider";

interface TactileSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel: string;
  accent?: "amber" | "blue" | "emerald";
  variant?: "light" | "dark";
  disabled?: boolean;
}

const ACCENT_MAP = {
  amber: { fill: "#d97706", focus: "#f59e0b" },
  blue: { fill: "#2563eb", focus: "#3b82f6" },
  emerald: { fill: "#059669", focus: "#10b981" },
} as const;

export function TactileSwitch({
  checked,
  onCheckedChange,
  ariaLabel,
  accent = "emerald",
  variant,
  disabled = false,
}: TactileSwitchProps) {
  const { resolvedTheme } = useTheme();
  const effectiveTheme = variant ?? resolvedTheme;
  const colors = ACCENT_MAP[accent];

  const style = {
    "--glass-accent": colors.focus,
    "--glass-accent-fill": colors.fill,
    "--glass-switch-on": colors.fill,
    "--glass-switch-focus": colors.focus,
  } as CSSProperties;

  return (
    <div style={style} className="inline-flex shrink-0 items-center">
      <GlassSwitch
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-label={ariaLabel}
        theme={effectiveTheme}
        disabled={disabled}
        width={62}
        height={28}
      />
    </div>
  );
}
