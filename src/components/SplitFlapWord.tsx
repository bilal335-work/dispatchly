"use client";

import { useEffect, useRef, useState } from "react";

const WORDS = ["assigned", "en route", "on site", "done"] as const;
const FINAL_INDEX = WORDS.length - 1;
const MAX_LENGTH = 8;
const HOLD_MS = 2400;
const SETTLE_HOLD_MS = 7000;
const STAGGER_MS = 35;

type FlapState = {
  wordIndex: number;
  prevWordIndex: number;
  cycle: number;
};

function padWord(word: string): string {
  return word.toUpperCase().padEnd(MAX_LENGTH, " ");
}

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

  const currentChars = padWord(WORDS[state.wordIndex]).split("");
  const prevChars = padWord(WORDS[state.prevWordIndex]).split("");
  const isSettledFinal = state.wordIndex === FINAL_INDEX;

  return (
    <span
      ref={rootRef}
      aria-hidden="true"
      className="inline-flex items-center gap-[0.08em] align-middle"
    >
      {currentChars.map((char, idx) => {
        const shouldFlip =
          !reducedMotion && state.cycle > 0 && char !== prevChars[idx];
        const isLetter = char !== " ";
        const finalAccent = isSettledFinal && isLetter;

        return (
          <span
            key={`${idx}-${char}`}
            style={
              shouldFlip ? { animationDelay: `${idx * STAGGER_MS}ms` } : undefined
            }
            className={`split-flap-tile relative inline-flex h-[1.18em] w-[0.8em] items-center justify-center rounded-[2px] border bg-[#0d2748] text-[0.72em] font-bold uppercase leading-none text-[#edf3f8] select-none ${
              finalAccent
                ? "split-flap-tile-final border-[#d9480f]"
                : "border-[#1c3858]"
            } ${shouldFlip ? "split-flap-flip" : ""}`}
          >
            {isLetter ? char : "\u00A0"}
          </span>
        );
      })}
    </span>
  );
}
