'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import type { Profile, ButtonConfig, KnobConfig, LogEntry } from '@/types/database'

export default function DashboardPage() {
  const router = useRouter()
  const [displayName, setDisplayName] = useState('User')
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null)
  const [buttons, setButtons] = useState<ButtonConfig[]>([])
  const [knob, setKnob] = useState<KnobConfig | null>(null)
  const [connected, setConnected] = useState(false)
  const [activeBtn, setActiveBtn] = useState<number | null>(null)
  const [capturingBtn, setCapturingBtn] = useState<number | null>(null)
  const [capturingKnob, setCapturingKnob] = useState<'action_cw' | 'action_ccw' | 'action_press' | null>(null)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [showNewProfile, setShowNewProfile] = useState(false)
  const [newProfileName, setNewProfileName] = useState('')
  const [creatingProfile, setCreatingProfile] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletingProfile, setDeletingProfile] = useState(false)

  const addLog = useCallback((type: LogEntry['type'], msg: string) => {
    const time = new Date().toLocaleTimeString()
    setLogs(prev => [{ type, msg, time }, ...prev].slice(0, 80))
  }, [])

  useEffect(() => {
    async function init() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setDisplayName(user.user_metadata?.display_name ?? user.email?.split('@')[0] ?? 'User')
      const { data: profilesData } = await supabase
        .from('profiles').select('*').eq('user_id', user.id).order('created_at')
      if (profilesData && profilesData.length > 0) {
        setProfiles(profilesData)
        const active = profilesData.find(p => p.is_active) ?? profilesData[0]
        loadProfile(active)
      }
    }
    init()
  }, [])

  useEffect(() => {
    if (capturingBtn === null && capturingKnob === null) return
    const ignoredKeys = new Set(['Control', 'Shift', 'Alt', 'Meta'])
    function onKeyDown(e: KeyboardEvent) {
      e.preventDefault()
      if (ignoredKeys.has(e.key)) return
      const parts: string[] = []
      if (e.ctrlKey) parts.push('Ctrl')
      if (e.shiftKey) parts.push('Shift')
      if (e.altKey) parts.push('Alt')
      if (e.metaKey) parts.push('Win')
      const key = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key
      parts.push(key)
      const combo = parts.join('+')
      if (capturingBtn !== null) {
        setButtons(prev => prev.map(b => b.button_index === capturingBtn ? { ...b, shortcut: combo } : b))
        addLog('config', `Button ${capturingBtn} → "${combo}"`)
        setCapturingBtn(null)
      } else if (capturingKnob !== null) {
        setKnob(prev => prev ? { ...prev, [capturingKnob]: combo } : prev)
        addLog('config', `Knob (${capturingKnob}) → "${combo}"`)
        setCapturingKnob(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [capturingBtn, capturingKnob])

  useEffect(() => {
    function onEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setCapturingBtn(null)
        setCapturingKnob(null)
        setShowNewProfile(false)
        setShowDeleteConfirm(false)
      }
    }
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [])

  async function loadProfile(profile: Profile) {
    setActiveProfile(profile)
    const supabase = createClient()
    const [{ data: btnData }, { data: knobData }] = await Promise.all([
      supabase.from('button_configs').select('*').eq('profile_id', profile.id).order('button_index'),
      supabase.from('knob_configs').select('*').eq('profile_id', profile.id).single()
    ])
    if (btnData) setButtons(btnData)
    if (knobData) setKnob(knobData)
    addLog('config', `Loaded profile "${profile.name}"`)
  }

  async function switchProfile(profileId: string) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('profiles').update({ is_active: false }).eq('user_id', user.id)
    await supabase.from('profiles').update({ is_active: true }).eq('id', profileId)
    setProfiles(prev => prev.map(p => ({ ...p, is_active: p.id === profileId })))
    const profile = profiles.find(p => p.id === profileId)
    if (profile) loadProfile(profile)
  }

  async function createProfile() {
    if (!newProfileName.trim()) return
    setCreatingProfile(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: newProfile } = await supabase
        .from('profiles')
        .insert({ user_id: user.id, name: newProfileName.trim(), is_active: false })
        .select().single()

      if (newProfile) {
        setProfiles(prev => [...prev, newProfile])
        setShowNewProfile(false)
        setNewProfileName('')
        addLog('config', `Created profile "${newProfile.name}"`)
        await switchProfile(newProfile.id)
      }
    } finally {
      setCreatingProfile(false)
    }
  }

  async function deleteProfile() {
    if (!activeProfile) return
    if (profiles.length <= 1) return
    setDeletingProfile(true)
    try {
      const supabase = createClient()
      await supabase.from('profiles').delete().eq('id', activeProfile.id)
      const remaining = profiles.filter(p => p.id !== activeProfile.id)
      setProfiles(remaining)
      setShowDeleteConfirm(false)
      addLog('config', `Deleted profile "${activeProfile.name}"`)
      if (remaining.length > 0) {
        await switchProfile(remaining[0].id)
      }
    } finally {
      setDeletingProfile(false)
    }
  }

  async function saveConfig() {
    if (!activeProfile) return
    setSaving(true)
    try {
      const supabase = createClient()
      await Promise.all([
        ...buttons.map(b => supabase.from('button_configs')
          .update({ shortcut: b.shortcut, updated_at: new Date().toISOString() })
          .eq('profile_id', activeProfile.id).eq('button_index', b.button_index)),
        knob && supabase.from('knob_configs')
          .update({ action_cw: knob.action_cw, action_ccw: knob.action_ccw, action_press: knob.action_press })
          .eq('profile_id', activeProfile.id)
      ])
      addLog('config', `Profile "${activeProfile.name}" saved`)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  async function clearButton(index: number) {
    setButtons(prev => prev.map(b => b.button_index === index ? { ...b, shortcut: '' } : b))
    addLog('config', `Button ${index} cleared`)
  }

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  const isCapturing = capturingBtn !== null || capturingKnob !== null

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#e8eaf0' }}>

      {/* Key capture overlay */}
      {isCapturing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.45)' }}
          onClick={() => { setCapturingBtn(null); setCapturingKnob(null) }}>
          <div className="bg-white rounded-3xl p-10 text-center w-[340px] shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-[#00bcd4]"
              style={{ animation: 'pulse 1.5s infinite' }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="#00bcd4">
                <path d="M20 5H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 5H5v-2h2v2zm10 0H9v-2h8v2zm2 0h-2v-2h2v2zm0-3h-2v-2h2v2zm0-3h-2V8h2v2z"/>
              </svg>
            </div>
            <p className="text-[11px] font-bold text-[#00bcd4] tracking-widest mb-2 uppercase">Listening</p>
            <p className="text-[20px] font-black text-gray-800 mb-2">
              {capturingBtn !== null ? `Button ${capturingBtn}` : 'Knob'}
            </p>
            <p className="text-[14px] text-gray-500 mb-2">Press any key combination</p>
            <p className="text-[12px] text-gray-300">e.g. Ctrl+C · Shift+F5 · Alt+Tab</p>
            <p className="text-[11px] text-gray-300 mt-4">ESC or click outside to cancel</p>
          </div>
        </div>
      )}

      {/* New profile modal */}
      {showNewProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.45)' }}
          onClick={() => setShowNewProfile(false)}>
          <div className="bg-white rounded-3xl p-8 w-[340px] shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <h3 className="font-black text-gray-800 text-[18px] mb-1">New Profile</h3>
            <p className="text-[12px] text-gray-400 mb-6">Give your new layout a name</p>
            <input
              type="text" value={newProfileName}
              onChange={e => setNewProfileName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') createProfile() }}
              placeholder="e.g. Gaming, Video Editing..."
              autoFocus
              className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-xl
                text-gray-800 text-[14px] outline-none focus:border-[#00bcd4] mb-4
                placeholder:text-gray-300 transition-colors"
            />
            <div className="flex gap-3">
              <button onClick={() => { setShowNewProfile(false); setNewProfileName('') }}
                className="flex-1 py-2.5 rounded-xl border-2 border-gray-200 text-gray-500
                  font-semibold text-[13px] hover:border-gray-300 transition-all">
                Cancel
              </button>
              <button onClick={createProfile} disabled={creatingProfile || !newProfileName.trim()}
                className="flex-1 py-2.5 rounded-xl bg-[#00bcd4] text-white font-bold text-[13px]
                  hover:bg-[#00acc1] transition-all disabled:opacity-50">
                {creatingProfile ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.45)' }}
          onClick={() => setShowDeleteConfirm(false)}>
          <div className="bg-white rounded-3xl p-8 w-[340px] shadow-2xl"
            onClick={e => e.stopPropagation()}>
            <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="#ef4444">
                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
              </svg>
            </div>
            <h3 className="font-black text-gray-800 text-[18px] mb-1">Delete Profile?</h3>
            <p className="text-[13px] text-gray-500 mb-6">
              This will permanently delete <span className="font-bold text-gray-700">"{activeProfile?.name}"</span> and all its button mappings.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border-2 border-gray-200 text-gray-500
                  font-semibold text-[13px] hover:border-gray-300 transition-all">
                Cancel
              </button>
              <button onClick={deleteProfile} disabled={deletingProfile}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-bold text-[13px]
                  hover:bg-red-600 transition-all disabled:opacity-50">
                {deletingProfile ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navbar */}
      <nav className="bg-white shadow-sm border-b border-gray-100 flex-shrink-0">
        <div className="flex items-center justify-between px-6 h-16">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#00bcd4] flex items-center justify-center shadow-md shadow-[#00bcd4]/30">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                <path d="M20 5H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm-3 0h2v2H8V8zm-3 8H5v-2h2v2zm0-3H5v-2h2v2zm0-3H5V8h2v2zm11 6H9v-2h8v2zm2 0h-2v-2h2v2zm0-3h-2v-2h2v2zm0-3h-2V8h2v2z"/>
              </svg>
            </div>
            <div>
              <p className="font-black text-gray-800 text-[14px] tracking-wide">MACROKEY</p>
              <p className="text-[10px] text-gray-400">Macro Keyboard Dashboard</p>
            </div>
          </div>

          {/* Center — profile switcher + new + delete */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#00bcd4">
                <path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"/>
              </svg>
              <select value={activeProfile?.id ?? ''} onChange={e => switchProfile(e.target.value)}
                className="bg-transparent text-[13px] font-semibold text-gray-700 outline-none cursor-pointer pr-2">
                {profiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            {/* New profile button */}
            <button onClick={() => setShowNewProfile(true)}
              title="Create new profile"
              className="w-9 h-9 rounded-xl bg-[#00bcd4]/10 border border-[#00bcd4]/30
                flex items-center justify-center text-[#00bcd4] font-bold text-lg
                hover:bg-[#00bcd4] hover:text-white transition-all">
              +
            </button>

            {/* Delete profile button — disabled if only 1 profile */}
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={profiles.length <= 1}
              title="Delete current profile"
              className="w-9 h-9 rounded-xl bg-gray-100 border border-gray-200
                flex items-center justify-center text-gray-400
                hover:bg-red-50 hover:border-red-200 hover:text-red-400
                transition-all disabled:opacity-30 disabled:cursor-not-allowed">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
              </svg>
            </button>
          </div>

          {/* Right — status + user + save */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-gray-300'}`}
                style={connected ? { boxShadow: '0 0 6px #4ade80' } : {}} />
              <span className="text-[12px] text-gray-500">{connected ? 'Connected' : 'Disconnected'}</span>
            </div>
            <div className="w-px h-5 bg-gray-200" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#00bcd4]/15 border-2 border-[#00bcd4]/30
                flex items-center justify-center font-bold text-[13px] text-[#00bcd4]">
                {displayName[0]?.toUpperCase()}
              </div>
              <span className="text-[13px] font-medium text-gray-700">{displayName}</span>
            </div>
            <button onClick={signOut}
              className="text-[12px] text-gray-400 hover:text-gray-600 transition-colors">
              Sign out
            </button>
            <button onClick={saveConfig} disabled={saving}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-bold transition-all
                ${saveSuccess
                  ? 'bg-green-400 text-white'
                  : 'bg-[#00bcd4] text-white hover:bg-[#00acc1] shadow-md shadow-[#00bcd4]/30'}
                disabled:opacity-50`}>
              {saveSuccess ? (
                <><svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>Saved!</>
              ) : saving ? 'Saving...' : (
                <><svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z"/></svg>Save profile</>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Main */}
      <div className="flex flex-1 gap-5 p-5 overflow-hidden">

        {/* LEFT */}
        <div className="flex flex-col gap-4" style={{ width: 340 }}>
          <div className="bg-white rounded-3xl shadow-md p-6 flex flex-col items-center flex-shrink-0">
            <div className="flex items-center justify-between w-full mb-4">
              <p className="text-[12px] font-bold text-gray-500 uppercase tracking-wider">Device Preview</p>
              <div className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-gray-300'}`} />
                <span className="text-[11px] text-gray-400">{connected ? 'Live' : 'Offline'}</span>
              </div>
            </div>
            <div className="bg-[#2d2d3d] rounded-2xl p-4 shadow-xl w-full">
              <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gridTemplateRows:'repeat(5,40px)', gap:4 }}>
                {([
                  { id:'num', label:'num\nclear' },
                  { id:'div', label:'/' },
                  { id:'mul', label:'*' },
                  { id:'sub', label:'-' },
                  { id:'7', label:'7', btn:7 },
                  { id:'8', label:'8', btn:8 },
                  { id:'9', label:'9', btn:9 },
                  { id:'enter', label:'enter', rowSpan:true },
                  { id:'4', label:'4', btn:4 },
                  { id:'5', label:'5', btn:5 },
                  { id:'6', label:'6', btn:6 },
                  { id:'add', label:'+', rowSpan:true },
                  { id:'1', label:'1', btn:1 },
                  { id:'2', label:'2', btn:2 },
                  { id:'3', label:'3', btn:3 },
                  { id:'0', label:'0', colSpan:true, btn:0 },
                  { id:'dot', label:'.' },
                ] as any[]).map(k => (
                  <div key={k.id}
                    style={{ gridRow: k.rowSpan ? 'span 2' : undefined, gridColumn: k.colSpan ? 'span 2' : undefined }}
                    className={`rounded-lg flex flex-col items-center justify-center gap-0.5
                      font-mono text-[8px] text-center select-none whitespace-pre-line
                      transition-all duration-150 border
                      ${k.btn != null && activeBtn === k.btn
                        ? 'bg-[#00bcd4] border-[#00bcd4] text-white scale-95 shadow-lg'
                        : 'bg-[#3d3d52] border-[#4a4a60] text-gray-400 hover:border-[#00bcd4]/50'}`}>
                    {k.label}
                    {k.btn != null && buttons[k.btn - 1]?.shortcut && (
                      <span className={`text-[6px] truncate max-w-[42px] ${k.btn != null && activeBtn === k.btn ? 'text-white/80' : 'text-[#00bcd4]/70'}`}>
                        {buttons[k.btn - 1].shortcut}
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-center mt-3 gap-3 items-center">
                <div className={`w-12 h-12 rounded-full border-2 relative transition-all cursor-pointer
                  ${activeBtn === 10 ? 'border-[#00bcd4] bg-[#00bcd4]/20 shadow-lg' : 'border-[#4a4a60] bg-[#3d3d52] hover:border-[#00bcd4]/50'}`}>
                  <div className="absolute top-2 left-1/2 -translate-x-1/2 w-0.5 h-3 bg-[#00bcd4] rounded-full" />
                </div>
                <div>
                  <p className="font-mono text-[8px] text-gray-500 tracking-widest">KNOB</p>
                  <p className="text-[9px] text-gray-600 mt-0.5">CW · CCW · Press</p>
                </div>
              </div>
              <p className="text-center text-[9px] text-gray-600 mt-3 font-mono">three.js canvas</p>
            </div>
          </div>

          <button onClick={() => {
            const next = !connected
            setConnected(next)
            addLog(next ? 'connect' : 'config', next ? 'Device connected via USB' : 'Device disconnected')
          }}
            className={`py-3.5 rounded-2xl font-bold text-[14px] shadow-md transition-all flex items-center justify-center gap-2
              ${connected ? 'bg-green-400 text-white hover:bg-green-500' : 'bg-[#00bcd4] text-white hover:bg-[#00acc1] shadow-[#00bcd4]/30'}`}>
            <div className={`w-2.5 h-2.5 rounded-full ${connected ? 'bg-white' : 'bg-white/70'}`} />
            {connected ? 'Device Connected' : 'Connect Device'}
          </button>

          <div className="bg-[#1e1e2e] rounded-2xl p-4 flex-1 flex flex-col overflow-hidden min-h-0">
            <div className="flex items-center justify-between mb-3 flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#00bcd4]" style={{ boxShadow:'0 0 6px #00bcd4' }} />
                <p className="font-mono text-[10px] text-gray-500 uppercase tracking-widest">Activity Log</p>
              </div>
              <button onClick={() => setLogs([])} className="text-[10px] text-gray-600 hover:text-gray-400 font-mono">clear</button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5">
              {logs.length === 0 && <p className="font-mono text-[10px] text-gray-600 italic">No activity yet...</p>}
              {logs.map((e, i) => (
                <div key={i} className="flex gap-2 font-mono text-[10px] leading-relaxed">
                  <span className="text-gray-600 flex-shrink-0">{e.time}</span>
                  <span className={e.type === 'press' ? 'text-[#00bcd4]' : e.type === 'connect' ? 'text-green-400' : 'text-gray-400'}>{e.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="bg-white rounded-3xl shadow-md flex flex-col overflow-hidden flex-1">
            <div className="px-6 py-4 border-b border-gray-100 flex-shrink-0">
              <h2 className="font-black text-gray-800 text-[16px]">Button Configuration</h2>
              <p className="text-[12px] text-gray-400 mt-0.5">
                Click any button → press keys on your keyboard → shortcut is saved
              </p>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {buttons.map(btn => (
                <div key={btn.button_index}
                  className="flex items-center gap-3 p-3 rounded-2xl border-2 transition-all"
                  style={{ borderColor: capturingBtn === btn.button_index ? '#00bcd4' : '#f1f5f9', background: capturingBtn === btn.button_index ? '#e0f7fa' : '#f8fafc' }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-[13px] flex-shrink-0 transition-all"
                    style={{ background: btn.shortcut ? '#00bcd4' : '#e2e8f0', color: btn.shortcut ? 'white' : '#94a3b8' }}>
                    {btn.button_index}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-700 text-[13px]">Button {btn.button_index}</p>
                    <p className="text-[11px] text-gray-400 truncate">
                      {btn.shortcut ? `Assigned: ${btn.shortcut}` : 'No shortcut assigned'}
                    </p>
                  </div>
                  {btn.shortcut && (
                    <div className="flex items-center gap-1.5 bg-[#00bcd4]/10 border border-[#00bcd4]/30 rounded-xl px-3 py-1.5 flex-shrink-0">
                      <span className="font-mono text-[12px] font-bold text-[#00bcd4]">{btn.shortcut}</span>
                    </div>
                  )}
                  <button onClick={() => setCapturingBtn(btn.button_index)}
                    className="px-3 py-2 rounded-xl text-[11px] font-bold transition-all flex-shrink-0 bg-[#00bcd4] text-white hover:bg-[#00acc1] shadow-sm">
                    {btn.shortcut ? 'Change' : 'Assign'}
                  </button>
                  {btn.shortcut && (
                    <button onClick={() => clearButton(btn.button_index)}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-300 hover:bg-red-50 hover:text-red-400 transition-all flex-shrink-0">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                      </svg>
                    </button>
                  )}
                </div>
              ))}

              {knob && (
                <div className="mt-4 bg-gray-50 rounded-2xl border-2 border-gray-100 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-xl bg-[#00bcd4]/10 border border-[#00bcd4]/30 flex items-center justify-center">
                      <div className="w-3 h-3 rounded-full border-2 border-[#00bcd4]" />
                    </div>
                    <div>
                      <p className="font-black text-gray-700 text-[13px]">Knob Configuration</p>
                      <p className="text-[10px] text-gray-400">3 actions — clockwise, counter-clockwise, press</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { field: 'action_cw' as const, label: 'Clockwise', icon: '↻', val: knob.action_cw },
                      { field: 'action_ccw' as const, label: 'Counter-CW', icon: '↺', val: knob.action_ccw },
                      { field: 'action_press' as const, label: 'Press down', icon: '↓', val: knob.action_press },
                    ].map(({ field, label, icon, val }) => (
                      <button key={field} onClick={() => setCapturingKnob(field)}
                        className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all text-center
                          ${capturingKnob === field ? 'border-[#00bcd4] bg-[#e0f7fa]' : 'border-gray-200 bg-white hover:border-[#00bcd4]/50 hover:bg-[#f0fdfe]'}`}>
                        <span className="text-xl text-[#00bcd4]">{icon}</span>
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">{label}</p>
                        <p className="font-mono text-[11px] font-bold text-gray-700 truncate w-full text-center">{val || '—'}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button onClick={() => {
                setButtons(prev => prev.map(b => ({ ...b, shortcut: '' })))
                setKnob(prev => prev ? { ...prev, action_cw: '', action_ccw: '', action_press: '' } : prev)
                addLog('config', 'All shortcuts cleared')
              }}
                className="w-full py-3 rounded-2xl border-2 border-dashed border-gray-200 text-gray-400
                  text-[12px] font-semibold hover:border-red-300 hover:text-red-400 transition-all mt-2">
                Clear all shortcuts
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
