import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError, label, error, ...props }, ref) => {
    const showError = Boolean(hasError || error);
    const inputEl = (
      <input
        ref={ref}
        className={cn(
          "flex h-11 w-full rounded-[var(--radius-control)] border bg-surface px-3.5 py-2 text-sm text-text",
          "placeholder:text-text-subtle transition-[border-color,box-shadow] duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary",
          "disabled:cursor-not-allowed disabled:opacity-50",
          showError ? "border-danger focus-visible:ring-danger/30" : "border-border",
          className
        )}
        {...props}
      />
    );

    if (!label && !error) return inputEl;

    return (
      <div className="space-y-1">
        {label && (
          <label className="block text-xs font-semibold text-text">{label}</label>
        )}
        {inputEl}
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
  label?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, hasError, label, error, children, ...props }, ref) => {
    const showError = Boolean(hasError || error);
    const selectEl = (
      <select
        ref={ref}
        className={cn(
          "flex h-11 w-full rounded-[var(--radius-control)] border bg-surface px-3 py-2 text-sm text-text",
          "transition-[border-color,box-shadow] duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary",
          "disabled:cursor-not-allowed disabled:opacity-50",
          showError ? "border-danger focus-visible:ring-danger/30" : "border-border",
          className
        )}
        {...props}
      >
        {children}
      </select>
    );

    if (!label && !error) return selectEl;

    return (
      <div className="space-y-1">
        {label && (
          <label className="block text-xs font-semibold text-text">{label}</label>
        )}
        {selectEl}
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    );
  }
);
Select.displayName = "Select";
