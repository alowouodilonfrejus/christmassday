import { useCallback, useEffect, useMemo, useState } from "react";
import { soundEngine } from "../audio/soundEngine";

const KEY = "christmas-galaxy:volume";

function readVolume() {
  try {
    const v = Number(localStorage.getItem(KEY) ?? 0.7);
    return v > 0 && v <= 1 ? v : 0.7;
  } catch {
    return 0.7;
  }
}

/** Le son est toujours coupé à l'arrivée : seul le volume est mémorisé. */
export function useSoundManager() {
  const [enabled, setEnabled] = useState(false);
  const [volume, setVolumeState] = useState(readVolume);

  useEffect(() => {
    const onVisibility = () => soundEngine.setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      soundEngine.disable();
    };
  }, []);

  const enable = useCallback(async (withMusic: boolean) => {
    soundEngine.setVolume(readVolume());
    const ok = await soundEngine.enable();
    setEnabled(ok);
    if (ok && withMusic) soundEngine.startMusic();
    return ok;
  }, []);

  const disable = useCallback(() => {
    soundEngine.disable();
    setEnabled(false);
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    soundEngine.setVolume(v);
    try {
      localStorage.setItem(KEY, String(v));
    } catch {
      /* stockage indisponible : le volume reste valable pour cette visite */
    }
  }, []);

  return useMemo(
    () => ({ enabled, volume, enable, disable, setVolume }),
    [enabled, volume, enable, disable, setVolume],
  );
}
export type SoundManager = ReturnType<typeof useSoundManager>;
