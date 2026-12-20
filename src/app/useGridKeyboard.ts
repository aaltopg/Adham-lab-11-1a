import type { KeyboardEvent } from "react";

export function moveGridFocus(event: KeyboardEvent<HTMLButtonElement>, index: number, columns = 8, count = 64) {
  const delta: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns };
  let next = index;
  if (event.key === "Home") next = 0;
  else if (event.key === "End") next = count - 1;
  else if (event.key in delta) {
    next = index + delta[event.key];
    if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && Math.floor(next / columns) !== Math.floor(index / columns)) return;
  } else return;
  event.preventDefault();
  if (next < 0 || next >= count) return;
  const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button");
  buttons?.[next]?.focus();
}
