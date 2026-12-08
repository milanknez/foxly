import React from "react";

interface FoxlyLogoProps {
  className?: string;
  iconOnly?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "dark" | "light";
}

export function FoxIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="foxlyFur" x1="32" y1="6" x2="32" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffa24a" />
          <stop offset="1" stopColor="#f2591d" />
        </linearGradient>
      </defs>

      {/* Uši */}
      <path d="M9 5.5 L30 12 L21.5 31 Z" fill="url(#foxlyFur)" />
      <path d="M55 5.5 L34 12 L42.5 31 Z" fill="url(#foxlyFur)" />
      {/* Vnitřek uší */}
      <path d="M14.6 10.6 L26.8 14.6 L21.6 25.6 Z" fill="#ffd9b8" />
      <path d="M49.4 10.6 L37.2 14.6 L42.4 25.6 Z" fill="#ffd9b8" />

      {/* Hlava */}
      <path
        d="M32 13 C41.5 13 49.5 18 52 25 C50.5 39 42 51.5 32 57 C22 51.5 13.5 39 12 25 C14.5 18 22.5 13 32 13 Z"
        fill="url(#foxlyFur)"
      />

      {/* Světlá tlama */}
      <path
        d="M32 32.5 C37.5 32.5 42 34.5 44 39.5 C45.5 45.5 40.5 53.5 32 57.5 C23.5 53.5 18.5 45.5 20 39.5 C22 34.5 26.5 32.5 32 32.5 Z"
        fill="#fff4e6"
      />

      {/* Oči */}
      <ellipse cx="24.3" cy="30.4" rx="2.7" ry="3.3" fill="#2a1608" />
      <ellipse cx="39.7" cy="30.4" rx="2.7" ry="3.3" fill="#2a1608" />
      <circle cx="23.5" cy="29.2" r="0.9" fill="#ffffff" />
      <circle cx="38.9" cy="29.2" r="0.9" fill="#ffffff" />

      {/* Čumáček */}
      <path
        d="M32 37.6 C34.6 37.6 36.2 39 35.2 40.7 C34.2 42.4 33 43 32 43 C31 43 29.8 42.4 28.8 40.7 C27.8 39 29.4 37.6 32 37.6 Z"
        fill="#2a1608"
      />

      {/* Pusa */}
      <path d="M32 43 C32 45.4 29.4 46.2 27.6 44.9" stroke="#2a1608" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M32 43 C32 45.4 34.6 46.2 36.4 44.9" stroke="#2a1608" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export default function FoxlyLogo({
  className = "",
  iconOnly = false,
  size = "md",
  variant = "dark",
}: FoxlyLogoProps) {
  const sizeClasses = {
    sm: "h-7 gap-2 text-base",
    md: "h-9 gap-2.5 text-lg",
    lg: "h-11 gap-3 text-2xl",
    xl: "h-14 gap-3.5 text-3xl",
  };

  const iconSizes = {
    sm: "w-6 h-6",
    md: "w-8 h-8",
    lg: "w-9 h-9",
    xl: "w-12 h-12",
  };

  return (
    <div className={`inline-flex items-center font-black tracking-tight select-none ${sizeClasses[size]} ${className}`}>
      <div className="relative shrink-0 flex items-center justify-center p-1 rounded-xl bg-orange-50 border border-orange-100 shadow-xs">
        <FoxIcon className={iconSizes[size]} />
      </div>
      {!iconOnly && (
        <span className={variant === "dark" ? "text-slate-900" : "text-white"}>
          Fox<span className="text-orange-500">ly</span>
        </span>
      )}
    </div>
  );
}
