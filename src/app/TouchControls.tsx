import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

export type Direction = "left" | "right" | "down" | "jump";
type Props = { onHold: (direction: Direction, pressed: boolean) => void };

export default function TouchControls({ onHold }: Props) {
  const held = useRef(new Map<Direction, Set<string>>());
  const onHoldRef = useRef(onHold);
  const [pressed, setPressed] = useState<Set<Direction>>(() => new Set());
  onHoldRef.current = onHold;
  const change = (direction: Direction, source: string, down: boolean) => {
    let sources = held.current.get(direction);
    if (!sources) { sources = new Set(); held.current.set(direction, sources); }
    const wasDown = sources.size > 0;
    if (down) sources.add(source); else sources.delete(source);
    const isDown = sources.size > 0;
    if (wasDown !== isDown) {
      if (!isDown) held.current.delete(direction);
      onHoldRef.current(direction, isDown);
      setPressed(current => {
        const next = new Set(current);
        if (isDown) next.add(direction); else next.delete(direction);
        return next;
      });
    }
  };
  useEffect(() => () => {
    for (const direction of held.current.keys()) onHoldRef.current(direction, false);
    held.current.clear();
  }, []);
  const pointerDown = (event: PointerEvent<HTMLButtonElement>, direction: Direction) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    change(direction, `pointer:${event.pointerId}`, true);
  };
  const keyChange = (event: KeyboardEvent<HTMLButtonElement>, direction: Direction, pressed: boolean) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat || !pressed) change(direction, "keyboard", pressed);
  };
  const control = (direction: Direction, label: string, mark: string) => <button
    className={direction === "jump" ? "jump" : direction === "down" ? "down" : undefined}
    aria-label={label}
    aria-pressed={pressed.has(direction)}
    data-direction={direction}
    onPointerDown={(event) => pointerDown(event, direction)}
    onPointerUp={(event) => change(direction, `pointer:${event.pointerId}`, false)}
    onPointerCancel={(event) => change(direction, `pointer:${event.pointerId}`, false)}
    onLostPointerCapture={(event) => change(direction, `pointer:${event.pointerId}`, false)}
    onContextMenu={(event) => event.preventDefault()}
    onKeyDown={(event) => keyChange(event, direction, true)}
    onKeyUp={(event) => keyChange(event, direction, false)}
    onBlur={() => change(direction, "keyboard", false)}
  >{mark}</button>;

  return <nav className="controls" aria-label="أزرار التحكم">
    <div className="direction-pad">
      {control("left", "تحرك لليسار", "◀")}
      {control("down", "انزل للأسفل", "▼")}
      {control("right", "تحرك لليمين", "▶")}
    </div>
    {control("jump", "اقفز", "اقفز")}
  </nav>;
}
