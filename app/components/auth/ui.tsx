"use client";

import Link from "next/link";
import { useRef, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";

export function AuthCard({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f3f0] px-4 py-6">
      <section
        className={`w-full border border-[#e4e2df] bg-white px-[34px] pb-7 pt-8 shadow-sm ${
          wide ? "max-w-[380px]" : "max-w-[332px]"
        }`}
      >
        <h1 className="mb-[18px] border-l-[3px] border-[#922f2f] pl-2.5 text-xl font-bold leading-[22px] text-[#111]">
          {title}
        </h1>
        {children}
      </section>
    </main>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="mb-[22px] text-[13px] leading-normal text-[#6f6f6f]">{children}</p>;
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.04em] text-[#2b2b2b]">
      {children}
    </span>
  );
}

export function OtpBoxes({
  value = "",
  onChange,
  disabled = false,
}: {
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
}) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  function setDigit(index: number, digit: string) {
    const digits = value.padEnd(6, " ").split("");
    digits[index] = digit;

    const normalized = digits.join("").replace(/ /g, "").slice(0, 6);
    onChange?.(normalized);

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
      inputRefs.current[index + 1]?.select();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.key === "Backspace" && !value[index] && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
      setDigit(index - 1, "");
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < 5) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;

    onChange?.(pasted);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  }

  return (
    <div className="flex justify-between gap-2">
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <input
          key={index}
          ref={(element) => {
            inputRefs.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={value[index] ?? ""}
          disabled={disabled}
          onPaste={handlePaste}
          onKeyDown={(event) => handleKeyDown(event, index)}
          onChange={(event) => {
            const digit = event.target.value.replace(/\D/g, "").slice(-1);
            setDigit(index, digit);
          }}
          aria-label={`Dígito ${index + 1}`}
          className="h-11 w-full min-w-0 rounded-[2px] border border-[#d9d9d9] bg-[#fafafa] text-center text-lg font-semibold text-[#111] outline-none focus:border-[#922f2f] focus:bg-white focus:ring-2 focus:ring-[#922f2f]/15"
        />
      ))}
    </div>
  );
}

export function TextInput({ placeholder }: { placeholder?: string }) {
  return (
    <input
      type="text"
      placeholder={placeholder}
      className="h-[34px] w-full rounded-[2px] border border-[#d9d9d9] bg-[#fafafa] px-2.5 text-[13px] text-[#111] outline-none focus:border-[#922f2f] focus:bg-white focus:ring-2 focus:ring-[#922f2f]/15"
    />
  );
}

const buttonClass =
  "flex h-[34px] w-full items-center justify-center rounded-[2px] bg-[#922f2f] text-[11px] font-bold uppercase tracking-[0.06em] text-white hover:bg-[#7a2525]";

export function PrimaryButton({ children }: { children: ReactNode }) {
  return (
    <button type="button" className={buttonClass}>
      {children}
    </button>
  );
}

export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={buttonClass}>
      {children}
    </Link>
  );
}

export function TextLink({
  href,
  children,
  muted = false,
}: {
  href: string;
  children: ReactNode;
  muted?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`text-xs hover:underline ${muted ? "text-[#6f6f6f]" : "text-[#922f2f]"}`}
    >
      {children}
    </Link>
  );
}

export function Divider() {
  return <hr className="mb-3.5 mt-[22px] border-0 border-t border-[#e4e2df]" />;
}
