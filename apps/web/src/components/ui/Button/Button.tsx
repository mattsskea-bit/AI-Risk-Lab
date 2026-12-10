import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { Spinner } from "../Spinner";

import "./Button.scss";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly loading?: boolean;
  readonly loadingLabel?: string;
  readonly fullWidth?: boolean;
  readonly leadingIcon?: ReactNode;
}

export function Button({
  children,
  className,
  variant = "primary",
  size = "md",
  loading = false,
  loadingLabel,
  fullWidth = false,
  leadingIcon,
  disabled = false,
  type = "button",
  ...rest
}: ButtonProps) {
  const classes = [
    "button",
    `button--${variant}`,
    `button--${size}`,
    loading ? "button--loading" : undefined,
    fullWidth ? "button--full-width" : undefined,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      {...rest}
      className={classes}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <Spinner size="sm" />
      ) : (
        leadingIcon && (
          <span className="button__icon" aria-hidden="true">
            {leadingIcon}
          </span>
        )
      )}

      <span className="button__label">
        {loading && loadingLabel ? loadingLabel : children}
      </span>
    </button>
  );
}
