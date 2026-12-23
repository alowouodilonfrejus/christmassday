import { useCallback, useState } from "react";
import { Clipboard, CheckCircle2 } from "lucide-react";

interface CopyLinkButtonProps {
  link: string;
}

/** Bouton « Copier le lien » avec retour visuel. */
export function CopyLinkButton({ link }: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = link;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Échec silencieux
      }
    }
  }, [link]);

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white hover:bg-white/10 hover:border-white/20 transition-all focus:outline-none focus:ring-2 focus:ring-white/30 group"
      aria-label="Copier le lien dans le presse-papiers"
    >
      {copied ? (
        <CheckCircle2 className="size-4 text-emerald-400" />
      ) : (
        <Clipboard className="size-4 text-white/80 group-hover:text-white" />
      )}
      <span className="text-sm font-medium">
        {copied ? "Lien copié avec succès !" : "Copier le lien"}
      </span>
    </button>
  );
}
