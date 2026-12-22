"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ClockIcon } from "@phosphor-icons/react";
import { useLocale } from "@/components/locale-provider";
import {
  playTimerAlarm,
  releaseTimerPlayback,
  retainTimerPlayback,
  stopTimerAlarm,
  unlockTimerPlayback,
} from "@/lib/timer-audio";
import {
  formatTimerDuration,
  formatTimerRemaining,
  vibrateTimerDone,
} from "@/lib/step-timer";
import { cn } from "@/lib/utils";

type Status = "idle" | "running" | "paused" | "done";

export function StepTimerControl({ minutes }: { minutes: number }) {
  const { t } = useLocale();
  const durationMs = Math.max(1, minutes) * 60 * 1000;
  const [status, setStatus] = useState<Status>("idle");
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const endsAtRef = useRef(0);
  const remainingRef = useRef(durationMs);
  const doneRef = useRef(false);
  const holdingPlaybackRef = useRef(false);

  function holdPlayback() {
    if (holdingPlaybackRef.current) return;
    holdingPlaybackRef.current = true;
    retainTimerPlayback();
  }

  function dropPlayback() {
    if (!holdingPlaybackRef.current) return;
    holdingPlaybackRef.current = false;
    releaseTimerPlayback();
  }

  useEffect(() => {
    remainingRef.current = durationMs;
    doneRef.current = false;
  }, [durationMs]);

  useEffect(() => {
    return () => {
      stopTimerAlarm();
      if (holdingPlaybackRef.current) {
        holdingPlaybackRef.current = false;
        releaseTimerPlayback();
      }
    };
  }, []);

  useEffect(() => {
    if (status !== "running") return;
    const tick = () => {
      const left = Math.max(0, endsAtRef.current - Date.now());
      remainingRef.current = left;
      setRemainingMs(left);
      if (left <= 0 && !doneRef.current) {
        doneRef.current = true;
        setStatus("done");
        dropPlayback();
        playTimerAlarm();
        vibrateTimerDone();
      }
    };
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [status]);

  function onClockClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    unlockTimerPlayback();

    if (status === "running") {
      setStatus("paused");
      remainingRef.current = Math.max(0, endsAtRef.current - Date.now());
      setRemainingMs(remainingRef.current);
      dropPlayback();
      return;
    }
    if (status === "paused") {
      endsAtRef.current = Date.now() + remainingRef.current;
      setStatus("running");
      holdPlayback();
      return;
    }
    stopTimerAlarm();
    remainingRef.current = durationMs;
    doneRef.current = false;
    endsAtRef.current = Date.now() + durationMs;
    setRemainingMs(durationMs);
    setStatus("running");
    holdPlayback();
  }

  const display =
    status === "idle"
      ? formatTimerDuration(minutes)
      : formatTimerRemaining(remainingMs / 1000);

  return (
    <div className="mt-3 flex items-center gap-2">
      <button
        type="button"
        onClick={onClockClick}
        onPointerDown={(event) => {
          event.stopPropagation();
        }}
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full border border-border bg-background",
          status === "running" && "border-primary bg-primary/10 text-primary",
          status === "done" && "border-primary bg-primary text-primary-foreground",
        )}
        aria-label={
          status === "running"
            ? t("timer.pause")
            : status === "paused"
              ? t("timer.resume")
              : t("timer.start")
        }
      >
        <ClockIcon className="size-4" weight={status === "idle" ? "regular" : "fill"} />
      </button>
      <span
        className={cn(
          "font-numeric text-sm tabular-nums",
          status === "done" ? "text-primary font-medium" : "text-muted-foreground",
        )}
      >
        {status === "done" ? t("timer.done") : display}
      </span>
    </div>
  );
}
