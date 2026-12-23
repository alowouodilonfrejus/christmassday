import { useCallback, useState } from "react";
import { X, Send, Loader2 } from "lucide-react";
import type { GreetingCreateRequest } from "../../types/greeting";
import {
  DEFAULT_GREETING_MESSAGE,
  GREETING_VALIDATION_LIMITS,
  useGreetings,
  validateGreetingForm,
} from "../../hooks/useGreetings";

interface GreetingFormProps {
  onSuccess: (data: {
    link: string;
    publicId: string;
    senderName: string;
    recipientName: string;
    message: string;
  }) => void;
}

/** Section : « Envoie un peu de magie à quelqu'un ✨ » */
export function GreetingForm({ onSuccess }: GreetingFormProps) {
  const [step, setStep] = useState<"form" | "preview">("form");
  const [senderName, setSenderName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<ReturnType<typeof validateGreetingForm>>(
    null,
  );
  const { create, creating, creatingError, clearError } = useGreetings();

  const handleChange = useCallback(
    (key: "senderName" | "recipientName" | "message", value: string) => {
      if (key === "senderName") setSenderName(value);
      else if (key === "recipientName") setRecipientName(value);
      else setMessage(value);
      setErrors((prev) => {
        if (!prev) return null;
        const next = { ...prev };
        delete next[key];
        return Object.keys(next).length ? next : null;
      });
    },
    [],
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const errs = validateGreetingForm(senderName, recipientName, message);
      if (errs) {
        setErrors(errs);
        return;
      }

      const data: GreetingCreateRequest = {
        senderName: senderName.trim(),
        recipientName: recipientName.trim(),
        message: message.trim() || DEFAULT_GREETING_MESSAGE,
      };

      const response = await create(data);
      if (response) {
        setStep("preview");
        onSuccess({
          link: response.link,
          publicId: response.publicId,
          senderName: data.senderName,
          recipientName: data.recipientName,
          message: data.message,
        });
      }
    },
    [senderName, recipientName, message, create, onSuccess],
  );

  const resetForm = useCallback(() => {
    setSenderName("");
    setRecipientName("");
    setMessage("");
    setErrors(null);
    setStep("form");
  }, []);

  const previewMessage = message.trim() || DEFAULT_GREETING_MESSAGE;

  return (
    <section
      id="envoie-magie"
      className="relative px-4 py-12 sm:px-6 lg:px-8 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent"
    >
      <div className="max-w-2xl mx-auto">
        {step === "form" ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            <h2
              className="text-[clamp(1.25rem,3vw,1.75rem)] font-semibold tracking-tight text-white"
            >
              Envoie un peu de magie à quelqu&apos;en<span className="text-white">✨</span>
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              Rédige un message de Noël personnalisé. Il recevra un lien unique
              pour découvrir sa surprise.
            </p>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="recipientName"
                  className="block text-sm font-medium text-slate-200 mb-1"
                >
                  Nom du destinataire <span className="text-rose-400">*</span>
                </label>
                <input
                  id="recipientName"
                  autoComplete="name"
                  value={recipientName}
                  onChange={(e) => handleChange("recipientName", e.target.value)}
                  placeholder="Charlyze"
                  className={`w-full px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/50 focus:border-transparent transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                    errors?.recipientName ? "border-rose-500" : ""
                  }`}
                  disabled={creating}
                  maxLength={GREETING_VALIDATION_LIMITS.recipientName}
                />
                {errors?.recipientName && (
                  <p className="mt-1 text-xs text-rose-400">
                    {errors.recipientName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="senderName"
                  className="block text-sm font-medium text-slate-200 mb-1"
                >
                  Votre nom <span className="text-rose-400">*</span>
                </label>
                <input
                  id="senderName"
                  autoComplete="name"
                  value={senderName}
                  onChange={(e) => handleChange("senderName", e.target.value)}
                  placeholder="Odilon"
                  className={`w-full px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/50 focus:border-transparent transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                    errors?.senderName ? "border-rose-500" : ""
                  }`}
                  disabled={creating}
                  maxLength={GREETING_VALIDATION_LIMITS.senderName}
                />
                {errors?.senderName && (
                  <p className="mt-1 text-xs text-rose-400">{errors.senderName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="block text-sm font-medium text-slate-200 mb-1"
                >
                  Message personnalisé
                </label>
                <textarea
                  id="message"
                  value={message}
                  onChange={(e) => handleChange("message", e.target.value)}
                  placeholder="Laissez un mot doux…"
                  rows={4}
                  className={`w-full px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/50 focus:border-transparent transition-all disabled:opacity-60 disabled:cursor-not-allowed resize-none ${
                    errors?.message ? "border-rose-500" : ""
                  }`}
                  disabled={creating}
                  maxLength={GREETING_VALIDATION_LIMITS.message}
                />
                {errors?.message && (
                  <p className="mt-1 text-xs text-rose-400">{errors.message}</p>
                )}
                <p className="mt-1 text-xs text-slate-500">
                  {message.length}/{GREETING_VALIDATION_LIMITS.message} caractères
                </p>
              </div>

              {creatingError && (
                <div
                  role="alert"
                  className="rounded-lg bg-rose-900/20 border border-rose-500/30 px-4 py-3 text-rose-300 text-sm flex items-center gap-2 animate-pulse"
                >
                  <X className="size-4" aria-hidden />
                  {creatingError}
                  <button
                    onClick={clearError}
                    className="ml-auto text-rose-400 hover:text-rose-300"
                    aria-label="Fermer l'erreur"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="submit"
                  disabled={creating}
                  className="w-full sm:w-auto btn-gold px-8 py-3.5 rounded-xl font-semibold text-white tracking-wider shadow-[0_0_20px_rgba(255,216,138,0.35)] hover:shadow-[0_0_30px_rgba(255,216,138,0.55)] transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {creating ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Génération…
                    </>
                  ) : (
                    <>
                      <Send className="size-4" />
                      Générer le lien et partager
                    </>
                  )}
                </button>
                <p className="text-xs text-slate-400 self-center sm:self-auto">
                  Le destinataire est obligatoire. Votre nom aussi.
                </p>
              </div>
            </div>
          </form>
        ) : (
          <div className="text-center animate-in fade-in slide-in-from-top-4 duration-500">
            <h2 className="text-[clamp(1.25rem,3vw,1.75rem)] font-semibold tracking-tight text-white mb-4">
              Aperçu de vos vœux
            </h2>
            <div className="max-w-lg mx-auto rounded-2xl bg-white/5 border border-white/10 p-8 sm:p-12 shadow-2xl backdrop-blur-sm">
              <h3 className="text-rose-400 font-semibold tracking-wider text-sm uppercase mb-2">
                Joyeux Noël, {recipientName.trim()} !
              </h3>
              <p className="text-white text-lg leading-relaxed mb-6 italic">
                {previewMessage}
              </p>
              <p className="text-slate-300 text-sm font-medium">
                De la part de <span className="text-white font-semibold">{senderName.trim()}</span>.
              </p>
            </div>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={resetForm}
                className="px-6 py-2.5 rounded-xl border border-slate-700 bg-transparent text-slate-300 hover:bg-white/5 hover:text-white transition-all"
              >
                Modifier le message
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
