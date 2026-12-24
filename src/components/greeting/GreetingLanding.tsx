import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useGreetings } from "../../hooks/useGreetings";
import { setGreetingMeta } from "../../utils/greetingMeta";
import { Star, ArrowRight, Heart, Bell } from "lucide-react";

/**
 * Page de réception : /greeting/:publicId
 *
 * Parcours du destinataire :
 * 1. Écran immersif galaxie avec animation d'entrée
 * 2. Révélation du nom et du message avec animations typographiques GSAP
 * 3. Bouton "Découvrir CHRISTMAS GALAXY" pour revenir à l'expérience principale
 */
export function GreetingLanding() {
  const { publicId } = useParams<{ publicId: string }>();
  const navigate = useNavigate();
  const { fetch, greeting, loading, error, isMock } = useGreetings();

  const [revealed, setRevealed] = useState(false);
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

  const handleReveal = useCallback(() => {
    setRevealed(true);
  }, []);

  const handleDiscoverGalaxy = useCallback(() => {
    navigate("/");
  }, [navigate]);

  if (loading && !greeting) {
    return (
      <div className="min-h-[60svh] bg-[#02040a] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400 text-sm">Chargement de votre surprise…</p>
        </div>
      </div>
    );
  }

  if (error || !greeting) {
    if (showError) {
      return (
        <div className="min-h-[60svh] bg-[#02040a] flex flex-col items-center justify-center text-center px-6">
          <Star className="size-16 text-rose-500/30 mb-4" />
          <h2 className="text-xl font-semibold text-white mb-3">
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
            className="btn-gold px-8 py-3 rounded-xl font-semibold text-white"
          >
            Retour à l'accueil
          </button>
        </div>
      );
    }
    setShowError(true);
    return null;
  }

  return (
    <div className="min-h-[60svh] bg-[#02040a] text-white overflow-hidden relative">
      {/* Fond galaxie animé */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-rose-500/10 rounded-full blur-[128px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-[128px] animate-pulse" style={{ animationDelay: "2s" }} />
        <div className="absolute top-1/3 left-1/3 w-[400px] h-[400px] bg-emerald-500/10 rounded-full blur-[96px]" style={{ animationDelay: "4s" }} />
      </div>

      {/* Canvas étoiles */}
      <canvas
        className="absolute inset-0 z-0 w-full h-full block opacity-60"
        aria-hidden="true"
      />

      {!revealed ? (
        /* ÉCRAN D'ACCUEIL IMMERSIF */
        <div className="relative z-10 flex flex-col items-center justify-center text-white px-6 h-[60svh]">
          <div className="mb-8">
            <div className="flex items-center gap-2 animate-pulse">
              <Star className="size-6 text-rose-400 drop-shadow-[0_0_12px_rgba(236,72,153,0.8)]" />
              <span className="text-rose-300 text-xs font-semibold tracking-widest uppercase drop-shadow-[0_0_6px_rgba(0,0,0,0.8)]">
                surprise de noël
              </span>
              <Star className="size-6 text-rose-400 drop-shadow-[0_0_12px_rgba(236,72,153,0.8)]" style={{ animationDelay: "0.2s" }} />
            </div>
          </div>

          <h1 className="text-[clamp(1.75rem,7vw,3rem)] font-bold tracking-tight mb-6 leading-tight text-white drop-shadow-[0_0_16px_rgba(0,0,0,0.9)] animate-in fade-in zoom-in duration-700">
            Une surprise de Noël t&apos;attend…
          </h1>

          <p className="text-slate-300 text-sm max-w-xs mx-auto mb-10 leading-relaxed drop-shadow-[0_0_6px_rgba(0,0,0,0.8)] animate-in fade-in duration-700 delay-200">
            Clique pour découvrir le message qui t&apos;est destiné.
          </p>

          <button
            onClick={handleReveal}
            className="relative inline-flex items-center gap-3 btn-gold px-10 py-4 rounded-xl font-bold text-[#1b1204] tracking-wider shadow-[0_0_40px_rgba(255,216,138,0.6)] hover:shadow-[0_0_60px_rgba(255,216,138,0.8)] hover:scale-[1.03] transition-all group"
          >
            Découvrir le message <Bell className="size-5" />
            <span className="absolute -inset-1 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 rounded-xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </button>
        </div>
      ) : (
        /* PAGE DE RÉVÉLATION DU MESSAGE */
        <div className="relative z-10 flex flex-col items-center justify-center min-h-[60svh] px-6">
          <div className="mb-6 flex items-center gap-2">
            <Star className="size-5 text-rose-400 animate-bounce drop-shadow-[0_0_10px_rgba(236,72,153,0.7)]" />
            <span className="text-rose-300 text-[10px] font-bold tracking-widest uppercase drop-shadow-[0_0_6px_rgba(0,0,0,0.8)]">
              joyeux noël
            </span>
            <Star className="size-5 text-rose-400 animate-bounce drop-shadow-[0_0_10px_rgba(236,72,153,0.7)]" style={{ animationDelay: "0.2s" }} />
          </div>

          <h1 className="text-[clamp(1.75rem,6vw,2.75rem)] font-bold text-white tracking-tight leading-tight mb-8 drop-shadow-[0_0_16px_rgba(0,0,0,0.9)]">
            Joyeux Noël,{" "}
            <span className="text-rose-400 drop-shadow-[0_0_12px_rgba(236,72,153,0.6)]">
              {greeting.recipientName}
            </span>
            !
          </h1>

          {/* Carte de message en verre dépoli */}
          <div className="relative w-full max-w-lg">
            <div className="absolute -inset-1 bg-gradient-to-r from-rose-500/40 via-amber-500/20 to-emerald-500/40 rounded-3xl blur opacity-30 animate-pulse" />
            <div className="relative rounded-3xl bg-white/8 border border-white/12 p-8 sm:p-12 backdrop-blur-xl shadow-2xl overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
              <p className="text-white text-lg sm:text-xl leading-relaxed italic font-medium drop-shadow-[0_0_10px_rgba(0,0,0,0.8)] relative z-10">
                {greeting.message}
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-col sm:flex-row sm:justify-end gap-4">
            <div className="text-right sm:text-right">
              <p className="text-slate-400 text-sm font-medium mb-1">
                Avec toute mon affection,
              </p>
              <span className="text-white font-bold text-lg drop-shadow-[0_0_8px_rgba(0,0,0,0.8)]">
                {greeting.senderName}
              </span>
            </div>
            <Heart className="size-6 text-rose-400 animate-bounce drop-shadow-[0_0_10px_rgba(236,72,153,0.6)]" style={{ animationDelay: "0.3s" }} />
          </div>

          <div className="mt-12 text-center">
            <button
              onClick={handleDiscoverGalaxy}
              className="relative inline-flex items-center gap-3 btn-gold px-11 py-4 rounded-xl font-bold text-[#1b1204] tracking-wider shadow-[0_0_40px_rgba(255,216,138,0.6)] hover:shadow-[0_0_60px_rgba(255,216,138,0.8)] hover:scale-[1.03] transition-all group"
            >
              Découvrir CHRISTMAS GALAXY <ArrowRight className="size-5" />
              <span className="absolute -inset-1 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 rounded-xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </button>
            <p className="mt-5 text-xs text-slate-500 drop-shadow-[0_0_6px_rgba(0,0,0,0.8)]">
              Tu pourras revenir à ce message à tout moment via ce lien.
            </p>
          </div>
        </div>
      )}

      {/* Badge mode démo */}
      {isMock && (
        <div className="absolute bottom-4 left-4 z-50 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full text-[10px] text-slate-400 backdrop-blur">
          Mode démo (localStorage)
        </div>
      )}
    </div>
  );
}
