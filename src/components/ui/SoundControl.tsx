import { Volume2, VolumeX } from "lucide-react";
import type { SoundManager } from "../../hooks/useSoundManager";

export function SoundControl({ sound }: { sound: SoundManager }) {
  const { enabled, volume, enable, disable, setVolume } = sound;
  return (
    <div className="flex items-center">
      <button
        type="button"
        className="btn-quiet"
        aria-pressed={enabled}
        aria-label={enabled ? "Couper le son" : "Activer le son"}
        onClick={() => (enabled ? disable() : void enable(true))}
      >
        {enabled ? <Volume2 className="size-4 text-gold" aria-hidden /> : <VolumeX className="size-4" aria-hidden />}
        {enabled ? "Son activé" : "Activer le son"}
      </button>
      {enabled && (
        <input
          type="range"
          className="volume mr-2 h-11 w-20"
          min={0.05}
          max={1}
          step={0.05}
          value={volume}
          aria-label="Volume"
          onChange={(e) => setVolume(Number(e.target.value))}
        />
      )}
    </div>
  );
}
