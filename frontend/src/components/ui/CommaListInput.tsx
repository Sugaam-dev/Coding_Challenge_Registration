"use client";

import React, { useEffect, useRef, useState } from "react";

interface Props {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  className?: string;
}

function parseCommaList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Controlled comma-separated list input that preserves raw text (commas and spaces)
 * while typing and normalizes items on blur.
 */
export function CommaListInput({ value, onChange, placeholder, className }: Props) {
  const [text, setText] = useState(() => (value || []).join(", "));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) {
      setText((value || []).join(", "));
    }
  }, [value]);

  return (
    <input
      type="text"
      value={text}
      placeholder={placeholder}
      className={className}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onBlur={() => {
        focusedRef.current = false;
        const parsed = parseCommaList(text);
        setText(parsed.join(", "));
        onChange(parsed);
      }}
      onChange={(e) => {
        const nextRaw = e.target.value;
        setText(nextRaw);
        onChange(parseCommaList(nextRaw));
      }}
    />
  );
}
