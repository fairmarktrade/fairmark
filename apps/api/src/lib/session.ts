export type MarketSessionPhase =
  | "US_REGULAR"
  | "EXTENDED_23_5"
  | "DAILY_PAUSE"
  | "WEEKEND_GAP";

export interface MarketSessionStatus {
  phase: MarketSessionPhase;
  label: string;
  detail: string;
  tradFiOpen: boolean;
  solanaAlwaysOpen: true;
  etTimeLabel: string;
  nextTransitionIso: string;
  nextTransitionLabel: string;
}

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function computeNextTransition(
  now: Date,
  weekday: string,
  hour: number,
  minute: number,
  second: number,
  targetDayOffset: number,
  targetHour: number,
  targetMinute: number
): string {
  const curSec = hour * 3600 + minute * 60 + second;
  const targetSec = targetDayOffset * 86400 + targetHour * 3600 + targetMinute * 60;
  const deltaSec = Math.max(60, targetSec - curSec);
  return new Date(now.getTime() + deltaSec * 1000).toISOString();
}

/**
 * Computes current US equities 23/5 session status (effective Dec 6, 2026:
 * Sun 21:00 ET -> Fri 20:00 ET continuous, with nightly 20:00-21:00 ET pause).
 */
export function getMarketSessionStatus(now = new Date()): MarketSessionStatus {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  const hourRaw = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  const second = Number(parts.find((p) => p.type === "second")?.value ?? "0");
  const minutesOfDay = hour * 60 + minute;
  const etTimeLabel = `${weekday} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ET`;

  const isSat = weekday === "Sat";
  const isSunBeforeOpen = weekday === "Sun" && hour < 21;
  const isFriAfterClose = weekday === "Fri" && hour >= 20;

  if (isSat || isSunBeforeOpen || isFriAfterClose) {
    const dayIdx = WEEKDAY_INDEX[weekday] ?? 6;
    const daysToSun = (7 - dayIdx) % 7;
    return {
      phase: "WEEKEND_GAP",
      label: "Weekend Gap",
      detail: "Wall St closed — Solana RWA & perps pricing live 24/7",
      tradFiOpen: false,
      solanaAlwaysOpen: true,
      etTimeLabel,
      nextTransitionIso: computeNextTransition(now, weekday, hour, minute, second, daysToSun, 21, 0),
      nextTransitionLabel: "23/5 opens",
    };
  }

  if (hour === 20) {
    return {
      phase: "DAILY_PAUSE",
      label: "23/5 Daily Pause",
      detail: "Nasdaq/NYSE 20:00–21:00 ET pause — Solana live",
      tradFiOpen: false,
      solanaAlwaysOpen: true,
      etTimeLabel,
      nextTransitionIso: computeNextTransition(now, weekday, hour, minute, second, 0, 21, 0),
      nextTransitionLabel: "23/5 resumes",
    };
  }

  const isRegularHours =
    weekday !== "Sun" && minutesOfDay >= 9 * 60 + 30 && minutesOfDay < 16 * 60;

  if (isRegularHours) {
    return {
      phase: "US_REGULAR",
      label: "US Cash Open",
      detail: "Primary NYSE/Nasdaq session live alongside Solana",
      tradFiOpen: true,
      solanaAlwaysOpen: true,
      etTimeLabel,
      nextTransitionIso: computeNextTransition(now, weekday, hour, minute, second, 0, 16, 0),
      nextTransitionLabel: "Cash closes",
    };
  }

  const beforeCashOpen = weekday !== "Sun" && minutesOfDay < 9 * 60 + 30;
  const nextTransitionIso = beforeCashOpen
    ? computeNextTransition(now, weekday, hour, minute, second, 0, 9, 30)
    : weekday === "Sun"
      ? computeNextTransition(now, weekday, hour, minute, second, 1, 9, 30)
      : computeNextTransition(now, weekday, hour, minute, second, 0, 20, 0);
  const nextTransitionLabel =
    beforeCashOpen || weekday === "Sun" ? "US cash open" : "Daily pause";

  return {
    phase: "EXTENDED_23_5",
    label: "23/5 Overnight",
    detail: "Off-hours 23/5 session — watch venue spreads closely",
    tradFiOpen: true,
    solanaAlwaysOpen: true,
    etTimeLabel,
    nextTransitionIso,
    nextTransitionLabel,
  };
}
