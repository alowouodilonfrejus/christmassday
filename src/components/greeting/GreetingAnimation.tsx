import { useEffect, useRef, useState } from "react";
import { Bell, Star } from "lucide-react";

interface GreetingAnimationProps {
  onComplete: () => void;
}

/**
 * Écran d'accueil immersif pour le destinataire.
 * Univers galactique : nébuleuse, étoiles filantes, particules lumineuses.
 */
export function GreetingAnimation({ onComplete }: GreetingAnimationProps) {
  const [phase, setPhase] = useState<"intro" | "ready">("intro");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  let animationFrame: number;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Nébuleuse de fond
    const nebulaGradient = ctx.createRadialGradient(
      window.innerWidth / 2,
      window.innerHeight / 3,
      0,
      window.innerWidth / 2,
      window.innerHeight / 3,
      window.innerWidth,
    );
    nebulaGradient.addColorStop(0, "#1a1633");
    nebulaGradient.addColorStop(0.35, "#0b0e1a");
    nebulaGradient.addColorStop(1, "#02040a");

    const stars = Array.from({ length: 150 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() * 2.5 + 0.5,
      alpha: Math.random(),
      alphaDir: Math.random() > 0.5 ? 1 : -1,
      speed: Math.random() * 0.003 + 0.001,
    }));

    const shootingStars: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
    }> = [];
    let nextShootingStar = 0;

    let time = 0;

    const draw = () => {
      time += 0.015;

      ctx.fillStyle = nebulaGradient;
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

      // Brume centrale (galaxie)
      const glow = ctx.createRadialGradient(
        window.innerWidth / 2,
        window.innerHeight / 3,
        0,
        window.innerWidth / 2,
        window.innerHeight / 3,
        window.innerWidth * 0.8,
      );
      glow.addColorStop(0, "rgba(139, 92, 246, 0.08)");
      glow.addColorStop(0.5, "rgba(139, 92, 246, 0.02)");
      glow.addColorStop(1, "rgba(139, 92, 246, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

      // Étoiles scintillantes
      ctx.fillStyle = "#ffffff";
      stars.forEach((s) => {
        s.alpha += s.alphaDir * 0.004 * s.speed;
        if (s.alpha <= 0.15) s.alphaDir = 1;
        if (s.alpha >= 1) s.alphaDir = -1;
        ctx.globalAlpha = s.alpha;
        ctx.beginPath();
        ctx.arc(s.x * window.innerWidth, s.y * window.innerHeight, s.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // Étoiles filantes
      if (time > nextShootingStar) {
        shootingStars.push({
          x: Math.random() * window.innerWidth * 0.7 + window.innerWidth * 0.1,
          y: Math.random() * window.innerHeight * 0.4,
          vx: Math.random() * 4 + 2,
          vy: Math.random() * 2 + 1,
          life: 0,
          maxLife: Math.random() * 60 + 40,
        });
        nextShootingStar = time + Math.random() * 3 + 1;
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const s = shootingStars[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life += 1;
        const progress = s.life / s.maxLife;
        ctx.globalAlpha = 1 - progress;
        ctx.strokeStyle = "#ffd88a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x - s.vx * 10, s.y - s.vy * 10);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
        if (progress >= 1 || s.x > window.innerWidth || s.y > window.innerHeight) {
          shootingStars.splice(i, 1);
        }
      }
      ctx.globalAlpha = 1;

      // Particules lumineuses flottantes
      ctx.fillStyle = "#ffd88a";
      for (let i = 0; i < 12; i++) {
        const px =
          window.innerWidth / 2 +
          Math.sin(time * 0.5 + i) * (80 + i * 25) +
          Math.cos(time * 0.3 + i) * 40;
        const py =
          window.innerHeight / 3 +
          Math.cos(time * 0.4 + i) * (50 + i * 18) +
          Math.sin(time * 0.2 + i) * 30;
        ctx.globalAlpha = 0.3 + 0.3 * Math.sin(time * 1.5 + i);
        ctx.beginPath();
        ctx.arc(px, py, Math.random() * 2 + 1, 0, Math.PI * 2);
        ctx.fill();
      }

      animationFrame = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPhase("ready");
    }, 1800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-40 bg-[#02040a]">
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full block"
        aria-hidden="true"
      />
      <div className="fixed inset-0 z-10 bg-black/20" />
      <div className="fixed inset-0 z-20 flex flex-col items-center justify-center text-white px-6">
        <div
          className="inline-flex items-center gap-2 mb-8 animate-pulse"
          style={{ animationDelay: "0.2s" }}
        >
          <Star className="size-6 text-rose-400 drop-shadow-[0_0_8px_rgba(236,72,153,0.6)]" />
          <span className="text-rose-300 text-xs font-semibold tracking-widest uppercase drop-shadow-[0_0_6px_rgba(0,0,0,0.8)]">
            surprise de noël
          </span>
          <Star
            className="size-6 text-rose-400 drop-shadow-[0_0_8px_rgba(236,72,153,0.6)]"
            style={{ animationDelay: "0.4s" }}
          />
        </div>

        <h1
          className="text-[clamp(1.75rem,6vw,3rem)] font-bold tracking-tight mb-6 leading-tight text-white drop-shadow-[0_0_12px_rgba(0,0,0,0.9)]"
          style={{ animationDelay: "0.4s" }}
        >
          Une surprise de Noël t&apos;attend…
        </h1>

        <p
          className="text-slate-300 text-sm max-w-xs mx-auto leading-relaxed mb-10 drop-shadow-[0_0_6px_rgba(0,0,0,0.9)]"
          style={{ animationDelay: "0.6s" }}
        >
          Clique pour découvrir le message qui t&apos;est destiné.
        </p>

        {phase === "ready" && (
          <button
            onClick={onComplete}
            className="inline-flex items-center gap-2 btn-gold px-9 py-4 rounded-xl font-semibold text-[#1b1204] tracking-wider shadow-[0_0_30px_rgba(255,216,138,0.5)] hover:shadow-[0_0_45px_rgba(255,216,138,0.7)] hover:scale-[1.02] transition-all"
            style={{ animationDelay: "0.8s" }}
          >
            Découvrir le message <Bell className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}
