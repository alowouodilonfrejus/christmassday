import * as THREE from "three";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useGreetings } from "../../hooks/useGreetings";
import { setGreetingMeta } from "../../utils/greetingMeta";
import { Star, ArrowRight, Heart, Bell } from "lucide-react";

/**
 * Page de réception : /greeting/:publicId
 *
 * Expérience immersive complète avec Three.js :
 * - Galaxie 3D tournante en arrière-plan
 * - Révélation du nom et du message avec animations
 * - Bouton pour revenir à CHRISTMAS GALAXY
 */
export function GreetingLanding() {
  const { publicId } = useParams<{ publicId: string }>();
  const navigate = useNavigate();
  const { fetch, greeting, loading, error, isMock } = useGreetings();

  const [revealed, setRevealed] = useState(false);
  const [showError, setShowError] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

  /* ---------- Galaxie 3D Three.js ---------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      canvas.clientWidth / canvas.clientHeight || 1,
      0.1,
      1000,
    );
    camera.position.z = 60;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x02040a, 1);

    // Nébuleuse de fond (points colorés)
    const nebulaCount = 1500;
    const nebulaGeometry = new THREE.BufferGeometry();
    const nebulaPositions = new Float32Array(nebulaCount * 3);
    const nebulaColors = new Float32Array(nebulaCount * 3);

    for (let i = 0; i < nebulaCount * 3; i += 3) {
      nebulaPositions[i] = (Math.random() - 0.5) * 120;
      nebulaPositions[i + 1] = (Math.random() - 0.5) * 120;
      nebulaPositions[i + 2] = (Math.random() - 0.5) * 120;

      // Couleurs galaxie : rose, ambre, émeraude
      const hue = Math.random();
      if (hue < 0.4) {
        nebulaColors[i] = 0.9; nebulaColors[i + 1] = 0.3; nebulaColors[i + 2] = 0.6; // rose
      } else if (hue < 0.7) {
        nebulaColors[i] = 1.0; nebulaColors[i + 1] = 0.6; nebulaColors[i + 2] = 0.1; // ambre
      } else {
        nebulaColors[i] = 0.2; nebulaColors[i + 1] = 0.8; nebulaColors[i + 2] = 0.5; // émeraude
      }
    }

    nebulaGeometry.setAttribute("position", new THREE.BufferAttribute(nebulaPositions, 3));
    nebulaGeometry.setAttribute("color", new THREE.BufferAttribute(nebulaColors, 3));

    const nebulaMaterial = new THREE.PointsMaterial({
      size: 0.15,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true,
    });

    const nebula = new THREE.Points(nebulaGeometry, nebulaMaterial);
    scene.add(nebula);

    // Étoiles filantes occasionnelles
    const shootingStars: Array<{ mesh: THREE.Points; velocity: THREE.Vector3; life: number }> = [];

    function createShootingStar() {
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array([0, 0, 0]);
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

      const material = new THREE.PointsMaterial({
        size: 0.3,
        color: 0xffd88a,
        transparent: true,
        opacity: 0.9,
      });

      const star = new THREE.Points(geometry, material);
      star.position.set(
        (Math.random() - 0.5) * 100,
        (Math.random() - 0.5) * 60 + 20,
        (Math.random() - 0.5) * 40,
      );
      scene.add(star);

      shootingStars.push({
        mesh: star,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.8,
          -Math.random() * 0.5 - 0.2,
          0,
        ),
        life: 0,
      });
    }

    let lastShootingStar = 0;

    // Anneaux de galaxie tournants
    const ringCount = 3;
    const rings: THREE.Mesh[] = [];

    for (let r = 0; r < ringCount; r++) {
      const ringGeometry = new THREE.RingGeometry(8 + r * 8, 10 + r * 8, 64);
      const ringMaterial = new THREE.MeshBasicMaterial({
        color: r === 0 ? 0xffd88a : r === 1 ? 0xff6b6b : 0x4ecdc4,
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.x = Math.PI / 2;
      ring.rotation.z = (r * Math.PI) / ringCount;
      scene.add(ring);
      rings.push(ring);
    }

    const clock = new THREE.Clock();

    const animate = () => {
      const elapsed = clock.getElapsedTime();

      // Rotation de la galaxie
      nebula.rotation.y = elapsed * 0.05;
      nebula.rotation.z = elapsed * 0.02;

      rings.forEach((ring, i) => {
        ring.rotation.z = elapsed * (0.03 + i * 0.01);
        ring.rotation.x = Math.PI / 2 + Math.sin(elapsed * 0.5 + i) * 0.1;
      });

      // Étoiles filantes
      if (elapsed - lastShootingStar > 1.5) {
        createShootingStar();
        lastShootingStar = elapsed;
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const s = shootingStars[i];
        s.mesh.position.add(s.velocity);
        s.life += 0.01;
        (s.mesh.material as THREE.PointsMaterial).opacity = Math.max(0, 0.9 - s.life);
        if (s.life > 1 || s.mesh.position.y < -50) {
          scene.remove(s.mesh);
          shootingStars.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      camera.aspect = w / h || 1;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      scene.dispose();
      camera.dispose();
    };
  }, []);

  const handleReveal = useCallback(() => {
    setRevealed(true);
  }, []);

  const handleDiscoverGalaxy = useCallback(() => {
    navigate("/");
  }, [navigate]);

  /* ---------- États de chargement / erreur ---------- */
  if (loading && !greeting) {
    return (
      <div className="flex min-h-[60svh] items-center justify-center bg-[#02040a]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-400 text-xs">Chargement de votre surprise…</p>
        </div>
      </div>
    );
  }

  if (error || !greeting) {
    if (showError) {
      return (
        <div className="min-h-[60svh] bg-[#02040a] flex flex-col items-center justify-center text-center px-6">
          <Star className="size-16 text-rose-500/30 mb-4" />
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

  /* ---------- PAGE DE RÉCEPTION ---------- */
  return (
    <div className="min-h-[60svh] bg-[#02040a] text-white overflow-hidden relative">
      {/* Canvas galaxie */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      {/* Overlay sombre pour lisibilité */}
      <div className="absolute inset-0 z-10 bg-black/40 backdrop-blur-sm" />

      {!revealed ? (
        /* ÉCRAN D'ACCUEIL IMMERSIF */
        <div className="relative z-20 flex flex-col items-center justify-center h-[60svh] px-6 text-center">
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 animate-pulse">
              <Star className="size-7 text-rose-400 drop-shadow-[0_0_15px_rgba(236,72,153,0.8)]" />
              <span className="text-rose-300 text-[10px] font-bold tracking-widest uppercase drop-shadow-[0_0_8px_rgba(0,0,0,0.9)]">
                surprise de noël
              </span>
              <Star className="size-7 text-rose-400 drop-shadow-[0_0_15px_rgba(236,72,153,0.8)]" style={{ animationDelay: "0.2s" }} />
            </div>
          </div>

          <h1 className="text-[clamp(2rem,8vw,4rem)] font-black tracking-tighter mb-8 leading-tight text-white drop-shadow-[0_0_20px_rgba(0,0,0,0.9)] animate-in fade-in duration-1000">
            Une surprise de Noël t&apos;attend…
          </h1>

          <p className="text-slate-300 text-sm max-w-xs mx-auto mb-12 leading-relaxed drop-shadow-[0_0_8px_rgba(0,0,0,0.9)] animate-in fade-in duration-1000 delay-300">
            Clique pour découvrir le message qui t&apos;est destiné.
          </p>

          <button
            onClick={handleReveal}
            className="relative inline-flex items-center gap-3 btn-gold px-12 py-5 rounded-2xl font-black text-[#1b1204] tracking-wider shadow-[0_0_50px_rgba(255,216,138,0.7)] hover:shadow-[0_0_70px_rgba(255,216,138,0.9)] hover:scale-[1.04] transition-all duration-300 group"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              Découvrir le message <Bell className="size-6" />
            </span>
            <span className="absolute -inset-0.5 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </button>
        </div>
      ) : (
        /* PAGE DE RÉVÉLATION DU MESSAGE */
        <div className="relative z-20 flex flex-col items-center justify-center min-h-[60svh] px-6 text-center">
          <div className="mb-6 inline-flex items-center gap-2">
            <Star className="size-6 text-rose-400 animate-bounce drop-shadow-[0_0_12px_rgba(236,72,153,0.7)]" />
            <span className="text-rose-300 text-[11px] font-bold tracking-widest uppercase drop-shadow-[0_0_8px_rgba(0,0,0,0.9)]">
              joyeux noël
            </span>
            <Star className="size-6 text-rose-400 animate-bounce drop-shadow-[0_0_12px_rgba(236,72,153,0.7)]" style={{ animationDelay: "0.2s" }} />
          </div>

          <h1 className="text-[clamp(2rem,7vw,3.5rem)] font-black text-white tracking-tighter leading-tight mb-10 drop-shadow-[0_0_20px_rgba(0,0,0,0.9)] animate-in fade-in zoom-in duration-1000">
            Joyeux Noël,{" "}
            <span className="text-rose-400 drop-shadow-[0_0_15px_rgba(236,72,153,0.7)]">
              {greeting.recipientName}
            </span>
            !
          </h1>

          {/* Carte de message en verre dépoli */}
          <div className="relative w-full max-w-lg animate-in fade-in zoom-in duration-1000 delay-300">
            <div className="absolute -inset-1 bg-gradient-to-r from-rose-500/40 via-amber-500/20 to-emerald-500/40 rounded-3xl blur-[20px] opacity-40 animate-pulse" />
            <div className="relative rounded-3xl bg-white/9 border border-white/12 p-8 sm:p-12 backdrop-blur-2xl shadow-2xl overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/6 to-transparent pointer-events-none" />
              <p className="text-white text-lg sm:text-xl leading-relaxed italic font-medium drop-shadow-[0_0_12px_rgba(0,0,0,0.9)] relative z-10">
                {greeting.message}
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-col sm:flex-row sm:justify-end gap-4">
            <div className="text-right sm:text-right">
              <p className="text-slate-400 text-sm font-medium mb-1">
                Avec toute mon affection,
              </p>
              <span className="text-white font-black text-xl drop-shadow-[0_0_10px_rgba(0,0,0,0.9)]">
                {greeting.senderName}
              </span>
            </div>
            <Heart className="size-7 text-rose-400 animate-bounce drop-shadow-[0_0_12px_rgba(236,72,153,0.6)]" style={{ animationDelay: "0.3s" }} />
          </div>

          <div className="mt-14 text-center">
            <button
              onClick={handleDiscoverGalaxy}
              className="relative inline-flex items-center gap-3 btn-gold px-14 py-5 rounded-2xl font-black text-[#1b1204] tracking-wider shadow-[0_0_50px_rgba(255,216,138,0.7)] hover:shadow-[0_0_70px_rgba(255,216,138,0.9)] hover:scale-[1.04] transition-all duration-300 group"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                Découvrir CHRISTMAS GALAXY <ArrowRight className="size-6" />
              </span>
              <span className="absolute -inset-0.5 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </button>
            <p className="mt-6 text-xs text-slate-500 drop-shadow-[0_0_8px_rgba(0,0,0,0.9)]">
              Tu pourras revenir à ce message à tout moment via ce lien.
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
  );
}
