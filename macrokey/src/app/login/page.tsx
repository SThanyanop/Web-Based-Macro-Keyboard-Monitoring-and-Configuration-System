'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState<'login' | 'register'>('login')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const supabase = createClient()
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { display_name: email.split('@')[0] } }
        })
        if (error) throw error
      }
      router.push('/dashboard')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex" style={{ background: '#e8eaf0' }}>

      {/* Left decorative panel */}
      <div className="hidden lg:flex w-[45%] relative overflow-hidden items-center justify-center"
        style={{ background: 'linear-gradient(135deg, #00bcd4 0%, #0097a7 100%)' }}>
        {/* Diagonal shapes */}
        {[...Array(8)].map((_, i) => (
          <div key={i} className="absolute bg-white/10 rounded-xl"
            style={{
              width: 120 + i * 20, height: 220 + i * 10,
              left: `${-10 + i * 15}%`, top: `${-20 + i * 10}%`,
              transform: 'rotate(-35deg)',
            }} />
        ))}
        <div className="relative z-10 text-center px-12">
          <div className="w-20 h-20 rounded-2xl bg-white/20 flex items-center justify-center mx-auto mb-8 backdrop-blur-sm border border-white/30">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="white">
              <path d="M20 5H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 5H5v-2h2v2zm10 0H9v-2h8v2zm2 0h-2v-2h2v2zm0-3h-2v-2h2v2zm0-3h-2V8h2v2z"/>
            </svg>
          </div>
          <h1 className="text-3xl font-black text-white mb-4 leading-tight">
            MacroKey<br />Dashboard
          </h1>
          <p className="text-white/70 text-[15px] leading-relaxed">
            Configure your macro keyboard,<br />save your profiles, plug and play.
          </p>
          <div className="flex items-center justify-center gap-6 mt-10">
            {['9 Buttons', '1 Knob', 'Multi Profile'].map(f => (
              <div key={f} className="text-center">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mx-auto mb-2 border border-white/30">
                  <div className="w-2 h-2 rounded-full bg-white" />
                </div>
                <p className="text-white/60 text-[10px] font-medium tracking-wide">{f}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center px-8 py-12">
        <div className="w-full max-w-[400px]">

          {/* Logo for mobile */}
          <div className="flex items-center gap-3 mb-10 lg:hidden">
            <div className="w-10 h-10 rounded-xl bg-[#00bcd4] flex items-center justify-center">
              <div className="w-4 h-4 rounded bg-white" />
            </div>
            <span className="font-black text-gray-700 text-lg tracking-wide">MACROKEY</span>
          </div>

          <div className="bg-white rounded-3xl shadow-lg shadow-gray-200/80 p-8">
            <h2 className="text-[24px] font-black text-gray-800 mb-1">
              {mode === 'login' ? 'Welcome back' : 'Create account'}
            </h2>
            <p className="text-[13px] text-gray-400 mb-8">
              {mode === 'login' ? 'Sign in to load your keyboard configuration' : 'Set up your MacroKey account'}
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="block text-[12px] font-semibold text-gray-500 mb-2 tracking-wide uppercase">
                  Email address
                </label>
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-xl
                    text-gray-800 text-[14px] outline-none transition-all
                    focus:border-[#00bcd4] focus:bg-white placeholder:text-gray-300" />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-gray-500 mb-2 tracking-wide uppercase">
                  Password
                </label>
                <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-xl
                    text-gray-800 text-[14px] outline-none transition-all
                    focus:border-[#00bcd4] focus:bg-white placeholder:text-gray-300" />
              </div>

              {error && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="#ef4444">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                  </svg>
                  <p className="text-[12px] text-red-500">{error}</p>
                </div>
              )}

              <button type="submit" disabled={loading}
                className="flex items-center justify-center gap-2 py-3.5 rounded-xl mt-2
                  bg-[#00bcd4] text-white font-bold text-[14px] tracking-wide
                  hover:bg-[#00acc1] active:scale-[0.98] transition-all
                  disabled:opacity-50 shadow-lg shadow-[#00bcd4]/30">
                {loading ? (
                  <span>Please wait...</span>
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Log In' : 'Create Account'}</span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M12 5l7 7-7 7"/>
                    </svg>
                  </>
                )}
              </button>
            </form>

            <div className="flex items-center gap-3 my-6">
              <div className="flex-1 h-px bg-gray-100" />
              <span className="text-[11px] text-gray-300 font-medium">OR</span>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            <p className="text-center text-[13px] text-gray-400">
              {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
              <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
                className="text-[#00bcd4] font-semibold hover:underline">
                {mode === 'login' ? 'Register here' : 'Sign in'}
              </button>
            </p>
          </div>

        </div>
      </div>
    </main>
  )
}
