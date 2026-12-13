"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Select, { GroupBase, StylesConfig } from "react-select";
import AsyncSelect from "react-select/async";

export const OTHER_OPTION_VALUE = "__PMRG_OTHER__";

export interface SelectOptionMeta {
  value: string;
  label: string;
  state?: string;
  district?: string;
  group?: string;
}

interface Props {
  instanceId: string;
  value: string;
  onChange: (nextValue: string, meta?: SelectOptionMeta) => void;
  placeholder: string;
  otherOptionLabel?: string;
  manualPlaceholder?: string;
  maxLength?: number;
  hasError?: boolean;
  allowOther?: boolean;
  isClearable?: boolean;
  options?: SelectOptionMeta[];
  loadOptions?: (query: string) => Promise<SelectOptionMeta[]>;
}

function buildDarkStyles(hasError?: boolean): StylesConfig<SelectOptionMeta, false, GroupBase<SelectOptionMeta>> {
  return {
    control: (base, state) => ({
      ...base,
      marginTop: "0.375rem",
      minHeight: "42px",
      width: "100%",
      minWidth: 0,
      borderRadius: "0.75rem",
      backgroundColor: hasError ? "rgba(244, 63, 94, 0.05)" : "#080D1B",
      borderColor: state.isFocused
        ? "#00D4FF"
        : hasError
          ? "rgba(244, 63, 94, 0.8)"
          : "rgba(255, 255, 255, 0.15)",
      boxShadow: "none",
      fontSize: "0.875rem",
      color: "#FFFFFF",
      "&:hover": {
        borderColor: state.isFocused ? "#00D4FF" : "rgba(255, 255, 255, 0.3)",
      },
    }),
    valueContainer: (base) => ({
      ...base,
      padding: "0.15rem 0.75rem",
      minWidth: 0,
      overflow: "hidden",
    }),
    input: (base) => ({
      ...base,
      color: "#FFFFFF",
      minWidth: 0,
    }),
    singleValue: (base) => ({
      ...base,
      color: "#FFFFFF",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
      maxWidth: "100%",
    }),
    placeholder: (base) => ({
      ...base,
      color: "#64748B",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
      maxWidth: "100%",
    }),
    menuPortal: (base) => ({
      ...base,
      zIndex: 9999,
      maxWidth: "calc(100vw - 16px)",
    }),
    menu: (base) => ({
      ...base,
      width: "100%",
      minWidth: 0,
      maxWidth: "calc(100vw - 24px)",
      zIndex: 9999,
      borderRadius: "0.75rem",
      backgroundColor: "#0E162B",
      border: "1px solid rgba(255, 255, 255, 0.15)",
      boxShadow: "0 20px 45px -12px rgba(2, 6, 23, 0.9)",
      overflow: "hidden",
    }),
    menuList: (base) => ({
      ...base,
      maxHeight: "min(280px, 42dvh)",
      padding: "0.25rem",
    }),
    groupHeading: (base) => ({
      ...base,
      fontSize: "0.6875rem",
      fontWeight: 700,
      textTransform: "uppercase",
      letterSpacing: "0.06em",
      color: "#00D4FF",
      padding: "0.4rem 0.75rem 0.25rem",
    }),
    option: (base, state) => {
      const isOther = state.data.value === OTHER_OPTION_VALUE;
      return {
        ...base,
        borderRadius: "0.5rem",
        fontSize: "0.8125rem",
        lineHeight: 1.35,
        whiteSpace: "normal",
        wordBreak: "break-word",
        overflowWrap: "anywhere",
        padding: "0.55rem 0.75rem",
        cursor: "pointer",
        fontWeight: isOther ? 700 : 400,
        backgroundColor: state.isSelected
          ? "rgba(0, 212, 255, 0.2)"
          : state.isFocused
            ? "rgba(66, 99, 255, 0.25)"
            : "transparent",
        color: isOther ? "#00D4FF" : "#F8FAFC",
        borderTop: isOther ? "1px solid rgba(255, 255, 255, 0.1)" : undefined,
        marginTop: isOther ? "0.25rem" : undefined,
      };
    },
    indicatorSeparator: () => ({ display: "none" }),
    dropdownIndicator: (base) => ({
      ...base,
      color: "#94A3B8",
      "&:hover": { color: "#FFFFFF" },
    }),
    clearIndicator: (base) => ({
      ...base,
      color: "#94A3B8",
      "&:hover": { color: "#FFFFFF" },
    }),
    noOptionsMessage: (base) => ({
      ...base,
      color: "#94A3B8",
      fontSize: "0.8125rem",
    }),
    loadingMessage: (base) => ({
      ...base,
      color: "#00D4FF",
      fontSize: "0.8125rem",
    }),
  };
}

export function SearchableOtherSelect({
  instanceId,
  value,
  onChange,
  placeholder,
  otherOptionLabel = "Other (Not listed — type manually)",
  manualPlaceholder = "Type manually...",
  maxLength = 200,
  hasError = false,
  allowOther = true,
  isClearable = true,
  options,
  loadOptions,
}: Props) {
  const staticMode = Boolean(options);
  const initialIsManual =
    allowOther &&
    staticMode &&
    Boolean(value.trim()) &&
    !options!.some((o) => o.value.toLowerCase() === value.trim().toLowerCase());

  const [manualMode, setManualMode] = useState<boolean>(initialIsManual);
  const [typedQuery, setTypedQuery] = useState<string>("");
  const debounceTimerRef = useRef<number | null>(null);
  const manualInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (allowOther && staticMode && value.trim()) {
      const matched = options!.some((o) => o.value.toLowerCase() === value.trim().toLowerCase());
      if (!matched) setManualMode(true);
    } else if (!allowOther && manualMode) {
      setManualMode(false);
    }
  }, [allowOther, manualMode, options, staticMode, value]);

  useEffect(() => {
    if (manualMode) {
      manualInputRef.current?.focus();
    }
  }, [manualMode]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const otherOption: SelectOptionMeta = useMemo(
    () => ({ value: OTHER_OPTION_VALUE, label: otherOptionLabel }),
    [otherOptionLabel]
  );

  const staticOptionsWithOther = useMemo(() => {
    if (!options) return allowOther ? [otherOption] : [];
    return allowOther ? [...options, otherOption] : options;
  }, [allowOther, options, otherOption]);

  const selectedStaticOption = useMemo(() => {
    if (allowOther && manualMode) return otherOption;
    if (!value) return null;
    const found = options?.find((o) => o.value.toLowerCase() === value.trim().toLowerCase());
    return found || { value, label: value };
  }, [allowOther, manualMode, options, otherOption, value]);

  const selectedAsyncOption = useMemo(() => {
    if (allowOther && manualMode) return otherOption;
    if (!value) return null;
    return { value, label: value };
  }, [allowOther, manualMode, otherOption, value]);

  const handleSelectChange = (selected: SelectOptionMeta | null) => {
    if (!selected) {
      setManualMode(false);
      onChange("");
      return;
    }
    if (allowOther && selected.value === OTHER_OPTION_VALUE) {
      setManualMode(true);
      const seed = typedQuery.trim().slice(0, maxLength);
      if (seed && !value) {
        onChange(seed);
      } else {
        onChange(value);
      }
      return;
    }
    setManualMode(false);
    onChange(selected.value, selected);
  };

  const debouncedLoadOptions = (inputVal: string): Promise<SelectOptionMeta[]> => {
    return new Promise((resolve) => {
      if (!loadOptions) {
        resolve(allowOther ? [otherOption] : []);
        return;
      }
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = window.setTimeout(async () => {
        try {
          const items = await loadOptions(inputVal);
          resolve(allowOther ? [...items, otherOption] : items);
        } catch {
          resolve(allowOther ? [otherOption] : []);
        }
      }, 220);
    });
  };

  const styles = useMemo(() => buildDarkStyles(hasError), [hasError]);
  const portalTarget = typeof document !== "undefined" ? document.body : null;

  return (
    <div className="min-w-0 w-full max-w-full">
      {loadOptions ? (
        <AsyncSelect<SelectOptionMeta, false>
          instanceId={instanceId}
          cacheOptions
          defaultOptions
          isClearable={isClearable}
          value={selectedAsyncOption}
          loadOptions={debouncedLoadOptions}
          filterOption={(opt, rawInput) => {
            if (allowOther && opt.data.value === OTHER_OPTION_VALUE) return true;
            return opt.label.toLowerCase().includes(rawInput.trim().toLowerCase());
          }}
          onInputChange={(val) => setTypedQuery(val)}
          onChange={handleSelectChange}
          placeholder={placeholder}
          noOptionsMessage={() => (allowOther ? 'Type to search or pick "Other" below' : "No matching options found")}
          menuPortalTarget={portalTarget}
          menuPosition="fixed"
          menuPlacement="auto"
          menuShouldBlockScroll={false}
          styles={styles}
        />
      ) : (
        <Select<SelectOptionMeta, false>
          instanceId={instanceId}
          isClearable={isClearable}
          isSearchable
          options={staticOptionsWithOther}
          value={selectedStaticOption}
          filterOption={(opt, rawInput) => {
            if (allowOther && opt.data.value === OTHER_OPTION_VALUE) return true;
            return opt.label.toLowerCase().includes(rawInput.trim().toLowerCase());
          }}
          onInputChange={(val) => setTypedQuery(val)}
          onChange={handleSelectChange}
          placeholder={placeholder}
          noOptionsMessage={() => (allowOther ? 'Type to search or pick "Other" below' : "No matching options found")}
          menuPortalTarget={portalTarget}
          menuPosition="fixed"
          menuPlacement="auto"
          menuShouldBlockScroll={false}
          styles={styles}
        />
      )}

      {manualMode && (
        <div className="mt-2 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#00D4FF]">Manual entry enabled</span>
            <button
              type="button"
              onClick={() => {
                setManualMode(false);
                onChange("");
              }}
              className="text-[11px] text-[#AAB4C8] underline hover:text-white"
            >
              Clear / pick from dropdown
            </button>
          </div>
          <input
            ref={manualInputRef}
            type="text"
            maxLength={maxLength}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={manualPlaceholder}
            className={`w-full rounded-xl border px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none ${
              hasError ? "border-rose-500/80 bg-rose-500/5" : "border-[#00D4FF]/40 bg-[#080D1B]"
            }`}
          />
        </div>
      )}
    </div>
  );
}
