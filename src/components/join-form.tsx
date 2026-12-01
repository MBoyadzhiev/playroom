"use client";

import { BigButton, HomeLink } from "@/components/ui";
import { normalizeCode } from "@/lib/code";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function JoinForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const code = normalizeCode(value);
    if (!code) {
      setError("Кодът е 4 знака, както е на екрана.");
      return;
    }
    router.push(`/p/${code}`);
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-5">
      <HomeLink className="self-start" />
      <div className="flex flex-1 flex-col justify-center">
      <p className="font-display text-sm tracking-[0.22em]">PLAYROOM</p>
      <h1 className="font-display mt-8 text-5xl">Влез в стаята</h1>
      <p className="mt-3 text-muted">Напиши кода от телевизора.</p>
      <input
        value={value}
        onChange={(event) => {
          setValue(event.target.value.toUpperCase().slice(0, 4));
          setError(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") submit();
        }}
        autoFocus
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        inputMode="text"
        maxLength={4}
        aria-label="Код на стаята"
        placeholder="AB7K"
        className="font-display mt-8 w-full rounded-3xl bg-foam px-5 py-5 text-center text-4xl tracking-[0.28em] uppercase outline-none ring-cream/15 placeholder:text-cream/20 focus:ring-2"
      />
      {error ? <p className="mt-3 text-coral">{error}</p> : null}
      <BigButton className="mt-6" onClick={submit} disabled={value.trim().length < 4}>
        Напред
      </BigButton>
      </div>
    </div>
  );
}
