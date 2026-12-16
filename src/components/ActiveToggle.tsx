"use client";

import { useEffect, useRef, useState } from "react";

export function ActiveToggle({
  checked,
  onToggle,
  ariaLabel,
  disabled = false,
}: {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
  disabled?: boolean;
}) {
  const prevCheckedRef = useRef(checked);
  const [animDir, setAnimDir] = useState<"idle" | "to-on" | "to-off">("idle");

  useEffect(() => {
    if (prevCheckedRef.current === checked) return;
    const nextDir = checked ? "to-on" : "to-off";
    prevCheckedRef.current = checked;
    setAnimDir(nextDir);

    const timer = setTimeout(() => {
      setAnimDir("idle");
    }, 240);

    return () => clearTimeout(timer);
  }, [checked]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onToggle}
      className="inline-flex items-center gap-2 rounded-[2px] px-1 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d9480f] disabled:opacity-50"
    >
      <span
        className={`min-w-[60px] text-right text-[11px] font-semibold uppercase tracking-wider ${
          checked ? "text-[#0d2138]" : "text-[#4d6379]"
        }`}
      >
        {checked ? "Active" : "Inactive"}
      </span>
      <span
        aria-hidden="true"
        className={`toggle-track relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-[3px] ${
          checked ? "bg-[#081a30]" : "bg-[#b4c5d4]"
        }`}
      >
        <span
          className="toggle-knob-slide block h-3.5 w-3.5"
          style={{
            transform: checked ? "translateX(16px)" : "translateX(0px)",
          }}
        >
          <span
            className={`block h-full w-full rounded-full ${
              checked
                ? "bg-[#edf3f8]"
                : "border border-[#7f9ab0] bg-[#f7fafc]"
            } ${animDir !== "idle" ? "toggle-knob-squash" : ""}`}
            style={{
              transformOrigin:
                animDir === "to-on" ? "right center" : "left center",
            }}
          />
        </span>
      </span>
    </button>
  );
}
