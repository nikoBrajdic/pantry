"use client";

import { useEffect, useRef, useState } from "react";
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
  const menuRef = useRef<HTMLDivElement>(null);

  const list = steps.length > 0 ? steps : [{ text: "" }];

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
      <ol className="space-y-3">
        {list.map((step, index) => {
          const timer = resolvedTimerMinutes(step);
          return (
            <li
              key={index}
              className="relative rounded-3xl border border-border bg-card p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <span className="bg-secondary text-secondary-foreground mt-1 grid size-7 shrink-0 place-items-center rounded-full text-sm font-medium">
                  {index + 1}
                </span>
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
