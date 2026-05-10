'use client'

import dynamic from 'next/dynamic'

const AuthCanvas = dynamic(() => import('@/components/auth/AuthCanvas'), {
  ssr: false,
  loading: () => <div style={{ position: 'absolute', inset: 0, background: '#110e0d' }} />,
})

export default function AuthHero() {
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 'inherit', background: '#110e0d' }}>
      {/* 3D canvas — fills parent via absolute positioning */}
      <AuthCanvas />

      {/* Rose radial glow */}
      <div
        aria-hidden
        style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'radial-gradient(ellipse 75% 55% at 50% 22%, rgba(201,98,74,0.18) 0%, transparent 60%)',
          zIndex: 1,
        }}
      />

      {/* Bottom-to-top fade into form side */}
      <div
        aria-hidden
        style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1,
          background: 'linear-gradient(to top, rgba(17,14,13,0.82) 0%, rgba(17,14,13,0.1) 60%, transparent 100%)',
        }}
      />

      {/* Copy */}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 2, padding: '2rem 2rem 2.5rem' }}>
        <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.38em', color: 'rgba(243,186,170,0.9)', textTransform: 'uppercase', marginBottom: 12 }}>
          SoGo
        </p>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.75rem', lineHeight: 1.28, color: '#fff', maxWidth: '16ch', textShadow: '0 2px 20px rgba(0,0,0,0.5)', margin: '0 0 12px' }}>
          Welcome your team — not their confusion.
        </h2>
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.65)', lineHeight: 1.6, maxWidth: 300, margin: 0 }}>
          Same app for floor volunteers and leads. Roles resolve automatically at sign-in.
        </p>
      </div>
    </div>
  )
}
