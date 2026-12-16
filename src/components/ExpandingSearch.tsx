"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

export function ExpandingSearch({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label: string;
}) {
  const [expanded, setExpanded] = useState(() => value.length > 0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const focusTargetRef = useRef<"input" | "trigger" | null>(null);

  const isExpanded = expanded || value.length > 0;

  useEffect(() => {
    if (focusTargetRef.current === "input" && isExpanded) {
      focusTargetRef.current = null;
      inputRef.current?.focus();
    } else if (focusTargetRef.current === "trigger" && !isExpanded) {
      focusTargetRef.current = null;
      triggerRef.current?.focus();
    }
  }, [isExpanded]);

  function handleExpand() {
    focusTargetRef.current = "input";
    setExpanded(true);
  }

  function handleCollapseToTrigger() {
    focusTargetRef.current = "trigger";
    onChange("");
    setExpanded(false);
  }

  function handleContainerBlur(e: React.FocusEvent<HTMLDivElement>) {
    if (containerRef.current?.contains(e.relatedTarget as Node | null)) {
      return;
    }
    if (value.length === 0) {
      setExpanded(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape" && isExpanded) {
      e.preventDefault();
      handleCollapseToTrigger();
    }
  }

  function handleClear() {
    onChange("");
    inputRef.current?.focus();
  }

  return (
    <div
      ref={containerRef}
      onBlur={handleContainerBlur}
      onKeyDown={handleKeyDown}
      className={`expanding-search relative flex h-8 items-center overflow-hidden rounded-[2px] border bg-[#f7fafc] focus-within:border-[#0d2138] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-[#d9480f] ${
        isExpanded
          ? "w-full border-[#0d2138] sm:w-64"
          : "w-8 border-[#b4c5d4] hover:border-[#0d2138]"
      }`}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={isExpanded}
        tabIndex={isExpanded ? -1 : 0}
        aria-hidden={isExpanded}
        onClick={handleExpand}
        className={`flex h-8 w-8 shrink-0 items-center justify-center text-[#4d6379] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#d9480f] ${
          isExpanded ? "pointer-events-none" : "hover:text-[#0d2138]"
        }`}
      >
        <Search className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        tabIndex={isExpanded ? 0 : -1}
        aria-hidden={!isExpanded}
        className={`expanding-search-input h-full min-w-0 flex-1 bg-transparent pr-2 text-[12px] text-[#0d2138] outline-none placeholder:text-[#4d6379] [&::-webkit-search-cancel-button]:hidden ${
          isExpanded ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {isExpanded && value.length > 0 ? (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="mr-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] text-[#4d6379] hover:bg-[#e2eaf1] hover:text-[#0d2138] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d9480f]"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
