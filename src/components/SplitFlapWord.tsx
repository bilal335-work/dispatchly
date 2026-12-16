"use client";

import { useEffect, useRef, useState } from "react";

const WORDS = ["assigned", "en route", "on site", "done"] as const;
const FINAL_INDEX = WORDS.length - 1;
const HOLD_MS = 2400;
const SETTLE_HOLD_MS = 7000;

type FlapState = {
  wordIndex: number;
  prevWordIndex: number;
  cycle: number;
};

export function SplitFlapWord() {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const [state, setState] = useState<FlapState>({
    wordIndex: FINAL_INDEX,
    prevWordIndex: FINAL_INDEX,
    cycle: 0,
  });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [inView, setInView] = useState(true);
  const [docVisible, setDocVisible] = useState(true);

  useEffect(() => {
    const media =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    if (media) {
      const updateMotion = () => {
        const reduce = media.matches;
        setReducedMotion(reduce);
        if (reduce) {
          setState({
            wordIndex: FINAL_INDEX,
            prevWordIndex: FINAL_INDEX,
            cycle: 0,
          });
        }
      };
      updateMotion();
      media.addEventListener("change", updateMotion);

      const handleVisibility = () => {
        setDocVisible(!document.hidden);
      };
      handleVisibility();
      document.addEventListener("visibilitychange", handleVisibility);

      let observer: IntersectionObserver | null = null;
      if (rootRef.current && typeof IntersectionObserver === "function") {
        observer = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (entry) {
              setInView(entry.isIntersecting);
            }
          },
          { threshold: 0.1 }
        );
        observer.observe(rootRef.current);
      }

      return () => {
        media.removeEventListener("change", updateMotion);
        document.removeEventListener("visibilitychange", handleVisibility);
        observer?.disconnect();
      };
    }

    return undefined;
  }, []);

  useEffect(() => {
    if (reducedMotion || !inView || !docVisible) return;

    const delay =
      state.wordIndex === FINAL_INDEX
        ? state.cycle === 0
          ? HOLD_MS
          : SETTLE_HOLD_MS
        : HOLD_MS;

    const timer = window.setTimeout(() => {
      setState((prev) => ({
        prevWordIndex: prev.wordIndex,
        wordIndex: (prev.wordIndex + 1) % WORDS.length,
        cycle: prev.cycle + 1,
      }));
    }, delay);

    return () => window.clearTimeout(timer);
  }, [state.wordIndex, state.cycle, reducedMotion, inView, docVisible]);

  const word = WORDS[state.wordIndex];
  const isSettledFinal = state.wordIndex === FINAL_INDEX;
  const shouldFlip = !reducedMotion && state.cycle > 0;

  return (
    <span
      ref={rootRef}
      aria-hidden="true"
      className="inline-block align-baseline"
    >
      <span
        key={`${state.cycle}-${word}`}
        className={`inline-block ${shouldFlip ? "split-flap-flip" : ""}`}
      >
        {word}
        {isSettledFinal ? (
          <span className="text-[#c2410c]">.</span>
        ) : null}
      </span>
    </span>
  );
}
