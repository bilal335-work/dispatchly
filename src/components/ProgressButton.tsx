"use client";

import { useEffect, useRef, useState } from "react";

type FillPhase = "idle" | "filling" | "completing" | "fading";

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function ProgressButton({
  busy,
  children,
  className = "",
  fillClassName = "",
  type = "button",
  disabled = false,
  onClick,
  ariaLabel,
  "aria-describedby": ariaDescribedBy,
}: {
  busy: boolean;
  children: React.ReactNode;
  className?: string;
  fillClassName?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  ariaLabel?: string;
  "aria-describedby"?: string;
}) {
  const [phase, setPhase] = useState<FillPhase>("idle");
  const prevBusyRef = useRef(false);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearTimers() {
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }

  useEffect(() => {
    clearTimers();

    if (busy) {
      prevBusyRef.current = true;
      setPhase("filling");
      return;
    }

    if (prevBusyRef.current) {
      prevBusyRef.current = false;
      if (prefersReducedMotion()) {
        setPhase("idle");
        return;
      }
      setPhase("completing");
      fadeTimerRef.current = setTimeout(() => {
        setPhase("fading");
      }, 150);
      resetTimerRef.current = setTimeout(() => {
        setPhase("idle");
      }, 300);
    }

    return clearTimers;
  }, [busy]);

  useEffect(() => clearTimers, []);

  const fillStyle: React.CSSProperties =
    phase === "filling"
      ? {
          transform: "scaleX(0.88)",
          opacity: 1,
          transitionProperty: "transform, opacity",
          transitionDuration: "1200ms, 100ms",
          transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1), linear",
        }
      : phase === "completing"
        ? {
            transform: "scaleX(1)",
            opacity: 1,
            transitionProperty: "transform",
            transitionDuration: "150ms",
            transitionTimingFunction: "ease-out",
          }
        : phase === "fading"
          ? {
              transform: "scaleX(1)",
              opacity: 0,
              transitionProperty: "opacity",
              transitionDuration: "150ms",
              transitionTimingFunction: "ease-out",
            }
          : {
              transform: "scaleX(0)",
              opacity: 0,
              transitionProperty: "none",
            };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      aria-busy={busy ? true : undefined}
      className={`relative overflow-hidden ${className}`}
    >
      <span
        aria-hidden="true"
        className={`progress-button-fill pointer-events-none absolute inset-0 origin-left ${fillClassName}`}
        style={fillStyle}
      />
      <span
        className={`relative z-10 ${phase !== "idle" ? "text-[#182a3d]" : ""}`}
      >
        {children}
      </span>
    </button>
  );
}
