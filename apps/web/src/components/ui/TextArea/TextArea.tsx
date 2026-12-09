import { useId } from "react";

import type { ComponentPropsWithoutRef } from "react";

import "./TextArea.scss";

export interface TextAreaProps extends Omit<
  ComponentPropsWithoutRef<"textarea">,
  "value" | "defaultValue" | "children"
> {
  readonly label: string;
  readonly value: string;
  readonly description?: string;
  readonly error?: string;
  readonly showCharacterCount?: boolean;
}

export function TextArea({
  id,
  label,
  value,
  description,
  error,
  showCharacterCount = false,
  className,
  maxLength,
  rows = 5,
  disabled = false,
  required = false,
  "aria-describedby": externalDescribedBy,
  "aria-invalid": externalInvalid,
  ...rest
}: TextAreaProps) {
  const generatedId = useId();

  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;
  const errorId = `${inputId}-error`;
  const counterId = `${inputId}-counter`;

  const hasError = Boolean(error);

  const hasCounter = showCharacterCount && maxLength !== undefined;

  const describedBy = [
    description ? descriptionId : undefined,
    hasError ? errorId : undefined,
    hasCounter ? counterId : undefined,
    externalDescribedBy,
  ]
    .filter(Boolean)
    .join(" ");

  const classes = [
    "textarea",
    hasError ? "textarea--invalid" : undefined,
    disabled ? "textarea--disabled" : undefined,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes}>
      <label className="textarea__label" htmlFor={inputId}>
        {label}

        {required && (
          <span className="textarea__required" aria-hidden="true">
            {" *"}
          </span>
        )}
      </label>

      <textarea
        {...rest}
        id={inputId}
        className="textarea__control"
        value={value}
        rows={rows}
        maxLength={maxLength}
        disabled={disabled}
        required={required}
        aria-invalid={hasError ? true : externalInvalid}
        aria-describedby={describedBy || undefined}
      />

      {(description || hasError || hasCounter) && (
        <div className="textarea__feedback">
          <div className="textarea__messages">
            {description && (
              <p id={descriptionId} className="textarea__description">
                {description}
              </p>
            )}

            {hasError && (
              <p id={errorId} className="textarea__error">
                {error}
              </p>
            )}
          </div>

          {hasCounter && (
            <span id={counterId} className="textarea__counter">
              {value.length} / {maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
