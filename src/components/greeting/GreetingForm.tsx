import { useCallback, useState } from "react";
import { Star, X, Send, Loader2 } from "lucide-react";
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
      className="relative px-4 py-16 sm:px-6 lg:px-8 bg-[#050609]"
    >
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[700px] h-[700px] bg-rose-900/20 rounded-full blur-[128px]" />
        <div className="absolute bottom-0 right-1/4 w-[700px] h-[700px] bg-amber-900/20 rounded-full blur-[128px]" />
      </div>

      <div className="max-w-2xl mx-auto">
        <div className="mb-8 flex items-center gap-2">
          <Star className="size-5 text-rose-400 animate-bounce drop-shadow-[0_0_10px_rgba(236,72,153,0.7)]" />
          <span className="text-rose-400 text-xs font-semibold tracking-widest uppercase">
            module de vœux
          </span>
          <Star className="size-5 text-rose-400 animate-bounce drop-shadow-[0_0_10px_rgba(236,72,153,0.7)]" style={{ animationDelay: "0.2s" }} />
        </div>

        <h2
          className="text-[clamp(1.5rem,4vw,2rem)] font-bold tracking-tight text-white mb-4"
        >
          Envoie un peu de magie à quelqu&apos;en<span className="text-white">✨</span>
        </h2>
        <p className="text-slate-400 text-sm leading-relaxed mb-10">
          Rédige un message de Noël personnalisé. Il recevra un lien unique pour
          découvrir sa surprise.
        </p>

        {step === "form" ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="recipientName"
                  className="block text-sm font-medium text-slate-300 mb-2"
                >
                  Nom du destinataire <span className="text-rose-400">*</span>
                </label>
                <input
                  id="recipientName"
                  autoComplete="name"
                  value={recipientName}
                  onChange={(e) => handleChange("recipientName", e.target.value)}
                  placeholder="Ahmed"
                  className={`w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/50 focus:border-transparent transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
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
                  className="block text-sm font-medium text-slate-300 mb-2"
                >
                  Votre nom <span className="text-rose-400">*</span>
                </label>
                <input
                  id="senderName"
                  autoComplete="name"
                  value={senderName}
                  onChange={(e) => handleChange("senderName", e.target.value)}
                  placeholder="Odilon"
                  className={`w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/50 focus:border-transparent transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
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
                  className="block text-sm font-medium text-slate-300 mb-2"
                >
                  Message personnalisé
                </label>
                <textarea
                  id="message"
                  value={message}
                  onChange={(e) => handleChange("message", e.target.value)}
                  placeholder="Laissez un mot doux…"
                  rows={4}
                  className={`w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/50 focus:border-transparent transition-all disabled:opacity-60 disabled:cursor-not-allowed resize-none ${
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
                  className="rounded-lg bg-rose-900/40 border border-rose-500/50 px-5 py-4 text-rose-300 text-sm flex items-center gap-3 animate-pulse"
                >
                  <X className="size-5" aria-hidden />
                  {creatingError}
                  <button
                    onClick={clearError}
                    className="ml-auto text-rose-400 hover:text-rose-300"
                    aria-label="Fermer l'erreur"
                  >
                    <X className="size-5" />
                  </button>
                </div>
              )}
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={creating}
                className="w-full btn-gold px-10 py-4.5 rounded-xl font-bold text-[#1b1204] tracking-wider shadow-[0_0_35px_rgba(255,216,138,0.5)] hover:shadow-[0_0_55px_rgba(255,216,138,0.7)] hover:scale-[1.02] transition-all group relative overflow-hidden"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {creating ? (
                    <>
                      <Loader2 className="size-5 animate-spin" />
                      Génération…
                    </>
                  ) : (
                    <>
                      <Send className="size-5" />
                      Générer le lien et partager
                    </>
                  )}
                </span>
                <span className="absolute -inset-1 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 rounded-xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </button>
              <p className="text-xs text-slate-500 text-center mt-3">
                Le destinataire et votre nom sont obligatoires.
              </p>
            </div>
          </form>
        ) : (
          <div className="text-center animate-in fade-in slide-in-from-top-4 duration-700">
            <h3 className="text-[clamp(1.25rem,3vw,1.5rem)] font-bold text-white mb-4">
              Aperçu de vos vœux
            </h3>
            <div className="max-w-lg mx-auto rounded-3xl bg-white/8 border border-white/12 p-8 sm:p-12 backdrop-blur-xl shadow-2xl mb-8">
              <h4 className="text-rose-400 font-bold tracking-wider text-sm uppercase mb-3">
                Joyeux Noël, {recipientName.trim()} !
              </h4>
              <p className="text-white text-lg leading-relaxed italic mb-4">
                {previewMessage}
              </p>
              <p className="text-slate-300 text-sm font-medium">
                De la part de <span className="text-white font-bold">{senderName.trim()}</span>.
              </p>
            </div>
            <button
              onClick={resetForm}
              className="px-8 py-3 rounded-xl border border-white/10 bg-transparent text-slate-300 hover:bg-white/10 hover:text-white transition-all"
            >
              Modifier le message
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
