"use client";

import { KeyboardEvent, PointerEvent, useRef, useState } from "react";

type Props = {
  label: string;
  name: string; // What a screen reader says, for example "Position X"
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  color?: string;
  digits?: number;
};

const format = (value: number, digits: number) => String(Number(value.toFixed(digits)) + 0); // + 0 turns -0 into 0

/** Number that can be typed, stepped with the arrow keys, or changed by dragging its label. */
export default function NumberField({ label, name, value, onChange, step = 0.1, min = -Infinity, max = Infinity, unit, color, digits = 3 }: Props) {
  const [draft, setDraft] = useState<string | null>(null); // Only while typing
  const drag = useRef<{ x: number; value: number } | null>(null);

  const apply = (next: number) => {
    if (Number.isFinite(next)) onChange(Math.min(Math.max(next, min), max));
  };

  const finish = () => {
    if (draft !== null && draft.trim() !== "") apply(Number(draft.replace(",", ".")));
    setDraft(null);
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") event.currentTarget.blur();
    if (event.key === "Escape") {
      setDraft(null);
      event.stopPropagation();
    }
    const direction = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    setDraft(null);
    apply(value + direction * step * (event.shiftKey ? 10 : 1));
  };

  const handleDrag = (event: PointerEvent) => {
    if (drag.current) apply(drag.current.value + Math.round((event.clientX - drag.current.x) / 4) * step);
  };

  return (
    <label className="flex h-8 min-w-0 items-center rounded-md bg-field focus-within:outline-2 focus-within:outline-accent">
      <span
        className="flex h-full cursor-ew-resize touch-none items-center pr-1 pl-2 text-xs font-semibold select-none"
        style={{ color: color ?? "var(--color-soft)" }}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, value };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={handleDrag}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        {label}
      </span>
      <input
        aria-label={name}
        inputMode="decimal"
        className="h-full w-full min-w-0 bg-transparent pr-1.5 text-right font-mono text-xs outline-none"
        value={draft ?? format(value, digits)}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={finish}
        onKeyDown={handleKey}
      />
      {unit && <span className="pr-2 text-xs text-soft">{unit}</span>}
    </label>
  );
}
