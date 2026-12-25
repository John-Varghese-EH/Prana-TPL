"use client";

import { useId } from "react";

interface PranaLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
}

const SIZE_MAP = {
  sm: 28,
  md: 32,
  lg: 44,
} as const;

export function PranaLogo({
  variant = "light",
  size = "md",
  showWordmark = true,
}: PranaLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `prana-crimson-${uid}`;
  const rimId = `prana-rim-${uid}`;
  const maskId = `prana-mask-${uid}`;
  const px = SIZE_MAP[size];
  const dark = variant === "dark";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={px}
        height={px}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id={gradId}
            x1="32"
            y1="2"
            x2="32"
            y2="62"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#E12525" />
            <stop offset="100%" stopColor="#9E1B1B" />
          </linearGradient>
          <linearGradient
            id={rimId}
            x1="32"
            y1="1.5"
            x2="32"
            y2="62.5"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
            <stop offset="32%" stopColor="rgba(255,255,255,0.10)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.18)" />
          </linearGradient>
          <mask id={maskId}>
            <rect width="64" height="64" fill="black" />
            <rect x="24.5" y="12.5" width="15" height="39" rx="4.2" fill="white" />
            <rect x="12.5" y="24.5" width="39" height="15" rx="4.2" fill="white" />
            <path
              d="M11 32H22.2L26.2 22.8L31.4 40.6L35.8 27.6L38.6 32H53"
              stroke="black"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </mask>
        </defs>

        <path
          d="M32 1.5C49.6 1.5 55.6 1.5 59.05 4.95C62.5 8.4 62.5 14.4 62.5 32C62.5 49.6 62.5 55.6 59.05 59.05C55.6 62.5 49.6 62.5 32 62.5C14.4 62.5 8.4 62.5 4.95 59.05C1.5 55.6 1.5 49.6 1.5 32C1.5 14.4 1.5 8.4 4.95 4.95C8.4 1.5 14.4 1.5 32 1.5Z"
          fill={`url(#${gradId})`}
          stroke={`url(#${rimId})`}
          strokeWidth="1"
        />
        <rect width="64" height="64" fill="#FFFFFF" mask={`url(#${maskId})`} />
      </svg>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className="text-[14px] font-semibold tracking-[-0.03em]"
            style={{ color: dark ? "#FAFAFA" : "#09090B" }}
          >
            Prana
            <span
              className="font-normal tracking-[-0.02em]"
              style={{ color: dark ? "#A1A1AA" : "#71717A" }}
            >
              TPL
            </span>
          </span>
          <span
            className="font-mono-data mt-0.5 text-[9.5px] font-medium uppercase tracking-[0.08em]"
            style={{ color: dark ? "#D4D4D8" : "#52525B" }}
          >
            EMS Dispatch
          </span>
        </span>
      )}
    </span>
  );
}
