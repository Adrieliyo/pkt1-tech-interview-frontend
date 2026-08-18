import type { ReactNode } from "react";
import { cn } from "../lib/utils";

export type SelectOption = {
  value: string;
  label: string;
};

type SelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  icon?: ReactNode;
  className?: string;
  "aria-label"?: string;
};

export function Select({
  value,
  onChange,
  options,
  icon,
  className,
  ...rest
}: SelectProps) {
  return (
    <div className={cn("relative w-full", className)}>
      {icon ? (
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
          {icon}
        </span>
      ) : null}

      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-11 w-full appearance-none rounded-xl border border-slate-300 bg-white py-2.5 pr-9 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400",
          icon ? "pl-10" : "pl-4",
        )}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
      >
        <path d="m5.5 8 4.5 4.5L14.5 8" />
      </svg>
    </div>
  );
}
