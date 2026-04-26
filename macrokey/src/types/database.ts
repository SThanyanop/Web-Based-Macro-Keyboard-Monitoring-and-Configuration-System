export type Profile = {
  id: string
  user_id: string
  name: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export type ButtonConfig = {
  id: string
  profile_id: string
  button_index: number
  label: string
  shortcut: string
  updated_at: string
}

export type KnobConfig = {
  id: string
  profile_id: string
  action_cw: string
  action_ccw: string
  action_press: string
  updated_at: string
}

export type PressCount = {
  profile_id: string
  button_index: number
  press_count: number
  last_pressed: string
}

export type LogEntry = {
  type: 'press' | 'connect' | 'config'
  msg: string
  time: string
}
