'use client'

import type { LogEntry } from '@/types/database'

const typeColor: Record<LogEntry['type'], string> = {
  press: 'text-[#00d4c8]',
  connect: 'text-green-400',
  config: 'text-yellow-400',
}

export function ActivityLog({ logs, onClear }: { logs: LogEntry[]; onClear: () => void }) {
  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3">
        <span className="font-mono text-[10px] text-[#6b6b80] tracking-[0.1em] uppercase">Activity log</span>
        <button onClick={onClear} className="font-mono text-[10px] text-[#6b6b80] hover:text-[#00d4c8] transition-colors">
          clear
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 pb-4 space-y-1.5">
        {logs.length === 0 && (
          <p className="font-mono text-[10px] text-[#6b6b80]/50 italic">No activity yet...</p>
        )}
        {logs.map((entry, i) => (
          <div key={i} className="flex gap-2 font-mono text-[10px] leading-relaxed">
            <span className="text-[#6b6b80] flex-shrink-0">{entry.time}</span>
            <span className={typeColor[entry.type]}>{entry.msg}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
