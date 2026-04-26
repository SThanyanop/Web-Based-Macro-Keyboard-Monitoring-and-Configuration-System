'use client'

const KEYS = [
  { id: 'num', label: 'num\nclear' },
  { id: 'div', label: '/' },
  { id: 'mul', label: '*' },
  { id: 'sub', label: '-' },
  { id: '7', label: '7', btn: 7 },
  { id: '8', label: '8', btn: 8 },
  { id: '9', label: '9', btn: 9 },
  { id: 'enter', label: 'enter', rowSpan: true },
  { id: '4', label: '4', btn: 4 },
  { id: '5', label: '5', btn: 5 },
  { id: '6', label: '6', btn: 6 },
  { id: 'add', label: '+', rowSpan: true },
  { id: '1', label: '1', btn: 1 },
  { id: '2', label: '2', btn: 2 },
  { id: '3', label: '3', btn: 3 },
  { id: '0', label: '0', colSpan: true, btn: 0 },
  { id: 'dot', label: '.' },
]

type Props = {
  activeBtn: number | null
  connected: boolean
  onConnect: () => void
}

export function KeyboardModel({ activeBtn, connected, onConnect }: Props) {
  return (
    <div className="flex-shrink-0 border-b border-white/[0.07]">
      <div className="p-5">
        <p className="font-mono text-[10px] text-[#6b6b80] tracking-[0.1em] uppercase mb-3">
          Device preview
        </p>
        <div className="w-full aspect-[4/3] bg-[#1e1e2a] rounded-xl border border-white/[0.07]
          flex items-center justify-center relative overflow-hidden">
          {/* Grid bg */}
          <div className="absolute inset-0" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
            backgroundSize: '24px 24px'
          }} />
          <div className="absolute top-2 right-3 font-mono text-[9px] text-[#6b6b80]/40">three.js canvas</div>

          <div className="relative z-10 flex flex-col items-center gap-3">
            {/* Key grid */}
            <div className="bg-[#1a1a24] rounded-lg border border-white/[0.12] p-3"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 38px)', gridTemplateRows: 'repeat(5, 30px)', gap: 5, width: 'fit-content' }}>
              {KEYS.map(k => (
                <div key={k.id}
                  style={{
                    gridRow: k.rowSpan ? 'span 2' : undefined,
                    gridColumn: k.colSpan ? 'span 2' : undefined,
                  }}
                  className={`rounded-[4px] border flex items-center justify-center
                    font-mono text-[7px] leading-tight text-center cursor-pointer
                    transition-all duration-100 select-none whitespace-pre-line
                    ${'btn' in k && k.btn != null && activeBtn === k.btn
                      ? 'bg-[#00d4c8]/20 border-[#00d4c8] text-[#00d4c8] shadow-[0_0_8px_rgba(0,212,200,0.4)] scale-95'
                      : 'bg-[#2a2a38] border-white/[0.08] text-[#6b6b80] hover:border-[#00d4c8]/40'
                    }`}>
                  {k.label}
                </div>
              ))}
            </div>
            {/* Knob */}
            <div className="flex flex-col items-center gap-1">
              <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center
                relative cursor-pointer transition-all
                ${activeBtn === 10
                  ? 'border-[#00d4c8] bg-[#00d4c8]/10 shadow-[0_0_12px_rgba(0,212,200,0.4)]'
                  : 'border-white/10 bg-[#2a2a38] hover:border-[#00d4c8]/50'}`}>
                <div className="absolute top-1 left-1/2 -translate-x-1/2 w-0.5 h-2 bg-[#00d4c8] rounded-full" />
              </div>
              <span className="font-mono text-[8px] text-[#6b6b80] tracking-widest">KNOB</span>
            </div>
          </div>
        </div>
      </div>
      <div className="px-5 pb-4">
        <button onClick={onConnect}
          className={`w-full py-2.5 rounded-lg text-[13px] font-semibold transition-all flex items-center justify-center gap-2
            ${connected
              ? 'bg-transparent border border-green-400 text-green-400 hover:bg-green-400/5'
              : 'bg-[#00d4c8] text-[#0f0f13] hover:bg-[#00ece4] hover:shadow-[0_0_20px_rgba(0,212,200,0.35)]'}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-green-400' : 'bg-[#0f0f13]'}`} />
          {connected ? 'Device connected' : 'Connect device'}
        </button>
      </div>
    </div>
  )
}
