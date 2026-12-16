import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp";

interface EmailOtpInputProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  disabled?: boolean;
}

export function EmailOtpInput({ value, onChange, label, disabled = false }: EmailOtpInputProps) {
  return (
    <OTPInput
      value={value}
      onChange={(next) => onChange(next.replace(/\D/g, "").slice(0, 6))}
      maxLength={6}
      pattern={REGEXP_ONLY_DIGITS}
      inputMode="numeric"
      autoComplete="one-time-code"
      autoFocus
      aria-label={label}
      aria-describedby="email-otp-help"
      disabled={disabled}
      pasteTransformer={(pasted) => pasted.replace(/\D/g, "").slice(0, 6)}
      containerClassName="mx-auto flex w-full max-w-xs items-center justify-between gap-2 sm:gap-3"
      render={({ slots }) => (
        <div className="flex w-full justify-between gap-2 sm:gap-3" dir="ltr">
          {slots.map((slot, index) => (
            <div
              key={index}
              className={`flex h-12 min-w-0 flex-1 items-center justify-center rounded-md border bg-background text-xl font-semibold tabular-nums transition-colors sm:h-14 ${
                slot.isActive
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-input"
              }`}
              style={{ transitionDuration: "var(--dur-press)" }}
              aria-hidden="true"
            >
              {slot.char ?? <span className="text-muted-foreground/50">{slot.placeholderChar}</span>}
              {slot.hasFakeCaret && (
                <span className="ml-0.5 h-5 w-px animate-pulse bg-primary" />
              )}
            </div>
          ))}
        </div>
      )}
    />
  );
}
