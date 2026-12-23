import gsap from "gsap";
import { useCallback, useEffect, useRef, useState } from "react";
import { Routes, Route } from "react-router-dom";
import { soundEngine } from "./audio/soundEngine";
import { AppFooter } from "./components/layout/AppFooter";
import { AppHeader } from "./components/layout/AppHeader";
import { FinalSection } from "./components/sections/FinalSection";
import { HeroSection } from "./components/sections/HeroSection";
import { MagicSection } from "./components/sections/MagicSection";
import { WishesSection } from "./components/sections/WishesSection";
import { ChristmasScene } from "./components/three/ChristmasScene";
import { ChristmasMessage } from "./components/ui/ChristmasMessage";
import { IntroControls } from "./components/ui/IntroControls";
import { GreetingForm } from "./components/greeting/GreetingForm";
import { SocialShareButtons } from "./components/greeting/SocialShareButtons";
import { GreetingLanding } from "./components/greeting/GreetingLanding";
import { useChristmasAnimations } from "./hooks/useChristmasAnimations";
import { useChristmasIntro } from "./hooks/useChristmasIntro";
import { useChristmasWishes } from "./hooks/useChristmasWishes";
import { useSoundManager } from "./hooks/useSoundManager";
import { useThreeScene } from "./hooks/useThreeScene";
import type { MoodId } from "./types/christmas";

const MESSAGES = [
  "Que cette journée soit remplie de bonheur, de paix et d'amour. Joyeux Noël !",
  "Que chaque lumière de ce sapin vous rappelle quelqu'un qui pense à vous.",
  "Que la nuit soit douce, la table grande et le cœur léger. Joyeux Noël !",
  "Faites un vœu : cette étoile vient de l'entendre.",
];

/** Contenu principal de CHRISTMAS GALAXY (inchangé). */
function MainContent() {
  const { containerRef, engine, failed } = useThreeScene();
  const sound = useSoundManager();
  const intro = useChristmasIntro(engine, sound);
  const { wishes, add, remove, persisted } = useChristmasWishes();
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);
  const [starTouched, setStarTouched] = useState(false);
  const clicks = useRef(0);
  const lastFinale = useRef(0);
  const launchPoint = useRef<{ x: number; y: number } | null>(null);

  const ready = failed || intro.phase === "done";

  // État du module de vœux personnalisés
  const [shareLink, setShareLink] = useState<string>("");
  const [shareSender, setShareSender] = useState<string>("");
  const [shareRecipient, setShareRecipient] = useState<string>("");
  const [shareMessage, setShareMessage] = useState<string>("");
  const [showShareModal, setShowShareModal] = useState(false);

  // Pas de défilement pendant l'introduction
  useEffect(() => {
    history.scrollRestoration = "manual";
    document.documentElement.style.overflow = ready ? "" : "hidden";
    if (!ready) window.scrollTo({ top: 0, behavior: "instant" });
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [ready]);

  const celebrate = useCallback(
    (count: number, delay: number, strength: number) => {
      if (!engine) return;
      gsap.delayedCall(delay, () => {
        engine.launchFireworks(count, 1.5).forEach((t) => soundEngine.explosion(t, strength));
      });
    },
    [engine],
  );

  const touchStar = useCallback(() => {
    if (!engine) return;
    engine.starBurst();
    soundEngine.chime(6);
    soundEngine.explosion(0, 0.7);
    celebrate(5, 0.35, 0.7);
    setStarTouched(true);
    setMessage({ id: Date.now(), text: MESSAGES[clicks.current++ % MESSAGES.length] });
  }, [celebrate, engine]);

  useEffect(() => {
    if (!engine) return;
    engine.events.onTree = () => {
      engine.treeWave();
      soundEngine.chime(4);
    };
    return () => {
      engine.events.onTree = undefined;
    };
  }, [engine]);

  const changeMood = useCallback(
    (mood: MoodId | null) => {
      engine?.setMood(mood);
      if (mood) soundEngine.chime(2);
    },
    [engine],
  );

  useEffect(() => {
    engine?.syncWishes(wishes.map((w) => w.id), launchPoint.current);
    launchPoint.current = null;
  }, [engine, wishes]);

  const sendWish = (name: string, text: string, from: { x: number; y: number }) => {
    launchPoint.current = from;
    add(name, text);
    engine?.treeWave();
    soundEngine.chime(5);
  };

  const finale = useCallback(() => {
    const now = Date.now();
    if (!engine?.interactive || now - lastFinale.current < 9000) return;
    lastFinale.current = now;
    celebrate(5, 0.1, 0.5);
  }, [celebrate, engine]);
  useChristmasAnimations(engine, ready, finale);

  const closeMessage = useCallback(() => setMessage(null), []);
  const replay = () => {
    setMessage(null);
    intro.replay();
  };

  // Écoute l'événement envoyé par GreetingLanding pour revenir à l'expérience principale
  useEffect(() => {
    const onDiscover = () => {
      setShareLink("");
      setShareSender("");
      setShareRecipient("");
      setShareMessage("");
      setShowShareModal(false);
      window.location.href = "/";
    };
    window.addEventListener("christmas:discover-galaxy", onDiscover);
    return () => window.removeEventListener("christmas:discover-galaxy", onDiscover);
  }, []);

  const handleGreetingSuccess = useCallback((data: {
    link: string;
    publicId: string;
    senderName: string;
    recipientName: string;
    message: string;
  }) => {
    setShareLink(data.link);
    setShareSender(data.senderName);
    setShareRecipient(data.recipientName);
    setShareMessage(data.message);
    setShowShareModal(true);
  }, []);

  return (
    <>
      <ChristmasScene
        containerRef={containerRef}
        engine={engine}
        failed={failed}
        interactive={ready}
        hint={!starTouched}
        onStar={touchStar}
      />
      <AppHeader visible={ready} sound={sound} onReplay={failed ? undefined : replay} />
      {!failed && <IntroControls intro={intro} />}
      <main className={`pointer-events-none relative z-10 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`} inert={!ready}>
        <HeroSection engine={engine} visible={ready} />
        <MagicSection onMood={changeMood} />
        <WishesSection
          wishes={wishes}
          persisted={persisted}
          onSend={sendWish}
          onRemove={remove}
          onShow={(id) => {
            engine?.pulseWish(id);
            soundEngine.chime(2);
          }}
        />
        <FinalSection />
        <AppFooter />
      </main>
      <ChristmasMessage message={message} onClose={closeMessage} />

      {/* Section module de vœux : formulaire + modal de partage */}
      <GreetingForm onSuccess={handleGreetingSuccess} />
      {shareLink && showShareModal && (
        <SocialShareButtons
          link={shareLink}
          recipientName={shareRecipient}
          senderName={shareSender}
          message={shareMessage}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <>
      <Routes>
        {/* Route principale : expérience CHRISTMAS GALAXY */}
        <Route path="/" element={<MainContent />} />

        {/* Route de réception : /greeting/:publicId */}
        <Route path="/greeting/:publicId" element={<GreetingLanding />} />
      </Routes>
    </>
  );
}
