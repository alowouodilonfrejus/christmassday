import { Share2, Mail, Link as LinkIcon } from "lucide-react";
import { CopyLinkButton } from "./CopyLinkButton";

interface SocialButtonProps {
  label: string;
  href?: string;
  icon: React.ReactNode;
  color: string;
  onClick?: (e: React.MouseEvent) => void;
  target?: string;
}

/** Bouton individuel pour un réseau social. */
function SocialButton({
  label,
  href,
  icon,
  color,
  onClick,
  target = "_blank",
}: SocialButtonProps) {
  const handleClick = (e: React.MouseEvent) => {
    if (onClick) {
      onClick(e);
      return;
    }
    window.open(href, target, "noopener,noreferrer");
  };

  return (
    <button
      onClick={handleClick}
      className={`w-full flex items-center gap-3 px-5 py-3 rounded-xl border border-white/10 bg-white/5 text-white text-sm font-medium hover:bg-white/10 hover:border-white/20 transition-all focus:outline-none focus:ring-2 focus:ring-${color}/50 group`}
    >
      <span className={`size-5 shrink-0 ${color}`}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

interface SocialShareButtonsProps {
  link: string;
  recipientName: string;
  senderName: string;
  message: string;
  onClose: () => void;
}

/**
 * Fenêtre de partage social moderne.
 * Utilise Web Share API quand disponible, avec des URLs de partage dédiées
 * et un fallback copie-presse-papiers.
 * Instagram, Snapchat et Messenger ne permettent pas le publipostage direct
 * depuis un site web : on propose la copie du lien ou le partage natif.
 */
export function SocialShareButtons({
  link,
  recipientName,
  senderName,
  message,
  onClose,
}: SocialShareButtonsProps) {
  const text = `JOYEUX NOËL, ${recipientName}! ${message} — De la part de ${senderName}.`;
  const whatsappText = encodeURIComponent(`${text}\n\n${link}`);
  const facebookUrl = encodeURIComponent(link);

  const hasWebShare = typeof navigator.share === "function";

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/10 bg-white/8 p-8 sm:p-12 backdrop-blur-xl shadow-2xl animate-in fade-in zoom-in duration-300"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
      >
        <h2 id="share-modal-title" className="text-xl font-bold text-white mb-1">
          Ton message est prêt !
        </h2>
        <p className="text-slate-300 text-sm mb-8">
          Choisis comment tu souhaites partager tes vœux.
        </p>

        <div className="space-y-3 mb-8">
          {hasWebShare ? (
            <SocialButton
              label="Partager (natif)"
              icon={<Share2 className="size-5" />}
              color="text-blue-400"
              onClick={(e) => {
                e.preventDefault();
                navigator
                  .share({ title: "Une surprise de Noël", text, url: link })
                  .catch(() => {
                    // L'utilisateur a annulé ou le partage a échoué
                  });
              }}
            />
          ) : null}

          <SocialButton
            label="WhatsApp"
            icon={<span className="text-emerald-500">💬</span>}
            color="text-emerald-500"
            href={`https://wa.me/?text=${whatsappText}`}
          />

          <SocialButton
            label="Facebook"
            icon={<span className="text-blue-500">📘</span>}
            color="text-blue-500"
            href={`https://www.facebook.com/sharer/sharer.php?u=${facebookUrl}`}
          />

          <SocialButton
            label="Telegram"
            icon={<span className="text-blue-500">✈️</span>}
            color="text-blue-500"
            href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`}
          />

          <SocialButton
            label="Messenger"
            icon={<span className="text-blue-500">💬</span>}
            color="text-blue-500"
            href={`https://www.facebook.com/dialog/send?link=${facebookUrl}&app_id=1234567890`}
          />

          <SocialButton
            label="Instagram / Snapchat"
            icon={<LinkIcon className="size-5" />}
            color="text-rose-400"
            onClick={(e) => {
              e.preventDefault();
              navigator.clipboard.writeText(link).catch(() => {});
            }}
          />

          <SocialButton
            label="E-mail"
            icon={<Mail className="size-5" />}
            color="text-slate-400"
            href={`mailto:?subject=${encodeURIComponent(`Une surprise de Noël pour ${recipientName}`)}&body=${encodeURIComponent(`${text}\n\n${link}`)}`}
          />
        </div>

        <div className="border-t border-white/10 pt-8">
          <CopyLinkButton link={link} />
        </div>

        <button
          onClick={onClose}
          className="mt-8 w-full py-3.5 rounded-xl border border-white/10 bg-transparent text-slate-400 hover:bg-white/10 hover:text-white transition-all"
        >
          Fermer
        </button>
      </div>
    </>
  );
}
