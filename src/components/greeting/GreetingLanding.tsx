import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useGreetings } from "../../hooks/useGreetings";
import { setGreetingMeta } from "../../utils/greetingMeta";
import { GreetingAnimation } from "./GreetingAnimation";
import { GreetingMessage } from "./GreetingMessage";

/**
 * Page de réception : /greeting/:publicId
 *
 * Parcours du destinataire :
 * 1. Écran immersif d'accueil (galaxie, étoiles, nébuleuse)
 * 2. Révélation du nom et du message avec animations GSAP
 * 3. Bouton "Découvrir CHRISTMAS GALAXY" pour revenir à l'expérience principale
 */
export function GreetingLanding() {
  const { publicId } = useParams<{ publicId: string }>();
  const navigate = useNavigate();
  const { fetch, greeting, loading, error, isMock } = useGreetings();

  const [showMessage, setShowMessage] = useState(false);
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

  const handleDiscover = useCallback(() => {
    setShowMessage(true);
  }, []);

  const handleDiscoverGalaxy = useCallback(() => {
    navigate("/");
  }, [navigate]);

  if (loading && !greeting) {
    return (
      <div className="flex min-h-[60svh] items-center justify-center text-slate-400">
        Chargement de votre surprise…
      </div>
    );
  }

  if (error || !greeting) {
    if (showError) {
      return (
        <div className="min-h-[60svh] flex flex-col items-center justify-center text-center px-6">
          <h2 className="text-xl font-semibold text-white mb-3">
            Message introuvable
          </h2>
          <p className="text-slate-300 max-w-md mx-auto mb-6">
            {error || "Ce lien de vœux n'est plus valide ou a expiré."}
          </p>
          <button
            onClick={() => {
              setShowError(false);
              navigate("/");
            }}
            className="btn-gold px-7 py-2.5 rounded-xl font-semibold text-white"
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
    <div className="min-h-[60svh] bg-[#02040a] text-white">
      {!showMessage ? (
        <GreetingAnimation onComplete={handleDiscover} />
      ) : (
        <>
          <GreetingMessage
            greeting={{
              senderName: greeting.senderName,
              recipientName: greeting.recipientName,
              message: greeting.message,
            }}
            onDiscoverGalaxy={handleDiscoverGalaxy}
          />
          {isMock && (
            <div className="fixed bottom-4 left-4 z-50 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full text-[0.7rem] text-slate-400 backdrop-blur">
              Mode démo (localStorage)
            </div>
          )}
        </>
      )}
    </div>
  );
}
