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
      className={`expanding-search relative flex h-8 items-center overflow-hidden rounded-[2px] border bg-[#ffffff] focus-within:border-[#1a222c] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-[#d94f16] ${
        isExpanded
          ? "w-full border-[#1a222c] sm:w-64"
          : "w-8 border-[#c6ccd3] hover:border-[#1a222c]"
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
        className={`flex h-8 w-8 shrink-0 items-center justify-center text-[#5a6572] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#d94f16] ${
          isExpanded ? "pointer-events-none" : "hover:text-[#1a222c]"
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
        className={`expanding-search-input h-full min-w-0 flex-1 bg-transparent pr-2 text-[12px] text-[#1a222c] outline-none placeholder:text-[#5a6572] [&::-webkit-search-cancel-button]:hidden ${
          isExpanded ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {isExpanded && value.length > 0 ? (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="mr-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] text-[#5a6572] hover:bg-[#eef0f3] hover:text-[#1a222c] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d94f16]"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
