import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useGreetings } from "../../hooks/useGreetings";
import { setGreetingMeta } from "../../utils/greetingMeta";
import { Star, ArrowRight, Heart, Gift } from "lucide-react";

/**
 * Page de réception : /greeting/:publicId
 *
 * Vraie carte de vœux numérique premium, cohérente avec l'univers CHRISTMAS GALAXY.
 * - Fond bleu nuit profond avec dégradés lumineux et particules dorées
 * - Carte centrale en verre dépoli
 * - Bouton "OUVRIR MON CADEAU" avec animation d'ouverture
 * - Révélation du message complet après ouverture
 * - Responsive : ordinateur et mobile
 */
export function GreetingLanding() {
  const { publicId } = useParams<{ publicId: string }>();
  const navigate = useNavigate();
  const { fetch, greeting, loading, error, isMock } = useGreetings();

  const [opened, setOpened] = useState(false);
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    if (publicId) {
      fetch(publicId);
    }
  }, [publicId, fetch]);

  useEffect(() => {
    if (greeting && publicId) {
      setGreetingMeta(publicId, greeting.senderName, greeting.recipientName);
    }
  }, [greeting, publicId]);

  const handleOpenGift = useCallback(() => {
    setOpened(true);
  }, []);

  const handleBackHome = useCallback(() => {
    navigate("/");
  }, [navigate]);

  /* ---------- États de chargement / erreur ---------- */
  if (loading && !greeting) {
    return (
      <div className="min-h-[60svh] bg-[#02040a] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-400 text-xs">Chargement de votre surprise…</p>
        </div>
      </div>
    );
  }

  if (error || (!greeting && !loading)) {
    if (showError) {
      return (
        <div className="min-h-[60svh] bg-[#02040a] flex flex-col items-center justify-center text-center px-6">
          <div className="w-16 h-16 rounded-full bg-rose-900/30 border border-rose-500/30 flex items-center justify-center mb-4">
            <Star className="size-8 text-rose-400" />
          </div>
          <h2 className="text-xl font-bold text-white mb-3">
            Message introuvable
          </h2>
          <p className="text-slate-400 max-w-md mx-auto mb-6">
            {error || "Ce lien de vœux n'est plus valide ou a expiré."}
          </p>
          <button
            onClick={() => {
              setShowError(false);
              navigate("/");
            }}
            className="btn-gold px-8 py-3 rounded-xl font-bold text-white"
          >
            Retour à l'accueil
          </button>
        </div>
      );
    }
    setShowError(true);
    return null;
  }

  if (!greeting) {
    return null;
  }

  /* ---------- PAGE DE RÉCEPTION PREMIUM ---------- */
  return (
    <div className="min-h-[60svh] bg-gradient-to-b from-[#02040a] via-[#0a0a12] to-[#02040a] text-white overflow-hidden relative">
      {/* Particules dorées en arrière-plan */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div
          className="absolute top-1/3 left-1/4 w-[500px] h-[500px] bg-rose-500/10 rounded-full blur-[128px] animate-pulse"
        />
        <div
          className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[128px] animate-pulse"
          style={{ animationDelay: "2s" }}
        />
        <div
          className="absolute top-1/5 right-1/5 w-[300px] h-[300px] bg-emerald-500/10 rounded-full blur-[96px]"
          style={{ animationDelay: "4s" }}
        />
      </div>

      {/* Étoiles subtiles en arrière-plan */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 50 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              top: Math.random() * 100,
              left: Math.random() * 100,
              width: Math.random() * 3 + 1,
              height: Math.random() * 3 + 1,
              opacity: Math.random() * 0.6 + 0.2,
              animation: `twinkle ${Math.random() * 3 + 2}s infinite ease-in-out`,
              animationDelay: `${Math.random() * 5}s`,
            }}
          />
        ))}
        <style>
          {`
            @keyframes twinkle {
              0%, 100% { opacity: 0.2; transform: scale(1); }
              50% { opacity: 0.8; transform: scale(1.2); }
            }
          `}
        </style>
      </div>

      {/* Contenu principal */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-[60svh] px-4 sm:px-6 lg:px-8">

        {!opened ? (
          /* ÉTAT INITIAL : Carte fermée */
          <div className="w-full max-w-2xl animate-in fade-in zoom-in duration-700">
            <div className="mb-8 flex items-center justify-center gap-2">
              <Star className="size-6 text-rose-400 animate-pulse drop-shadow-[0_0_12px_rgba(236,72,153,0.8)]" />
              <span className="text-rose-300 text-xs font-bold tracking-widest uppercase drop-shadow-[0_0_8px_rgba(0,0,0,0.9)]">
                surprise de noël
              </span>
              <Star className="size-6 text-rose-400 animate-pulse drop-shadow-[0_0_12px_rgba(236,72,153,0.8)]" style={{ animationDelay: "0.2s" }} />
            </div>

            <h1 className="text-[clamp(1.75rem,6vw,2.75rem)] font-black text-white tracking-tighter leading-tight mb-10 text-center drop-shadow-[0_0_20px_rgba(0,0,0,0.9)]">
              Une surprise de Noël t&apos;attend…
            </h1>

            {/* Carte de vœux fermée */}
            <div
              className="relative max-w-lg mx-auto rounded-3xl bg-white/8 border border-white/12 p-10 sm:p-14 backdrop-blur-2xl shadow-2xl overflow-hidden group cursor-pointer hover:scale-[1.01] transition-transform duration-300"
              onClick={handleOpenGift}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleOpenGift();
              }}
            >
              {/* Décoration cadeau en haut */}
              <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-transparent via-rose-500/50 to-transparent" />
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1 h-4 bg-amber-400" />

              {/* Ruban doré */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-1">
                <Gift className="size-5 text-amber-400 drop-shadow-[0_0_8px_rgba(255,216,138,0.6)]" />
                <span className="text-amber-400 text-xs font-bold tracking-widest uppercase">
                  Cadeau de Noël
                </span>
              </div>

              <div className="mt-16 text-center space-y-4">
                <div className="flex items-center justify-center gap-2 text-rose-400 text-sm font-bold tracking-widest">
                  <Heart className="size-4 animate-bounce" style={{ animationDelay: "0.1s" }} />
                  <span>Pour toi,</span>
                  <Heart className="size-4 animate-bounce" style={{ animationDelay: "0.2s" }} />
                </div>

                <h2 className="text-[clamp(1.5rem,5vw,2rem)] font-bold text-white mb-4 drop-shadow-[0_0_15px_rgba(0,0,0,0.9)]">
                  Joyeux Noël,{" "}
                  <span className="text-rose-400 drop-shadow-[0_0_10px_rgba(236,72,153,0.6)]">
                    {greeting.recipientName}
                  </span>
                  !
                </h2>

                <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-8 drop-shadow-[0_0_8px_rgba(0,0,0,0.8)]">
                  {greeting.senderName} t&apos;a préparé un message spécial.
                  Découvre cette attention qui t&apos;est destinée.
                </p>

                {/* Bouton principal OUVRIR MON CADEAU */}
                <button
                  onClick={handleOpenGift}
                  className="relative inline-flex items-center gap-3 btn-gold px-12 py-5 rounded-2xl font-black text-[#1b1204] tracking-wider shadow-[0_0_50px_rgba(255,216,138,0.6)] hover:shadow-[0_0_70px_rgba(255,216,138,0.8)] hover:scale-[1.03] transition-all duration-300 group"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    Ouvrir mon cadeau <Gift className="size-6" />
                  </span>
                  <span className="absolute -inset-0.5 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ÉTAT OUVERT : Message complet révélé */
          <div className="w-full max-w-2xl animate-in fade-in zoom-in duration-700">
            <div className="mb-8 flex items-center justify-center gap-2">
              <Star className="size-6 text-rose-400 animate-bounce drop-shadow-[0_0_12px_rgba(236,72,153,0.8)]" />
              <span className="text-rose-300 text-xs font-bold tracking-widest uppercase drop-shadow-[0_0_8px_rgba(0,0,0,0.9)]">
                joyeux noël
              </span>
              <Star className="size-6 text-rose-400 animate-bounce drop-shadow-[0_0_12px_rgba(236,72,153,0.8)]" style={{ animationDelay: "0.2s" }} />
            </div>

            <h1 className="text-[clamp(1.75rem,6vw,2.75rem)] font-black text-white tracking-tighter leading-tight mb-10 text-center drop-shadow-[0_0_20px_rgba(0,0,0,0.9)]">
              Message pour{" "}
              <span className="text-rose-400 drop-shadow-[0_0_15px_rgba(236,72,153,0.6)]">
                {greeting.recipientName}
              </span>
            </h1>

            {/* Carte message ouverte */}
            <div className="relative max-w-lg mx-auto rounded-3xl bg-white/10 border border-white/12 p-8 sm:p-12 backdrop-blur-2xl shadow-2xl overflow-hidden">
              {/* Brille dorée derrière */}
              <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-rose-500/10 via-amber-500/5 to-transparent pointer-events-none" />

              <div className="relative z-10">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-bold tracking-widest uppercase mb-6">
                  <Gift className="size-4" />
                  <span>Message ouvert</span>
                </div>

                <h3 className="text-rose-400 font-bold text-sm tracking-widest uppercase mb-2">
                  Message de {greeting.senderName}
                </h3>

                <p className="text-white text-lg sm:text-xl leading-relaxed italic font-medium drop-shadow-[0_0_12px_rgba(0,0,0,0.9)] whitespace-pre-line">
                  {greeting.message}
                </p>

                <div className="mt-10 flex flex-col sm:flex-row sm:justify-end gap-4">
                  <div className="text-right sm:text-right">
                    <p className="text-slate-400 text-xs font-medium mb-1">
                      Avec toute mon affection,
                    </p>
                    <span className="text-white font-bold text-lg drop-shadow-[0_0_10px_rgba(0,0,0,0.8)]">
                      {greeting.senderName}
                    </span>
                  </div>
                  <Heart className="size-6 text-rose-400 animate-bounce drop-shadow-[0_0_10px_rgba(236,72,153,0.6)]" style={{ animationDelay: "0.3s" }} />
                </div>
              </div>
            </div>

            <div className="mt-14 text-center">
              <button
                onClick={handleBackHome}
                className="relative inline-flex items-center gap-3 btn-gold px-14 py-5 rounded-2xl font-black text-[#1b1204] tracking-wider shadow-[0_0_50px_rgba(255,216,138,0.6)] hover:shadow-[0_0_70px_rgba(255,216,138,0.8)] hover:scale-[1.03] transition-all duration-300 group"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  Retour à CHRISTMAS GALAXY <ArrowRight className="size-6" />
                </span>
                <span className="absolute -inset-0.5 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </button>
              <p className="mt-6 text-[10px] text-slate-500 drop-shadow-[0_0_6px_rgba(0,0,0,0.8)] tracking-wider uppercase">
                Créé avec amour pour Noël 2026.
              </p>
            </div>
          </div>
        )}

        {/* Badge mode démo */}
        {isMock && (
          <div className="absolute bottom-4 left-4 z-30 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full text-[10px] text-slate-400 backdrop-blur">
            Mode démo (localStorage)
          </div>
        )}
      </div>
    </div>
  );
}
