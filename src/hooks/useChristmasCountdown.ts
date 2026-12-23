import { useEffect, useState } from "react";
import type { CountdownValue } from "../types/christmas";

/** Minuit à Porto-Novo (UTC+1 toute l'année, sans heure d'été). */
const CHRISTMAS = Date.parse("2026-12-25T00:00:00+01:00");

function compute(): CountdownValue {
  const left = Math.max(0, Math.ceil((CHRISTMAS - Date.now()) / 1000));
  return {
    days: Math.floor(left / 86400),
    hours: Math.floor(left / 3600) % 24,
    minutes: Math.floor(left / 60) % 60,
    seconds: left % 60,
    arrived: left === 0,
  };
}

export function useChristmasCountdown() {
  const [value, setValue] = useState(compute);
  useEffect(() => {
    let timer = 0;
    // Recalé sur le début de chaque seconde pour ne jamais en sauter une.
    const next = () => {
      const v = compute();
      setValue(v);
      if (!v.arrived) timer = window.setTimeout(next, 1005 - (Date.now() % 1000));
    };
    next();
    return () => window.clearTimeout(timer);
  }, []);
  return value;
}
