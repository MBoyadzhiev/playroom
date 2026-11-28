"use client";

import type { Stroke } from "@/lib/types";
import { useRef, useState, type PointerEvent } from "react";

export function SketchPad({
  strokes,
  enabled,
  onStroke,
}: {
  strokes: Stroke[];
  enabled: boolean;
  onStroke?: (points: { x: number; y: number }[]) => void;
}) {
  const board = useRef<SVGSVGElement>(null);
  const [draft, setDraft] = useState<Stroke>([]);

  function point(event: PointerEvent<SVGSVGElement>): { x: number; y: number } | null {
    const box = board.current?.getBoundingClientRect();
    if (!box || box.width === 0 || box.height === 0) return null;
    return {
      x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
      y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
    };
  }

  return (
    <svg
      ref={board}
      viewBox="0 0 100 70"
      className={`w-full touch-none rounded-[1.5rem] bg-cream text-ink ${enabled ? "cursor-crosshair" : ""}`}
      onPointerDown={(event) => {
        if (!enabled) return;
        const next = point(event);
        if (!next) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setDraft([next]);
      }}
      onPointerMove={(event) => {
        if (!enabled || draft.length === 0) return;
        const next = point(event);
        if (!next) return;
        setDraft((current) => [...current, next]);
      }}
      onPointerUp={() => {
        if (draft.length > 1) onStroke?.(draft);
        setDraft([]);
      }}
    >
      {[...strokes, draft].map((stroke, index) => (
        <polyline
          key={index}
          points={stroke.map((dot) => `${dot.x * 100},${dot.y * 70}`).join(" ")}
          fill="none"
          stroke="#140e0c"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
