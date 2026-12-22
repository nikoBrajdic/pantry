"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ClockIcon, DotsThreeVerticalIcon, PlusCircleIcon } from "@phosphor-icons/react";
import { useLocale } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  combineTimerMinutes,
  formatTimerDuration,
  resolvedTimerMinutes,
  splitTimerMinutes,
} from "@/lib/step-timer";
import type { RecipeStep } from "@/lib/types";
import { cn } from "@/lib/utils";

const LONG_PRESS_MS = 450;
const HOLD_MS = 180;
const MOVE_CANCEL_PX = 10;

function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
    return items;
  }
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

function isInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  if (target.closest("[data-reorder-handle]")) return false;
  return Boolean(target.closest("textarea, input, button, a, [data-no-drag]"));
}

export function MethodStepsEditor({
  steps,
  onChange,
}: {
  steps: RecipeStep[];
  onChange: (next: RecipeStep[]) => void;
}) {
  const { t } = useLocale();
  const [menuIndex, setMenuIndex] = useState<number | null>(null);
  const [timerIndex, setTimerIndex] = useState<number | null>(null);
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const stepsRef = useRef(steps);
  const onChangeRef = useRef(onChange);
  const dragIndexRef = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const pressRef = useRef<{
    index: number;
    pointerId: number;
    x: number;
    y: number;
    timer: number;
    mode: "longpress" | "hold";
  } | null>(null);

  const list = steps.length > 0 ? steps : [{ text: "" }];

  useEffect(() => {
    stepsRef.current = list;
    onChangeRef.current = onChange;
    dragIndexRef.current = dragIndex;
  });

  useEffect(() => {
    if (menuIndex == null) return;
    function onPointer(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuIndex(null);
      }
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [menuIndex]);

  useEffect(() => {
    function clearPress() {
      if (pressRef.current) {
        window.clearTimeout(pressRef.current.timer);
        pressRef.current = null;
      }
    }

    function targetIndexFromY(clientY: number) {
      const cards = listRef.current?.querySelectorAll<HTMLElement>("[data-step-index]");
      if (!cards?.length) return 0;
      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        if (clientY < rect.top + rect.height / 2) {
          return Number(card.dataset.stepIndex);
        }
      }
      return cards.length - 1;
    }

    function onPointerMove(event: PointerEvent) {
      const press = pressRef.current;
      if (press && press.pointerId === event.pointerId && dragIndexRef.current == null) {
        const dx = event.clientX - press.x;
        const dy = event.clientY - press.y;
        if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
          clearPress();
        }
        return;
      }
      if (dragIndexRef.current == null || pointerIdRef.current !== event.pointerId) return;
      event.preventDefault();
      if (event.clientY < 72) window.scrollBy(0, -16);
      if (event.clientY > window.innerHeight - 72) window.scrollBy(0, 16);
      const from = dragIndexRef.current;
      const to = targetIndexFromY(event.clientY);
      if (from === to) return;
      const next = moveItem(stepsRef.current, from, to);
      stepsRef.current = next;
      onChangeRef.current(next);
      setDragIndex(to);
      dragIndexRef.current = to;
    }

    function endDrag(event: PointerEvent) {
      if (pressRef.current?.pointerId === event.pointerId) {
        clearPress();
      }
      if (pointerIdRef.current !== event.pointerId) return;
      pointerIdRef.current = null;
      dragIndexRef.current = null;
      setDragIndex(null);
    }

    function onTouchMove(event: TouchEvent) {
      if (dragIndexRef.current != null) event.preventDefault();
    }

    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      clearPress();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      document.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  function beginDrag(index: number, pointerId: number) {
    setMenuIndex(null);
    pointerIdRef.current = pointerId;
    dragIndexRef.current = index;
    setDragIndex(index);
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(20);
    }
  }

  function armPress(
    event: ReactPointerEvent,
    index: number,
    mode: "longpress" | "hold",
  ) {
    stepsRef.current = list;
    onChangeRef.current = onChange;
    if (event.button != null && event.button !== 0) return;
    if (pressRef.current) window.clearTimeout(pressRef.current.timer);
    const pointerId = event.pointerId;
    const timer = window.setTimeout(() => {
      pressRef.current = null;
      beginDrag(index, pointerId);
    }, mode === "longpress" ? LONG_PRESS_MS : HOLD_MS);
    pressRef.current = {
      index,
      pointerId,
      x: event.clientX,
      y: event.clientY,
      timer,
      mode,
    };
  }

  function onCardPointerDown(event: ReactPointerEvent<HTMLLIElement>, index: number) {
    if (event.pointerType === "mouse") return;
    if (isInteractiveTarget(event.target)) return;
    armPress(event, index, "longpress");
  }

  function onHandlePointerDown(event: ReactPointerEvent<HTMLButtonElement>, index: number) {
    if (event.pointerType !== "mouse") return;
    event.preventDefault();
    armPress(event, index, "hold");
  }

  function reorderByKeyboard(index: number, direction: -1 | 1) {
    const to = index + direction;
    if (to < 0 || to >= list.length) return;
    onChange(moveItem(list, index, to));
  }

  function onHandleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      reorderByKeyboard(index, -1);
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      reorderByKeyboard(index, 1);
    }
  }

  function update(index: number, patch: Partial<RecipeStep>) {
    onChange(list.map((step, i) => (i === index ? { ...step, ...patch } : step)));
  }

  function openTimer(index: number) {
    const current = resolvedTimerMinutes(list[index]!);
    const parts = splitTimerMinutes(current ?? 0);
    setHours(parts.hours);
    setMinutes(parts.minutes);
    setTimerIndex(index);
    setMenuIndex(null);
  }

  function saveTimer() {
    if (timerIndex == null) return;
    const total = combineTimerMinutes(hours, minutes);
    if (total < 1) return;
    update(timerIndex, { timerMinutes: total });
    setTimerIndex(null);
  }

  function clearTimer(index: number) {
    update(index, { timerMinutes: null });
    setMenuIndex(null);
    if (timerIndex === index) setTimerIndex(null);
  }

  const timerTotal = combineTimerMinutes(hours, minutes);

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium">{t("form.method")}</p>
        <p className="text-muted-foreground mt-1 text-sm">{t("form.methodHint")}</p>
      </div>
      <ol ref={listRef} className={cn("space-y-3", dragIndex != null && "select-none")}>
        {list.map((step, index) => {
          const timer = resolvedTimerMinutes(step);
          return (
            <li
              key={index}
              data-step-index={index}
              onPointerDown={(event) => onCardPointerDown(event, index)}
              className={cn(
                "relative rounded-3xl border border-border bg-card p-4 sm:p-5",
                dragIndex === index && "border-primary shadow-md ring-2 ring-primary/20",
              )}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  className={cn(
                    "bg-secondary text-secondary-foreground mt-1 grid size-7 shrink-0 place-items-center rounded-full text-sm font-medium",
                    "cursor-grab touch-none active:cursor-grabbing",
                  )}
                  data-reorder-handle=""
                  aria-label={t("form.reorderStep", { n: index + 1 })}
                  onPointerDown={(event) => onHandlePointerDown(event, index)}
                  onKeyDown={(event) => onHandleKeyDown(event, index)}
                >
                  {index + 1}
                </button>
                <Textarea
                  value={step.text}
                  onChange={(event) => update(index, { text: event.target.value })}
                  placeholder={t("form.stepPlaceholder")}
                  rows={3}
                  className="min-h-20 flex-1 rounded-xl text-base"
                />
                <div className="relative shrink-0" ref={menuIndex === index ? menuRef : undefined}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="rounded-full"
                    aria-label={t("form.stepMenu")}
                    aria-expanded={menuIndex === index}
                    onClick={() => setMenuIndex(menuIndex === index ? null : index)}
                  >
                    <DotsThreeVerticalIcon className="size-5" />
                  </Button>
                  {menuIndex === index ? (
                    <div className="absolute top-9 right-0 z-20 min-w-40 overflow-hidden rounded-2xl border border-border bg-popover py-1 shadow-md">
                      <button
                        type="button"
                        className="hover:bg-accent block w-full px-3 py-2 text-left text-sm"
                        onClick={() => openTimer(index)}
                      >
                        {t("timer.add")}
                      </button>
                      {timer != null ? (
                        <button
                          type="button"
                          className="hover:bg-accent block w-full px-3 py-2 text-left text-sm"
                          onClick={() => clearTimer(index)}
                        >
                          {t("timer.remove")}
                        </button>
                      ) : null}
                      {list.length > 1 ? (
                        <button
                          type="button"
                          className="hover:bg-accent text-destructive block w-full px-3 py-2 text-left text-sm"
                          onClick={() => {
                            onChange(list.filter((_, i) => i !== index));
                            setMenuIndex(null);
                          }}
                        >
                          {t("form.removeStep")}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
              {timer != null ? (
                <div className="mt-3 flex items-center gap-2 pl-10">
                  <span className="grid size-9 place-items-center rounded-full border border-border">
                    <ClockIcon className="size-4" />
                  </span>
                  <span className="text-muted-foreground font-numeric text-sm">
                    {formatTimerDuration(timer)}
                  </span>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      <Button
        type="button"
        variant="outline"
        className="rounded-full"
        onClick={() => onChange([...list, { text: "" }])}
      >
        <PlusCircleIcon />
        {t("form.addStep")}
      </Button>

      <Dialog
        open={timerIndex != null}
        onOpenChange={(open) => {
          if (!open) setTimerIndex(null);
        }}
      >
        <DialogContent className="rounded-3xl sm:max-w-sm" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="font-heading text-xl tracking-tight">
              {t("timer.add")}
            </DialogTitle>
            <DialogDescription>{t("timer.blurb")}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="timer-hours">{t("timer.hours")}</Label>
              <Input
                id="timer-hours"
                type="number"
                min={0}
                inputMode="numeric"
                value={hours}
                onChange={(event) => setHours(Math.max(0, Number(event.target.value) || 0))}
                className="h-11 rounded-xl text-base"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="timer-minutes">{t("timer.minutes")}</Label>
              <Input
                id="timer-minutes"
                type="number"
                min={0}
                max={59}
                inputMode="numeric"
                value={minutes}
                onChange={(event) =>
                  setMinutes(Math.max(0, Math.min(59, Number(event.target.value) || 0)))
                }
                className="h-11 rounded-xl text-base"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setTimerIndex(null)}
            >
              {t("recipe.cancel")}
            </Button>
            <Button
              className="rounded-full"
              disabled={timerTotal < 1}
              onClick={saveTimer}
            >
              {t("timer.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
