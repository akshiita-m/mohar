"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { DeliverableStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "green" | "outline";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-red text-white hover:bg-red-deep shadow-[0_6px_16px_-8px_rgb(184_50_40/0.7)]",
  green: "bg-green text-white hover:brightness-95 shadow-[0_6px_16px_-8px_rgb(22_139_104/0.7)]",
  secondary: "bg-white text-brown border border-sand hover:border-red/40 hover:text-red",
  outline: "border border-red/40 text-red hover:bg-red-soft/50",
  ghost: "text-brown-soft hover:text-red hover:bg-red-soft/40",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-9 px-3.5 text-sm" : size === "lg" ? "h-13 px-7 text-lg" : "h-11 px-5 text-[15px]",
        VARIANTS[variant],
        className,
      )}
    />
  );
}

export function LinkButton({ href, variant = "primary", size = "md", className, children }: { href: string; variant?: Variant; size?: "sm" | "md" | "lg"; className?: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98]",
        size === "sm" ? "h-9 px-3.5 text-sm" : size === "lg" ? "h-13 px-7 text-lg" : "h-11 px-5 text-[15px]",
        VARIANTS[variant],
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function Card({ className, children, id }: { className?: string; children: ReactNode; id?: string }) {
  return (
    <div id={id} className={cn("rounded-3xl border border-beige bg-white p-5 shadow-[var(--shadow-soft)] sm:p-6", className)}>
      {children}
    </div>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("text-xs font-bold uppercase tracking-[0.14em] text-red", className)}>{children}</div>;
}

export function PageHeader({ eyebrow, title, sub, right }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <Eyebrow className="mb-1.5">{eyebrow}</Eyebrow>}
        <h1 className="font-display text-[28px] font-semibold leading-tight text-brown sm:text-4xl">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-[16px] text-brown-soft">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

const STATUS_STYLE: Record<DeliverableStatus, string> = {
  pending: "bg-beige text-brown-soft",
  in_progress: "bg-turmeric-soft text-[#8a5a0b]",
  completed: "bg-[#e6eefb] text-[#2c4f86]",
  needs_approval: "bg-red-soft text-red-deep",
  approved: "bg-green-soft text-green",
};

export function StatusPill({ status, label, className }: { status: DeliverableStatus; label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold", STATUS_STYLE[status], className)}>
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full bg-current",
          status === "in_progress" && "animate-pulse",
        )}
      />
      {label}
    </span>
  );
}

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "red" | "green" | "gold"; className?: string }) {
  const tones = {
    neutral: "bg-beige text-brown-soft",
    red: "bg-red-soft text-red-deep",
    green: "bg-green-soft text-green",
    gold: "bg-turmeric-soft text-[#8a5a0b]",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold", tones[tone], className)}>{children}</span>;
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-brown/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={cn(
              "max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-cream p-5 shadow-[var(--shadow-lift)] sm:rounded-3xl sm:p-7",
              wide ? "sm:max-w-5xl" : "sm:max-w-lg",
            )}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: "spring", damping: 26, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold">{title}</h2>
              <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-brown-soft hover:bg-beige">
                <X size={20} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-sm font-semibold text-brown">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-brown-soft">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-[15px] text-brown outline-none transition placeholder:text-brown-soft/60 focus:border-red/60 focus:ring-3 focus:ring-red/10";

export function Seal({ size = 48, className }: { size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/img/seal.png" alt="Mohar seal" width={size} height={size} className={cn("select-none", className)} draggable={false} />;
}

export function ProgressRing({ value, size = 72, stroke = 7, label }: { value: number; size?: number; stroke?: number; label?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--color-beige)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="var(--color-green)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(1, value))) }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute text-center text-sm font-bold">{label}</div>
    </div>
  );
}

export function Disclaimer({ children, tone = "gold", className }: { children: ReactNode; tone?: "gold" | "red" | "green"; className?: string }) {
  const tones = {
    gold: "border-turmeric/40 bg-turmeric-soft/60 text-[#6e4a10]",
    red: "border-red/30 bg-red-soft/50 text-red-deep",
    green: "border-green/30 bg-green-soft/60 text-[#0f5e47]",
  };
  return <div className={cn("rounded-2xl border px-4 py-3 text-sm leading-relaxed", tones[tone], className)}>{children}</div>;
}
