const STORAGE_KEY = 'sigame.party.mute'

const readMute = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

let isMuted = readMute()
let isAllowed = false
let context = null

export const getMute = () => isMuted

export const setMute = value => {
  isMuted = value
  try {
    localStorage.setItem(STORAGE_KEY, value ? '1' : '0')
  } catch {}
}

export const allowSound = () => {
  isAllowed = true
}

export const snd = (frequency, duration = 0.09, type = 'triangle', volume = 0.12, target = frequency) => {
  if (isMuted || !isAllowed) return
  try {
    context ??= new AudioContext()
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const start = context.currentTime
    const end = start + duration
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, start)
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, target), end)
    gain.gain.setValueAtTime(volume, start)
    gain.gain.exponentialRampToValueAtTime(0.001, end)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(start)
    oscillator.stop(end)
  } catch {}
}

export const tune = () =>
  [523, 659, 784, 1047].forEach((frequency, k) => setTimeout(() => snd(frequency, 0.22, 'triangle', 0.14), k * 110))

export const boom = () => snd(170, 0.35, 'sawtooth', 0.16, 40)
