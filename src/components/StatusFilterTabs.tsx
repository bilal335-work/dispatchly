"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

export interface StatusFilterOption {
  value: string;
  label: string;
  count: number;
}

interface PillRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface PillState extends PillRect {
  duration: number;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function StatusFilterTabs({
  options,
  value,
  onChange,
}: {
  options: StatusFilterOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevValueRef = useRef<string>(value);
  const prevRectRef = useRef<PillRect | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pill, setPill] = useState<PillState | null>(null);

  function measureButton(targetValue: string): PillRect | null {
    const container = containerRef.current;
    const button = buttonRefs.current.get(targetValue);
    if (!container || !button) return null;
    const containerRect = container.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    return {
      left: buttonRect.left - containerRect.left,
      top: buttonRect.top - containerRect.top,
      width: buttonRect.width,
      height: buttonRect.height,
    };
  }

  useLayoutEffect(() => {
    const nextRect = measureButton(value);
    if (!nextRect) return;

    const prevValue = prevValueRef.current;
    const prevRect = prevRectRef.current;

    if (!prevRect) {
      prevValueRef.current = value;
      prevRectRef.current = nextRect;
      setPill({ ...nextRect, duration: 0 });
      return;
    }

    if (prevValue === value) {
      if (!timerRef.current) {
        prevRectRef.current = nextRect;
        setPill({ ...nextRect, duration: 0 });
      }
      return;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    prevValueRef.current = value;

    if (prefersReducedMotion()) {
      prevRectRef.current = nextRect;
      setPill({ ...nextRect, duration: 0 });
      return;
    }

    // Start from the pill's live rect if a previous glide was interrupted.
    let startRect = prevRect;
    const container = containerRef.current;
    const pillEl = pillRef.current;
    if (container && pillEl) {
      const containerRect = container.getBoundingClientRect();
      const pillRect = pillEl.getBoundingClientRect();
      if (pillRect.width > 0 && pillRect.height > 0) {
        startRect = {
          left: pillRect.left - containerRect.left,
          top: pillRect.top - containerRect.top,
          width: pillRect.width,
          height: pillRect.height,
        };
      }
    }

    const sameRow = Math.abs(nextRect.top - startRect.top) < 4;
    if (!sameRow) {
      prevRectRef.current = nextRect;
      setPill({ ...nextRect, duration: 180 });
      return;
    }

    // Two-phase glide: expand across both buttons first, then settle on target.
    const spanLeft = Math.min(startRect.left, nextRect.left);
    const spanRight = Math.max(
      startRect.left + startRect.width,
      nextRect.left + nextRect.width
    );
    setPill({
      left: spanLeft,
      top: nextRect.top,
      width: spanRight - spanLeft,
      height: nextRect.height,
      duration: 140,
    });

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const settled = measureButton(value) ?? nextRect;
      prevRectRef.current = settled;
      setPill({ ...settled, duration: 180 });
    }, 140);
  }, [value, options]);

  useEffect(() => {
    function syncPill() {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const rect = measureButton(prevValueRef.current);
      if (!rect) return;
      prevRectRef.current = rect;
      setPill({ ...rect, duration: 0 });
    }

    const container = containerRef.current;
    let observer: ResizeObserver | null = null;
    if (container && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(syncPill);
      observer.observe(container);
    }
    window.addEventListener("resize", syncPill);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", syncPill);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label="Filter jobs by status"
      className="relative flex flex-wrap items-center gap-1"
    >
      {pill ? (
        <span
          ref={pillRef}
          aria-hidden="true"
          className="status-pill-glide pointer-events-none absolute top-0 left-0 z-0 rounded-[2px] border-b-2 border-b-[#d9480f] bg-[#081a30]"
          style={{
            left: `${pill.left}px`,
            top: `${pill.top}px`,
            width: `${pill.width}px`,
            height: `${pill.height}px`,
            transitionDuration: `${pill.duration}ms`,
          }}
        />
      ) : null}

      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              if (el) {
                buttonRefs.current.set(option.value, el);
              } else {
                buttonRefs.current.delete(option.value);
              }
            }}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`relative z-10 inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d9480f] ${
              active
                ? `border-[#081a30] text-[#edf3f8] ${pill ? "bg-transparent" : "border-b-2 border-b-[#d9480f] bg-[#081a30]"}`
                : "border-[#b4c5d4] bg-[#f7fafc] text-[#4d6379] hover:border-[#7f9ab0] hover:text-[#0d2138]"
            }`}
          >
            <span className="font-cond text-[12px] font-bold uppercase tracking-wider">
              {option.label}
            </span>
            <span
              className={`font-mono-num text-[11px] font-semibold ${
                active ? "text-[#9db4ca]" : "text-[#4d6379]"
              }`}
            >
              {option.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
