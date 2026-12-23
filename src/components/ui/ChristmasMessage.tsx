import { X } from "lucide-react";
import { useEffect } from "react";

interface Props {
  message: { id: number; text: string } | null;
  onClose: () => void;
}

/** Message révélé par l'étoile. Se retire seul. */
export function ChristmasMessage({ message, onClose }: Props) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onClose, 8000);
    return () => window.clearTimeout(timer);
  }, [message, onClose]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 z-40 flex justify-center">
      {message && (
        <div
          key={message.id}
          className="rise-in glass bg-navy/92! pointer-events-auto flex max-w-xl items-start gap-3 rounded-2xl py-4 pr-2 pl-5"
        >
          <p className="py-1 text-base leading-relaxed text-snow">{message.text}</p>
          <button type="button" onClick={onClose} aria-label="Fermer le message" className="grid size-11 shrink-0 place-items-center rounded-full text-mist hover:bg-white/10 hover:text-snow">
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
