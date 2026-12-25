"use client";

import type { CSSProperties } from "react";
import { GlassSegmented } from "@/components/controls/switch-engine/glass-segmented";
import "@/components/controls/switch-engine/glass.css";
import "@/components/controls/switch-engine/glass-segmented.css";
import { useTheme } from "@/components/controls/ThemeProvider";

export interface GlassSegmentedOptionItem {
  value: string;
  label: string;
}

interface GlassSegmentedControlProps {
  options: ReadonlyArray<GlassSegmentedOptionItem>;
  value: string;
  onChange: (value: string) => void;
  variant?: "light" | "dark";
  height?: number;
  ariaLabel: string;
}

export function GlassSegmentedControl({
  options,
  value,
  onChange,
  variant,
  height = 38,
  ariaLabel,
}: GlassSegmentedControlProps) {
  const { resolvedTheme } = useTheme();
  const effectiveTheme = variant ?? resolvedTheme;

  const style = {
    "--glass-accent": "#2563eb",
    "--glass-accent-fill": "#2563eb",
  } as CSSProperties;

  return (
    <div style={style} aria-label={ariaLabel} className="inline-flex">
      <GlassSegmented
        options={options.map((o) => ({ value: o.value, label: o.label }))}
        value={value}
        onValueChange={(next) => onChange(String(next))}
        theme={effectiveTheme}
        height={height}
      />
    </div>
  );
}
