import { Send, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { validateWish, WISH_LIMITS, type WishErrors } from "../../hooks/useChristmasWishes";
import type { Wish } from "../../types/christmas";

interface Props {
  wishes: Wish[];
  persisted: boolean;
  onSend: (name: string, message: string, from: { x: number; y: number }) => void;
  onRemove: (id: string) => void;
  onShow: (id: string) => void;
}

const PREVIEW = 3;
const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });

export function WishesSection({ wishes, persisted, onSend, onRemove, onShow }: Props) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<WishErrors>({});
  const [sent, setSent] = useState(false);
  const [all, setAll] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const messageField = useRef<HTMLTextAreaElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = validateWish(name, message);
    setErrors(found);
    if (found.name) return nameField.current?.focus();
    if (found.message) return messageField.current?.focus();
    const r = button.current!.getBoundingClientRect();
    onSend(name, message, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    setMessage("");
    setSent(true);
  };

  const shown = all ? wishes : wishes.slice(0, PREVIEW);

  return (
    <section id="voeux" className="relative flex min-h-svh items-center pt-[44svh] pb-24 wide:py-28 wide:px-[clamp(1.5rem,5vw,6rem)]">
      <div className="w-full px-5 bg-linear-to-b from-transparent via-night/85 via-[7rem] to-night/85 pt-14 pb-16 wide:bg-none wide:py-0 sm:px-8 wide:w-[50%] wide:max-w-2xl wide:px-0">
        <h2 data-reveal className="text-[clamp(2.25rem,5vw,4.5rem)] leading-[1.04] font-semibold tracking-[-0.03em] text-balance">
          Les vœux de Noël
        </h2>
        <p data-reveal className="mt-4 max-w-[44ch] text-base leading-relaxed text-mist sm:text-lg">
          Écrivez quelques mots. Ils deviendront une lumière en orbite autour du sapin.
        </p>

        <form data-reveal noValidate onSubmit={submit} className="glass pointer-events-auto mt-9 grid gap-5 rounded-2xl p-5 sm:p-7">
          <div>
            <label htmlFor="voeu-nom" className="mb-2 block text-sm font-medium">
              Nom ou pseudonyme
            </label>
            <input
              ref={nameField}
              id="voeu-nom"
              className="field"
              autoComplete="nickname"
              maxLength={WISH_LIMITS.name}
              value={name}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "voeu-nom-erreur" : undefined}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((x) => ({ ...x, name: undefined }));
              }}
            />
            {errors.name && (
              <p id="voeu-nom-erreur" className="mt-2 text-sm text-[#ff9aa5]">
                {errors.name}
              </p>
            )}
          </div>
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-4 text-sm">
              <label htmlFor="voeu-message" className="font-medium">
                Message de Noël
              </label>
              <span className="text-mist tabular-nums">
                {message.length} / {WISH_LIMITS.message}
              </span>
            </div>
            <textarea
              ref={messageField}
              id="voeu-message"
              className="field min-h-28 resize-y"
              maxLength={WISH_LIMITS.message}
              placeholder="Je souhaite..."
              value={message}
              aria-invalid={!!errors.message}
              aria-describedby={errors.message ? "voeu-message-erreur" : undefined}
              onChange={(e) => {
                setMessage(e.target.value);
                setSent(false);
                setErrors((x) => ({ ...x, message: undefined }));
              }}
            />
            {errors.message && (
              <p id="voeu-message-erreur" className="mt-2 text-sm text-[#ff9aa5]">
                {errors.message}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button ref={button} type="submit" className="btn-gold">
              <Send className="size-4" aria-hidden />
              Envoyer mes vœux
            </button>
            <p role="status" className="text-sm text-gold">
              {sent && "Votre vœu a rejoint la galaxie."}
            </p>
          </div>
          <p className="text-[0.8125rem] leading-relaxed text-mist">
            {persisted
              ? "Vos vœux restent sur cet appareil. Ils ne sont envoyés à personne."
              : "Votre navigateur bloque l'enregistrement : ces vœux disparaîtront à la fermeture de la page."}
          </p>
        </form>

        {wishes.length > 0 && (
          <div className="glass pointer-events-auto mt-4 rounded-2xl px-5 py-2 sm:px-7">
            <ul className="divide-y divide-white/10">
              {shown.map((w) => (
                <li key={w.id} className="rise-in flex items-start gap-2 py-4">
                  <button
                    type="button"
                    className="group min-w-0 flex-1 rounded-lg text-left"
                    onClick={() => onShow(w.id)}
                    title="Faire briller cette lumière"
                  >
                    <span className="block leading-relaxed break-words transition-colors group-hover:text-gold">{w.message}</span>
                    <span className="mt-1 block text-sm break-words text-mist">
                      {w.name}, {dateFormat.format(w.createdAt)}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Supprimer le vœu de ${w.name}`}
                    onClick={() => onRemove(w.id)}
                    className="-mr-3 grid size-11 shrink-0 place-items-center rounded-full text-mist hover:bg-white/10 hover:text-snow"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            {wishes.length > PREVIEW && (
              <button type="button" className="btn-quiet -ml-4 mb-2 text-gold" onClick={() => setAll(!all)}>
                {all ? "Réduire la liste" : `Voir les ${wishes.length} vœux`}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
