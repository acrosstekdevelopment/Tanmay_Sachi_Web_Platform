"use client";

import { useState, type CSSProperties } from "react";

/*
 * Single-select toggle groups: `.askrow` chips.
 * Mirrors the mockup script: clicking a button presses it and releases the
 * others in the same group (aria-pressed).
 */

type Props = {
  className: string;
  style?: CSSProperties;
  items: string[];
  /** Index pressed on first render, as in the mockup. */
  defaultPressed?: number;
  /** Accessible name for the group. */
  label?: string;
  /** In a form: the field name, and the value sent for each item (a hidden input carries the pressed one). */
  name?: string;
  values?: readonly string[];
};

export function ToggleGroup({
  className,
  style,
  items,
  defaultPressed = 0,
  label,
  name,
  values,
}: Props) {
  const [pressed, setPressed] = useState(defaultPressed);
  return (
    <div className={className} style={style} role="group" aria-label={label}>
      {items.map((item, i) => (
        <button key={i} type="button" className="chip" aria-pressed={pressed === i} onClick={() => setPressed(i)}>
          {item}
        </button>
      ))}
      {name && <input type="hidden" name={name} value={values?.[pressed] ?? ""} />}
    </div>
  );
}
