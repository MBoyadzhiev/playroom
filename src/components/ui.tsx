import { Avatar } from "@/components/avatar";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export function HomeLink({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex rounded-full px-4 py-2 text-sm font-semibold text-cream ring-1 ring-cream/25 hover:bg-cream/10 ${className}`}
    >
      Към началото
    </Link>
  );
}

export function Splash({ label = "Секунда…" }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <p className="font-display text-2xl">{label}</p>
    </div>
  );
}

export function Notice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-md text-center">
        <h1 className="font-display text-4xl">{title}</h1>
        {children ? <div className="mt-4 text-lg text-muted">{children}</div> : null}
      </div>
    </div>
  );
}

export function BigButton({
  children,
  tone = "coral",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "coral" | "cream" | "ghost" }) {
  const tones = {
    coral: "bg-coral text-ink hover:brightness-105",
    cream: "bg-cream text-ink hover:brightness-105",
    ghost: "bg-transparent text-cream ring-1 ring-cream/20 hover:bg-cream/10",
  };
  return (
    <button
      type="button"
      {...props}
      className={`rounded-full px-6 py-3.5 text-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]} ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}

export function Chip({
  name,
  avatar,
  score,
  ready,
  color,
  you,
  bot,
  dim,
}: {
  name: string;
  avatar?: string | null;
  score: number;
  ready?: boolean;
  color: string;
  you?: boolean;
  bot?: boolean;
  dim?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 rounded-full bg-foam py-1 pr-3.5 pl-1 text-sm ${dim ? "opacity-45" : ""}`}>
      {avatar ? (
        <Avatar value={avatar} size={48} />
      ) : (
        <span
          className="grid size-12 place-items-center rounded-full text-sm font-bold text-ink"
          style={{ background: color }}
        >
          {name.slice(0, 1).toUpperCase()}
        </span>
      )}
      <span className="font-semibold">
        {name}
        {you ? " · ти" : ""}
        {bot ? " · бот" : ""}
      </span>
      <span className="text-muted">{score}</span>
      {ready ? <span className="size-2 rounded-full bg-mint" aria-label="готов" /> : null}
    </span>
  );
}
