import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, mixed } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, PAPER, RED } from '../../core/theme'
import { crew } from '../kit'

const NOTES = { c: 262, d: 294, e: 330, f: 349, g: 392, a: 440, b: 494, C: 523, D: 587, E: 659, F: 698, G: 784 }
const SONGS = [
  {
    name: 'Ода к радости',
    beat: 0.46,
    score: 'e1 e1 f1 g1 g1 f1 e1 d1 c1 c1 d1 e1 e1.5 d.5 d2 e1 e1 f1 g1 g1 f1 e1 d1 c1 c1 d1 e1 d1.5 c.5 c2 d1 d1 e1 c1 d1 e.5 f.5 e1 c1 d1 e.5 f.5 e1 d1 c1 d1 g2 e1 e1 f1 g1 g1 f1 e1 d1 c1 c1 d1 e1 d1.5 c.5 c2',
  },
  {
    name: 'Бубенцы',
    beat: 0.36,
    score: 'e1 e1 e2 e1 e1 e2 e1 g1 c1.5 d.5 e4 f1 f1 f1.5 f.5 f1 e1 e1.5 e.5 e1 d1 d1 e1 d2 g2 e1 e1 e2 e1 e1 e2 e1 g1 c1.5 d.5 e4 f1 f1 f1.5 f.5 f1 e1 e1.5 e.5 g1 g1 f1 d1 c4',
  },
  {
    name: 'Ёлочка',
    beat: 0.5,
    score: 'c1 a1 a1 g1 a1 f1 c1 c1 c1 a1 a1 b1 g1 C2 C1 d1 d1 b1 b1 a1 g1 f1 c1 a1 a1 g1 a1 f2 C1 d1 d1 b1 b1 a1 g1 f1 c1 a1 a1 g1 a1 f2',
  },
]
const LEAD = 2.1
const LINE = 700
const START = 128
const GOOD = 0.19
const PERFECT = 0.08
const HUES = ['#e8372f', '#ff8c1a', '#ffc81a', '#9ad42a', '#1fa34d', '#5cf2ff', '#5cc8ff', '#3b6cff', '#9b5cff', '#ff7ac2', '#b9722e', '#b9c2cf']

export const orchestraGame = crew({
  id: 'orchestra',
  cat: 'crowd',
  inOrder: true,
  name: 'Оркестр',
  key: 'Каждая кнопка: одна нота',
  rule: 'Нота доехала до черты: жми свою кнопку. Мелодия звучит, только если все попадают. Две песни подряд.',
  bg: '#3a2f5f',
  roles: (n, b) => Array.from({ length: clamp(b, 4, 12) }, (_, k) => ({ id: `note${k}`, name: `Нота ${k + 1}`, keys: ['Жми на черте'] })),
  pic(c) {
    c.fillStyle = '#3a2f5f'
    c.fillRect(0, 0, 320, 180)
    for (let k = 0; k < 5; k++) {
      box(c, 32 + k * 52, 0, 46, 180, 0, '#ffffff14')
      box(c, 34 + k * 52, 24 + ((k * 47) % 90), 42, 20, 10, HUES[k * 2], 4)
    }
    line(c, 20, 148, 300, 148, 7, '#fff')
  },
  make(io) {
    const lanes = io.roles.length
    const songs = mixed(SONGS).slice(0, 2)
    const tones = [...new Set(songs.flatMap(song => song.score.split(' ').map(q => q[0])))].sort((a, b) => NOTES[a] - NOTES[b])
    let at = LEAD + 1
    let last = -1
    let turnNo = 0
    const starts = []
    const notes = songs.flatMap(song => {
      starts.push({ at, name: song.name })
      const list = song.score.split(' ').map((q, k) => {
        const tone = q[0]
        const beats = Number(q.slice(1))
        let lane = Math.round((tones.indexOf(tone) / (tones.length - 1)) * (Math.min(lanes, tones.length) - 1))
        if (lanes > tones.length && k % 3 === 2) {
          turnNo += last === lane ? 0 : 1
          lane = tones.length + (turnNo % (lanes - tones.length))
        }
        last = lane
        const note = { lane, at, freq: NOTES[tone], long: beats * song.beat, isBig: beats >= 1, state: '' }
        at += beats * song.beat
        return note
      })
      at += 1.6
      return list
    })
    if (lanes > 6)
      notes.push(
        ...notes
          .filter((q, k) => k % 4 === 0 && q.isBig)
          .map(q => ({ ...q, lane: (q.lane + Math.floor(lanes / 2)) % lanes, freq: q.freq / 2, state: '' }))
          .filter(q => !notes.some(p => p.lane === q.lane && Math.abs(p.at - q.at) < 0.4)),
      )
    const end = at
    let combo = 0
    let score = 0
    const flash = Array(lanes).fill(0)
    const x = k => 800 + (k - (lanes - 1) / 2) * Math.min(150, 1500 / lanes)
    const w = Math.min(150, 1500 / lanes)
    const passed = () => notes.filter(q => q.state)
    const share = () => (passed().length ? score / passed().length : 1)
    const grade = v => (v >= 0.82 ? 3 : v >= 0.62 ? 2 : v >= 0.38 ? 1 : 0)
    return {
      press(id) {
        const lane = Number(id.slice(4))
        const note = notes.filter(q => q.lane === lane && !q.state && Math.abs(q.at - io.T) < GOOD).sort((a, b) => a.at - b.at)[0]
        if (!note) {
          combo = 0
          flash[lane] = -0.2
          score = Math.max(0, score - 0.25)
          snd(110, 0.08, 'square', 0.04)
          return
        }
        const isPerfect = Math.abs(note.at - io.T) < PERFECT
        note.state = 'hit'
        score += isPerfect ? 1 : 0.85
        combo++
        flash[lane] = 0.25
        snd(note.freq, Math.min(1.1, note.long * 1.15), 'triangle', 0.2)
        snd(note.freq * 2, Math.min(0.5, note.long * 0.6), 'sine', 0.05)
        io.fx.burst(x(lane), LINE, HUES[lane], isPerfect ? 12 : 6)
        if (combo > 0 && combo % 15 === 0) io.fx.pop(800, 330, `${combo} подряд!`, '#ffd21f', 60)
      },
      auto(id) {
        const lane = Number(id.slice(4))
        return [notes.some(q => q.lane === lane && !q.state && q.at - io.T < 0.05 && q.at - io.T > -GOOD)]
      },
      hud: () => ({ left: end - io.T, text: passed().length > 6 ? `Попаданий ${Math.round(share() * 100)}%` : 'Приготовьтесь', stars: grade(share()) }),
      update(dt) {
        for (let k = 0; k < lanes; k++) flash[k] = Math.abs(flash[k]) <= dt ? 0 : flash[k] - Math.sign(flash[k]) * dt
        for (const q of notes) {
          if (q.state || io.T - q.at < GOOD) continue
          q.state = 'miss'
          combo = 0
          io.fx.pop(x(q.lane), LINE - 40, 'Мимо', RED, 30)
        }
        if (io.T >= end) {
          const v = score / notes.length
          io.win(grade(v), `Сыграли на ${Math.round(v * 100)}%`)
        }
      },
      draw(c) {
        field(c, '#3a2f5f', () => {
          for (let k = 0; k < lanes; k++) {
            c.fillStyle = k % 2 ? '#ffffff12' : '#ffffff1c'
            c.fillRect(x(k) - w / 2, 0, w, 900)
            if (flash[k]) {
              c.globalAlpha = Math.abs(flash[k]) * 2
              c.fillStyle = flash[k] > 0 ? HUES[k] : RED
              c.fillRect(x(k) - w / 2, 0, w, LINE)
              c.globalAlpha = 1
            }
          }
          line(c, 0, LINE, 1600, LINE, 10, '#fff')
          for (let k = 0; k < lanes; k++) disc(c, x(k), LINE, Math.min(40, w * 0.38), '#1d1a26', 7)
          for (const q of notes) {
            if (q.state) continue
            const y = LINE - ((q.at - io.T) / LEAD) * (LINE - START)
            if (y < START - 30 || y > 900) continue
            box(c, x(q.lane) - w * 0.42, y - 21, w * 0.84, 42, 21, HUES[q.lane], 6)
            box(c, x(q.lane) - w * 0.28, y - 12, w * 0.3, 8, 4, '#fff9')
          }
          for (let k = 0; k < lanes; k++) io.seat(c, `note${k}`, x(k), 812, Math.min(50, w * 0.4))
          if (io.T < LEAD) txt(c, 'Слушайте друг друга', 800, 400, 44, { col: PAPER, st: INK })
          const now = starts.findLast(q => q.at < io.T + LEAD)
          if (now && io.T < now.at + 2.5) txt(c, `«${now.name}»`, 800, 300, 70, { col: '#ffd21f', st: INK })
          if (combo >= 5) txt(c, `×${combo}`, 1500, 160, 50, { col: GRN, st: '#fff' })
        })
      },
    }
  },
})
