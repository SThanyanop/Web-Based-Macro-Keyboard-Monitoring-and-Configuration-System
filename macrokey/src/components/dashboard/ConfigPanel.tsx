'use client'

import type { ButtonConfig, KnobConfig, PressCount, Profile } from '@/types/database'

type Props = {
  buttons: ButtonConfig[]
  knob: KnobConfig | null
  pressCounts: PressCount[]
  activeProfile: Profile | null
  saving: boolean
  onUpdateButton: (index: number, field: 'shortcut', value: string) => void
  onUpdateKnob: (field: 'action_cw' | 'action_ccw' | 'action_press', value: string) => void
  onSave: () => void
}

export function ConfigPanel({ buttons, knob, pressCounts, activeProfile, saving, onUpdateButton, onUpdateKnob, onSave }: Props) {
  const shortcuts = buttons.map(b => b.shortcut).filter(Boolean)
  const dupes = shortcuts.filter((s, i) => shortcuts.indexOf(s) !== i)
  const maxCount = Math.max(...pressCounts.map(p => Number(p.press_count)), 1)

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.07] flex-shrink-0">
        <div>
          <h2 className="text-[14px] font-medium text-white">Button configuration</h2>
          <p className="text-[12px] text-[#6b6b80] mt-0.5">
            {activeProfile ? `Profile: ${activeProfile.name} — 9 buttons + 1 knob` : 'Loading...'}
          </p>
        </div>
        <button onClick={onSave} disabled={saving}
          className="px-4 py-1.5 rounded-md border border-[#00d4c8] text-[#00d4c8]
            bg-[#00d4c8]/10 text-[12px] font-medium transition-all
            hover:bg-[#00d4c8] hover:text-[#0f0f13] disabled:opacity-50">
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-3 space-y-2">
        {/* Buttons 1-9 */}
        {buttons.map(btn => {
          const isConflict = btn.shortcut && dupes.includes(btn.shortcut)
          const count = pressCounts.find(p => p.button_index === btn.button_index)
          const pct = count ? (Number(count.press_count) / maxCount) * 100 : 0

          return (
            <div key={btn.button_index}
              className={`grid items-center gap-3 px-3.5 py-2.5 rounded-lg border transition-all`}
              style={{
                gridTemplateColumns: '110px 1fr 90px auto',
                borderColor: isConflict ? 'rgba(248,113,113,0.4)' : 'rgba(255,255,255,0.07)',
                background: isConflict ? 'rgba(248,113,113,0.05)' : '#16161e',
              }}>
              <div>
                <p className="font-mono text-[11px] text-[#00d4c8] font-bold">Button {btn.button_index}</p>
                <p className="text-[10px] text-[#6b6b80] mt-0.5">{btn.shortcut ? 'mapped' : 'unmapped'}</p>
              </div>
              <div className="flex items-center gap-2">
                <input value={btn.shortcut}
                  onChange={e => onUpdateButton(btn.button_index, 'shortcut', e.target.value)}
                  placeholder="e.g. Ctrl+C"
                  className="flex-1 px-2.5 py-1.5 bg-[#1e1e2a] border border-white/[0.07] rounded-md
                    text-white font-mono text-[12px] outline-none transition-colors
                    focus:border-[#00d4c8] placeholder:text-[#6b6b80]/60" />
                {isConflict && (
                  <span className="text-[9px] text-red-400 bg-red-400/10 rounded px-1.5 py-0.5 font-mono whitespace-nowrap">
                    conflict
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <div className="h-1 bg-[#1e1e2a] rounded-full overflow-hidden">
                  <div className="h-full bg-[#00d4c8]/60 rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }} />
                </div>
                <p className="font-mono text-[9px] text-[#6b6b80]">
                  {count ? `${count.press_count} presses` : '0 presses'}
                </p>
              </div>
              <button onClick={() => onUpdateButton(btn.button_index, 'shortcut', '')}
                className="w-7 h-7 rounded-md border border-white/[0.07] text-[#6b6b80]
                  flex items-center justify-center text-xs hover:border-[#00d4c8] hover:text-[#00d4c8] transition-all">
                ✕
              </button>
            </div>
          )
        })}

        {/* Knob */}
        {knob && (
          <div className="border border-white/[0.07] bg-[#16161e] rounded-lg p-3.5 mt-2">
            <p className="font-mono text-[11px] text-[#00d4c8] font-bold mb-3">Knob</p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { field: 'action_cw' as const, label: 'Clockwise', val: knob.action_cw },
                { field: 'action_ccw' as const, label: 'Counter-CW', val: knob.action_ccw },
                { field: 'action_press' as const, label: 'Press', val: knob.action_press },
              ].map(({ field, label, val }) => (
                <div key={field}>
                  <label className="block font-mono text-[9px] text-[#6b6b80] mb-1.5 tracking-wider uppercase">{label}</label>
                  <input value={val} onChange={e => onUpdateKnob(field, e.target.value)}
                    placeholder="e.g. Vol+"
                    className="w-full px-2.5 py-1.5 bg-[#1e1e2a] border border-white/[0.07] rounded-md
                      text-white font-mono text-[12px] outline-none transition-colors
                      focus:border-[#00d4c8] placeholder:text-[#6b6b80]/60" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Press count bars */}
        {pressCounts.length > 0 && (
          <div className="border border-white/[0.07] bg-[#16161e] rounded-lg p-3.5 mt-2">
            <p className="font-mono text-[10px] text-[#6b6b80] tracking-[0.1em] uppercase mb-3">Press counts</p>
            <div className="space-y-2">
              {pressCounts.map(pc => (
                <div key={pc.button_index} className="flex items-center gap-3">
                  <span className="font-mono text-[10px] text-[#6b6b80] w-14 flex-shrink-0">Btn {pc.button_index}</span>
                  <div className="flex-1 h-1.5 bg-[#1e1e2a] rounded-full overflow-hidden">
                    <div className="h-full bg-[#00d4c8] rounded-full transition-all duration-700"
                      style={{ width: `${(Number(pc.press_count) / maxCount) * 100}%` }} />
                  </div>
                  <span className="font-mono text-[10px] text-[#00d4c8] w-6 text-right">{pc.press_count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
