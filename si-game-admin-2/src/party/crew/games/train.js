import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, pick, rnd } from '../../core/math'
import { boom, snd } from '../../core/sound'
import { GRN, INK, PAPER, RED } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 105
const FINISH = 20500
const LANES = [560, 800, 1040]
const LOCO_Y = 660
const HP = 4
const ZONE = 340
const STOPS = [4200, 9200, 14200, 19000]

const loco = (c, x, y, puff, draw) => {
  for (const k of [-60, 0, 60]) for (const q of [-1, 1]) box(c, x + q * 54 - 10, y + k - 22, 20, 44, 8, INK)
  box(c, x - 50, y - 104, 100, 200, 26, '#1f8a4d', 6)
  box(c, x - 38, y - 6, 76, 88, 14, '#ffc81a', 5)
  disc(c, x, y - 62, 22, INK)
  disc(c, x, y - 62, 11, puff ? '#ff8c1a' : '#55506a')
  draw?.()
}

export const trainGame = crew({
  id: 'train',
  cat: 'ride',
  name: 'Поезд',
  key: 'Машинист, кочегар и стрелочник',
  rule: 'Кочегар держит пар в зелёной зоне. Стрелочник объезжает завалы. На четырёх станциях надо встать у платформы и забрать пассажиров.',
  bg: '#c9e7a0',
  swap: 38,
  roles: () => [
    { id: 'driver', name: 'Машинист', keys: ['Ход', 'Тормоз'] },
    { id: 'stoker', name: 'Кочегар', keys: ['Уголь', 'Вода'] },
    { id: 'points', name: 'Стрелочник', keys: ['← Путь', 'Путь →'] },
  ],
  pic(c) {
    c.save()
    c.scale(0.62, 0.62)
    for (const x of [130, 260, 390]) {
      for (let k = 0; k < 7; k++) line(c, x - 44, k * 48, x + 44, k * 48, 10, '#8b5a2b')
      for (const q of [-30, 30]) line(c, x + q, 0, x + q, 300, 6, '#8d879c')
    }
    loco(c, 260, 170, true)
    box(c, 330, 40, 120, 44, 8, '#8b5a2b', 5)
    c.restore()
  },
  make(io) {
    let lane = 1
    let x = LANES[1]
    let v = 0
    let pos = 0
    let heat = 55
    let hp = HP
    let wait = 0
    let picked = 0
    const stops = STOPS.map((d, k) => ({ d, lane: k % 2 ? 0 : 2, load: 0, state: 'wait' }))
    const isFree = d => stops.every(q => d < q.d - 900 || d > q.d + 500)
    const blocks = []
    for (let d = 1700; d < FINISH - 700; d += rnd(520, 700)) {
      if (!isFree(d)) continue
      const open = pick([0, 1, 2])
      const shut = [0, 1, 2].filter(k => k !== open)
      for (const k of d > 7000 && Math.random() < 0.6 ? shut : [pick(shut)]) blocks.push({ d, lane: k, hit: false })
    }
    const nextStop = () => stops.find(q => q.state === 'wait')
    const stars = () => (picked === 4 && hp >= 3 ? 3 : picked >= 3 ? 2 : picked >= 1 ? 1 : 0)
    const hurt = text => {
      hp--
      io.fx.pop(x, LOCO_Y - 170, text, RED, 54)
      io.fx.burst(x, LOCO_Y - 90, '#ff8c1a', 20, 380)
      boom()
    }
    const wanted = () => {
      const stop = nextStop()
      const shutLanes = blocks.filter(q => !q.hit && q.d > pos + 40 && q.d < pos + 620).map(q => q.lane)
      if (stop && stop.d - pos < 1000) return stop.lane
      if (!shutLanes.includes(lane)) return lane
      return [0, 1, 2].filter(k => !shutLanes.includes(k)).sort((a, b) => Math.abs(a - lane) - Math.abs(b - lane))[0] ?? lane
    }
    return {
      press(id, key) {
        if (id === 'stoker') {
          heat = clamp(heat + (key ? -13 : 9), 0, 110)
          snd(key ? 900 : 150, 0.12, key ? 'sine' : 'square', 0.05, key ? 500 : 90)
        } else if (id === 'points' && wait <= 0) {
          const next = clamp(lane + (key ? 1 : -1), 0, 2)
          if (next === lane) return
          lane = next
          wait = 0.32
          snd(480, 0.07, 'square', 0.05)
        }
      },
      auto(id) {
        if (id === 'points') return wait > 0 ? 0 : wanted() - lane
        if (id === 'stoker') return [heat < 62 && Math.floor(io.T * 5.5) % 2 === 0, heat > 84 && Math.floor(io.T * 5.5) % 2 === 0]
        const stop = nextStop()
        const gap = stop ? stop.d - pos : 9e9
        const top = gap < ZONE / 2 - 20 ? 0 : Math.sqrt(2 * 300 * Math.max(0, gap - 20))
        return [v < top - 20 && !(stop && Math.abs(gap) < ZONE / 2 - 30), v > top + 10 || (stop && Math.abs(gap) < ZONE / 2 - 30)]
      },
      hud: () => ({ left: LIMIT - io.T, hp, max: HP, text: `Станции: ${picked} из ${stops.length}`, stars: Math.max(1, stars()) }),
      update(dt) {
        wait -= dt
        heat = Math.max(0, heat - (3 + v * 0.006) * dt)
        if (heat >= 100) {
          heat = 45
          v *= 0.3
          hurt('Котёл рванул!')
        }
        const top = heat < 25 ? 170 : 240 + heat * 4.4
        if (io.held('driver', 1)) v = Math.max(0, v - 420 * dt)
        else if (io.held('driver', 0)) v = near(v, top, (v > top ? 90 : 210) * dt)
        else v = Math.max(0, v - 70 * dt)
        x = near(x, LANES[lane], 900 * dt)
        pos += v * dt
        for (const q of blocks) {
          if (q.hit || Math.abs(q.d - pos - 60) > 60 || Math.abs(LANES[q.lane] - x) > 90) continue
          q.hit = true
          v *= 0.25
          hurt('Завал!')
        }
        for (const q of stops) {
          if (q.state !== 'wait') continue
          if (pos > q.d + ZONE / 2) {
            q.state = 'missed'
            io.fx.pop(800, 300, 'Проехали станцию', RED, 54)
            snd(180, 0.4, 'sawtooth', 0.08, 90)
          } else if (Math.abs(pos - q.d) < ZONE / 2 && v < 25 && lane === q.lane) {
            q.load += dt
            if (q.load < 1.1) continue
            q.state = 'done'
            picked++
            io.fx.pop(x, LOCO_Y - 170, 'Пассажиры сели', GRN, 48)
            snd(880, 0.3, 'triangle', 0.13, 1100)
          }
        }
        if (hp <= 0) io.win(0, 'Паровоз сломался')
        else if (pos >= FINISH) io.win(stars(), `Станций ${picked} из ${stops.length}, поломок ${HP - hp}`)
        else if (io.T >= LIMIT) io.win(Math.min(1, stars()), 'Опоздали по расписанию')
      },
      draw(c) {
        field(c, '#c9e7a0', () => {
          const yOf = d => LOCO_Y - (d - pos)
          for (const lx of LANES) {
            for (let k = Math.floor((pos - 300) / 60); k * 60 < pos + 760; k++) line(c, lx - 62, yOf(k * 60), lx + 62, yOf(k * 60), 13, '#9a6a3a')
            for (const q of [-40, 40]) line(c, lx + q, 0, lx + q, 900, 8, '#77738a')
          }
          for (const q of stops) {
            if (yOf(q.d) < -500 || yOf(q.d) > 1200) continue
            const px = q.lane ? 1180 : 220
            const isNow = q.state === 'wait'
            c.fillStyle = isNow ? '#ffe23d66' : '#0001'
            c.fillRect(LANES[q.lane] - 75, yOf(q.d + ZONE / 2) - 40, 150, ZONE)
            box(c, px, yOf(q.d + ZONE / 2) - 40, 200, ZONE, 16, '#d9d5e4', 6)
            txt(c, q.state === 'done' ? 'Спасибо!' : q.state === 'missed' ? 'Эх…' : 'Станция', px + 100, yOf(q.d) - 130, 34)
            if (isNow) for (let k = 0; k < 4; k++) disc(c, px + 40 + (k % 2) * 110, yOf(q.d) - 40 + Math.floor(k / 2) * 90 + Math.sin(io.T * 6 + k) * 6, 24, ['#ff8c1a', '#5cc8ff', '#ff7ac2', '#9ad42a'][k], 5)
            if (isNow && q.load > 0) box(c, px + 10, yOf(q.d) + 90, 180 * Math.min(1, q.load / 1.1), 20, 8, GRN, 3)
          }
          for (const q of blocks) {
            if (q.hit || yOf(q.d) < -80 || yOf(q.d) > 980) continue
            const bx = LANES[q.lane]
            box(c, bx - 62, yOf(q.d) - 34, 124, 30, 12, '#8b5a2b', 5)
            box(c, bx - 52, yOf(q.d) - 4, 112, 30, 12, '#a9713a', 5)
            disc(c, bx - 46, yOf(q.d) - 19, 9, '#e0b27a')
          }
          loco(c, x, LOCO_Y, io.held('driver', 0), () => {
            io.seat(c, 'driver', x - 1, LOCO_Y + 34, 30)
          })
          box(c, x - 46, LOCO_Y + 112, 92, 110, 14, '#4b465c', 6)
          io.seat(c, 'stoker', x, LOCO_Y + 160, 28)
          io.seat(c, 'points', 100, 800, 42)
          txt(c, 'Стрелки', 100, 862, 22, { st: '#fff' })
          box(c, 1420, 150, 64, 560, 26, PAPER, 6)
          for (const [a, b, col] of [
            [0, 25, '#5cc8ff'],
            [25, 88, GRN],
            [88, 100, RED],
          ]) {
            c.fillStyle = col
            c.fillRect(1430, 700 - b * 5.4, 44, (b - a) * 5.4)
          }
          c.fillStyle = INK
          c.beginPath()
          c.moveTo(1416, 700 - heat * 5.4)
          c.lineTo(1384, 700 - heat * 5.4 - 20)
          c.lineTo(1384, 700 - heat * 5.4 + 20)
          c.fill()
          txt(c, 'Пар', 1452, 744, 32, { st: '#fff' })
          if (heat > 84) txt(c, 'Лейте воду!', 1452, 790, 26, { col: RED, st: '#fff' })
          if (heat < 25) txt(c, 'Нужен уголь!', 1452, 790, 26, { col: RED, st: '#fff' })
          const stop = nextStop()
          if (stop && stop.d - pos < 1700 && stop.d - pos > 200) txt(c, `Станция ${stop.lane ? 'справа' : 'слева'} через ${Math.round((stop.d - pos) / 20)} м`, 800, 118, 32, { col: RED, st: '#fff' })
        })
      },
    }
  },
})
