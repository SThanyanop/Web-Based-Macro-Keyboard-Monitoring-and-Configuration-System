'use client'

import type { Profile } from '@/types/database'

type Props = {
  displayName: string
  profiles: Profile[]
  activeProfile: Profile | null
  onSwitchProfile: (id: string) => void
  onSignOut: () => void
  connected: boolean
}

export function Navbar({ displayName, profiles, activeProfile, onSwitchProfile, onSignOut, connected }: Props) {
  return (
    <nav className="h-14 flex items-center justify-between px-6 bg-[#16161e] border-b border-white/[0.07] flex-shrink-0">
      <div className="flex items-center gap-4">
        <span className="font-mono text-[13px] font-bold text-[#00d4c8] tracking-[0.05em]">MACROKEY</span>
        <div className="w-px h-5 bg-white/[0.07]" />
        <select value={activeProfile?.id ?? ''}
          onChange={e => onSwitchProfile(e.target.value)}
          className="bg-[#1e1e2a] border border-white/[0.07] text-white text-[13px]
            px-2.5 py-1.5 rounded-md outline-none focus:border-[#00d4c8] cursor-pointer">
          {profiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <div className="flex items-center gap-3">
        <div className={`w-2 h-2 rounded-full transition-all ${connected
          ? 'bg-green-400 shadow-[0_0_6px_#4ade80]' : 'bg-[#6b6b80]'}`} />
        <div className="flex items-center gap-2 text-[13px] text-[#6b6b80]">
          <div className="w-7 h-7 rounded-full bg-[#00d4c8]/10 border border-[#00d4c8]
            flex items-center justify-center text-[11px] text-[#00d4c8] font-bold font-mono">
            {displayName?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <span>{displayName}</span>
        </div>
        <button onClick={onSignOut}
          className="text-[12px] font-mono text-[#6b6b80] hover:text-white transition-colors">
          sign out
        </button>
      </div>
    </nav>
  )
}
