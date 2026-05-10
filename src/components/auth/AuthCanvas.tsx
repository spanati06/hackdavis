'use client'

/**
 * Pure-CSS animated hero — replaces the Three.js canvas.
 * Eliminated @react-three/fiber, @react-three/drei, and three (~3 MB)
 * from the hot reload path, fixing the "styles disappear after 1 min" bug.
 */
export default function AuthCanvas() {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: '#110e0d',
        overflow: 'hidden',
      }}
    >
      {/* Stars layer */}
      <div className="auth-stars" aria-hidden />

      {/* Animated blob orb */}
      <div className="auth-orb" aria-hidden />

      {/* Secondary soft glow */}
      <div className="auth-glow" aria-hidden />

      <style>{`
        /* ── Stars ─────────────────────────────────────── */
        .auth-stars {
          position: absolute;
          inset: 0;
          background-image:
            radial-gradient(1px 1px at 18% 12%, rgba(255,230,210,0.7) 0%, transparent 100%),
            radial-gradient(1px 1px at 42% 28%, rgba(255,240,220,0.5) 0%, transparent 100%),
            radial-gradient(1.5px 1.5px at 65% 8%, rgba(255,225,205,0.6) 0%, transparent 100%),
            radial-gradient(1px 1px at 80% 38%, rgba(255,235,215,0.5) 0%, transparent 100%),
            radial-gradient(1px 1px at 28% 60%, rgba(255,220,200,0.4) 0%, transparent 100%),
            radial-gradient(2px 2px at 75% 72%, rgba(255,240,225,0.45) 0%, transparent 100%),
            radial-gradient(1px 1px at 50% 50%, rgba(255,228,210,0.5) 0%, transparent 100%),
            radial-gradient(1px 1px at 10% 80%, rgba(255,235,215,0.35) 0%, transparent 100%),
            radial-gradient(1.5px 1.5px at 92% 22%, rgba(255,220,200,0.55) 0%, transparent 100%),
            radial-gradient(1px 1px at 34% 88%, rgba(255,240,220,0.4) 0%, transparent 100%),
            radial-gradient(1px 1px at 58% 45%, rgba(255,225,205,0.3) 0%, transparent 100%),
            radial-gradient(2px 2px at 14% 44%, rgba(255,230,210,0.4) 0%, transparent 100%);
          animation: auth-stars-drift 60s linear infinite;
          opacity: 0.8;
        }
        @keyframes auth-stars-drift {
          from { transform: translateY(0) translateX(0); }
          to   { transform: translateY(-8px) translateX(4px); }
        }

        /* ── Orb ───────────────────────────────────────── */
        .auth-orb {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 220px;
          height: 220px;
          margin: -110px 0 0 -110px;
          background: radial-gradient(
            ellipse at 35% 35%,
            #e8846e 0%,
            #c9624a 30%,
            #8b3e2a 65%,
            #4a1f14 100%
          );
          border-radius: 60% 40% 70% 30% / 50% 60% 40% 50%;
          box-shadow:
            0 0 60px 20px rgba(201, 98, 74, 0.3),
            0 0 120px 40px rgba(150, 60, 40, 0.18),
            inset 0 2px 20px rgba(255, 180, 140, 0.25);
          animation:
            auth-orb-morph 7s ease-in-out infinite,
            auth-orb-float 4.5s ease-in-out infinite;
          filter: blur(0.4px);
        }
        @keyframes auth-orb-morph {
          0%,100% { border-radius: 60% 40% 70% 30% / 50% 60% 40% 50%; }
          25%     { border-radius: 40% 60% 50% 50% / 40% 50% 60% 60%; }
          50%     { border-radius: 55% 45% 40% 60% / 60% 40% 55% 45%; }
          75%     { border-radius: 70% 30% 60% 40% / 45% 65% 35% 55%; }
        }
        @keyframes auth-orb-float {
          0%,100% { transform: translateY(0)    scale(1);    filter: blur(0.4px); }
          50%     { transform: translateY(-18px) scale(1.06); filter: blur(0.6px); }
        }

        /* ── Glow ──────────────────────────────────────── */
        .auth-glow {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 360px;
          height: 360px;
          margin: -180px 0 0 -180px;
          background: radial-gradient(
            ellipse at center,
            rgba(201, 98, 74, 0.22) 0%,
            rgba(124, 77, 255, 0.08) 45%,
            transparent 70%
          );
          animation: auth-glow-pulse 5s ease-in-out infinite;
          pointer-events: none;
        }
        @keyframes auth-glow-pulse {
          0%,100% { opacity: 0.8; transform: scale(1); }
          50%     { opacity: 1.0; transform: scale(1.12); }
        }
      `}</style>
    </div>
  )
}
