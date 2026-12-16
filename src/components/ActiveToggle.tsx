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
    }, 260);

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
      className="inline-flex items-center gap-2 rounded-[2px] px-1 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d94f16] disabled:opacity-50"
    >
      <span
        className={`font-mono-num min-w-[58px] text-right text-[11px] font-semibold uppercase tracking-wider ${
          checked ? "text-[#1a222c]" : "text-[#5a6572]"
        }`}
      >
        {checked ? "Active" : "Inactive"}
      </span>
      <span
        aria-hidden="true"
        className={`toggle-track relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-[3px] ${
          checked ? "bg-[#161d25]" : "bg-[#d6dbe0]"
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
                ? "bg-[#eef1f4]"
                : "border border-[#aeb6c0] bg-[#ffffff]"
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
