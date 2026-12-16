"use client";

import { useEffect, useRef, useState } from "react";

export function HoldToConfirmButton({
  onConfirm,
  disabled = false,
  className = "",
  label = "Hold to complete job",
  armedLabel = "Press again to complete",
  holdDurationMs = 650,
}: {
  onConfirm: () => void;
  disabled?: boolean;
  className?: string;
  label?: string;
  armedLabel?: string;
  holdDurationMs?: number;
}) {
  const [holding, setHolding] = useState(false);
  const [armed, setArmed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const armTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confirmedRef = useRef(false);

  function clearHoldTimer() {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }

  function clearArmTimer() {
    if (armTimerRef.current) {
      clearTimeout(armTimerRef.current);
      armTimerRef.current = null;
    }
  }

  useEffect(() => {
    if (disabled) {
      clearHoldTimer();
      clearArmTimer();
      setHolding(false);
      setArmed(false);
    } else if (confirmedRef.current) {
      // Allow retry if the transition request failed and button re-enables.
      confirmedRef.current = false;
      setConfirmed(false);
    }
  }, [disabled]);

  useEffect(() => {
    return () => {
      clearHoldTimer();
      clearArmTimer();
    };
  }, []);

  function triggerConfirmOnce() {
    if (confirmedRef.current) return;
    confirmedRef.current = true;
    setConfirmed(true);
    onConfirm();
  }

  function handlePointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (disabled || confirmedRef.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    clearArmTimer();
    clearHoldTimer();
    setArmed(false);
    setHolding(true);

    holdTimerRef.current = setTimeout(() => {
      holdTimerRef.current = null;
      setHolding(false);
      triggerConfirmOnce();
    }, holdDurationMs);
  }

  function cancelHold() {
    if (!holding) return;
    clearHoldTimer();
    setHolding(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled || confirmedRef.current) return;
    if (e.key !== "Enter" && e.key !== " ") return;

    e.preventDefault();
    if (e.repeat) return;

    if (armed) {
      clearArmTimer();
      setArmed(false);
      triggerConfirmOnce();
    } else {
      setArmed(true);
      clearArmTimer();
      armTimerRef.current = setTimeout(() => {
        armTimerRef.current = null;
        setArmed(false);
      }, 3000);
    }
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={handlePointerDown}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={handleKeyDown}
      className={`relative overflow-hidden rounded-[2px] border bg-[#161d25] px-3 py-1.5 text-xs font-semibold text-[#eef1f4] transition select-none touch-none hover:bg-[#232d39] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d94f16] ${
        armed ? "border-[#d94f16]" : "border-[#161d25]"
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className="hold-confirm-fill pointer-events-none absolute inset-0 origin-left bg-[#d94f16]"
        style={{
          transform: holding || confirmed ? "scaleX(1)" : "scaleX(0)",
          transitionProperty: "transform",
          transitionDuration: holding ? `${holdDurationMs}ms` : "200ms",
          transitionTimingFunction: holding ? "linear" : "ease-out",
        }}
      />
      <span className="relative z-10">{armed ? armedLabel : label}</span>
    </button>
  );
}
