import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, rnd } from '../../core/math'
import { boom, snd } from '../../core/sound'
import { INK, PAPER, PI, RED } from '../../core/theme'
import { crew, near } from '../kit'

const FINISH = 31000
const LIMIT = 85
const HALF = 190
const CAR_Y = 690
const TOP_SPEED = 780

const bend = d => 230 * Math.sin(d / 950) + 150 * Math.sin(d / 330) * clamp(Math.sin(d / 2600) * 2, 0, 1)
const slope = d => (bend(d + 10) - bend(d - 10)) / 20
const NIGHTS = [
  [7000, 11500],
  [19000, 24000],
]
const isNight = d => NIGHTS.some(([a, b]) => d > a && d < b)

const cow = (c, x, y, d) => {
  c.save()
  c.translate(x, y)
  c.scale(d, 1)
  for (const k of [-26, -10, 14, 28]) line(c, k, 14, k, 34, 8, INK)
  box(c, -40, -22, 80, 44, 20, '#fff', 5)
  disc(c, -14, -6, 11, INK)
  disc(c, 16, 6, 9, INK)
  box(c, 32, -34, 34, 30, 10, '#fff', 5)
  disc(c, 56, -14, 8, '#ffb3d1', 3)
  disc(c, 46, -24, 4, INK)
  c.restore()
}

const auto = (c, x, y, a, draw) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  for (const [q, w] of [
    [-50, -46],
    [50, -46],
    [-50, 46],
    [50, 46],
  ])
    box(c, q - 11, w - 20, 22, 40, 7, INK)
  box(c, -48, -84, 96, 168, 30, RED, 6)
  box(c, -36, -40, 72, 88, 16, '#bfe8ff', 5)
  disc(c, -30, -74, 9, '#ffe88a', 3)
  disc(c, 30, -74, 9, '#ffe88a', 3)
  draw?.()
  c.restore()
}

export const rallyGame = crew({
  id: 'rally',
  cat: 'ride',
  name: 'Ралли',
  key: 'Один рулит, второй жмёт на газ и тормоз',
  rule: 'Доехать до финиша вместе. В темноте кто-то держит фары, а коровы уходят с дороги только от гудка.',
  bg: '#8fd14f',
  swap: 26,
  roles: () => [
    { id: 'wheel', name: 'Руль', keys: ['← Влево', 'Вправо →'] },
    { id: 'feet', name: 'Педали', keys: ['Газ', 'Тормоз'] },
    { id: 'horn', name: 'Фары и гудок', keys: ['Фары', 'Гудок'], extra: true },
  ],
  pic(c) {
    c.fillStyle = '#55506a'
    c.beginPath()
    c.moveTo(90, 180)
    c.quadraticCurveTo(110, 80, 190, 0)
    c.lineTo(300, 0)
    c.quadraticCurveTo(230, 90, 230, 180)
    c.fill()
    c.save()
    c.scale(0.75, 0.75)
    auto(c, 214, 150, 0.2)
    c.restore()
    cow(c, 268, 46, -1)
  },
  make(io) {
    const cows = Array.from({ length: 10 }, (_, k) => ({ d: 3600 + k * 2650 + rnd(-300, 300), off: rnd(-70, 70), walk: 0, side: rnd(-1, 1) < 0 ? -1 : 1 }))
    const trees = Array.from({ length: 26 }, (_, k) => ({ d: k * 170, side: k % 2 ? 1 : -1, off: rnd(60, 330), r: rnd(28, 48) }))
    let x = 800
    let v = 0
    let pos = 0
    let hits = 0
    let honk = 0
    const cowX = item => 800 + bend(item.d) + item.off + item.side * item.walk * 420
    const isRoad = () => Math.abs(x - 800 - bend(pos)) < HALF - 20
    return {
      press(id, key) {
        if (id === 'horn' && key === 1) {
          honk = 0.4
          snd(300, 0.3, 'square', 0.08)
          snd(380, 0.3, 'square', 0.06)
        }
      },
      auto(id) {
        if (id === 'wheel') {
          const d = 800 + bend(pos + v * 0.16) - x
          return Math.abs(d) < 22 ? 0 : d
        }
        if (id === 'feet') {
          const steep = Math.max(...[60, 160, 280, 400].map(q => Math.abs(slope(pos + q))))
          const item = cows.find(q => q.walk < 0.5 && q.d > pos && q.d < pos + v * 0.55)
          const top = item ? 60 : Math.min(TOP_SPEED, 150 / Math.max(0.05, steep - 0.32))
          return [v < top, v > top + 70]
        }
        return [isNight(pos + 200), cows.some(q => q.walk < 0.1 && q.d > pos && q.d < pos + 620) && honk <= 0]
      },
      hud: () => ({
        left: LIMIT - io.T,
        text: `До финиша ${Math.max(0, Math.round((FINISH - pos) / 100))} м`,
        stars: io.T < 56 ? 3 : io.T < 68 ? 2 : 1,
      }),
      update(dt) {
        honk -= dt
        const isGas = io.held('feet', 0)
        v += (io.held('feet', 1) ? -760 : isGas ? 330 : -130) * dt
        v = clamp(v, 0, TOP_SPEED)
        if (!isRoad()) v = Math.min(v, near(v, 240, 1100 * dt))
        x += io.axis('wheel') * (v > 20 ? 200 + v * 0.35 : 0) * dt
        x = clamp(x, 120, 1480)
        pos += v * dt
        for (const item of cows) {
          const gap = item.d - pos
          if (item.walk > 0 || (honk > 0 && gap > 0 && gap < 700)) item.walk = Math.min(1, item.walk + dt * 1.6)
          if (Math.abs(gap) < 90 && item.walk < 0.55 && Math.abs(cowX(item) - x) < 84) {
            item.walk = 1
            v = 0
            hits++
            io.fx.burst(x, CAR_Y - 90, '#fff', 16)
            io.fx.pop(x, CAR_Y - 150, 'Му!', RED, 60)
            boom()
          }
        }
        if (pos >= FINISH) io.win(io.T < 56 ? 3 : io.T < 68 ? 2 : 1, `Финиш за ${Math.round(io.T)} с`)
        else if (io.T >= LIMIT) io.win(0, 'Не успели до финиша')
      },
      draw(c) {
        field(c, '#8fd14f', () => {
          const yOf = d => CAR_Y - (d - pos)
          for (let k = Math.floor((pos - 300) / 160); k * 160 < pos + 900; k++) {
            if (k % 2) continue
            c.fillStyle = '#83c645'
            c.fillRect(0, yOf(k * 160) - 160, 1600, 160)
          }
          for (const [w, col] of [
            [HALF + 16, '#fff'],
            [HALF, '#55506a'],
          ]) {
            c.fillStyle = col
            c.beginPath()
            for (let q = -260; q <= 860; q += 40) c.lineTo(800 + bend(pos + q) - w, CAR_Y - q)
            for (let q = 860; q >= -260; q -= 40) c.lineTo(800 + bend(pos + q) + w, CAR_Y - q)
            c.fill()
          }
          for (let k = Math.floor((pos - 260) / 130); k * 130 < pos + 860; k++) {
            const d = k * 130
            line(c, 800 + bend(d), yOf(d), 800 + bend(d + 60), yOf(d + 60), 9, '#fff9')
          }
          if (FINISH < pos + 900) {
            for (let k = 0; k < 12; k++)
              for (const row of [0, 1]) {
                c.fillStyle = (k + row) % 2 ? INK : '#fff'
                c.fillRect(800 + bend(FINISH) - HALF + (k * HALF) / 6, yOf(FINISH) - row * 32, HALF / 6, 32)
              }
          }
          for (const item of trees) {
            const d = pos - 300 + ((((item.d - pos) % 4420) + 4420) % 4420)
            const side = 800 + bend(d) + item.side * (HALF + item.off)
            disc(c, side, yOf(d), item.r, '#2f9e55', 5)
            disc(c, side - item.r * 0.3, yOf(d) - item.r * 0.3, item.r * 0.35, '#5cc777')
          }
          for (const item of cows) if (item.d > pos - 300 && item.d < pos + 900) cow(c, cowX(item), yOf(item.d), item.side)
          auto(c, x, CAR_Y, clamp(io.axis('wheel') * 0.22, -PI, PI), () => {
            io.seat(c, 'wheel', -17, -8, 20)
            io.seat(c, 'feet', 18, 24, 20)
          })
          if (honk > 0) txt(c, 'Би-бип!', x, CAR_Y - 130, 46, { col: RED, st: '#fff' })
          if (isNight(pos)) {
            c.fillStyle = '#0d0b18f2'
            c.beginPath()
            c.rect(0, 0, 1600, 900)
            if (io.held('horn', 0)) {
              c.moveTo(x - 50, CAR_Y + 100)
              c.lineTo(x + 50, CAR_Y + 100)
              c.lineTo(x + 400, CAR_Y - 640)
              c.quadraticCurveTo(x, CAR_Y - 760, x - 400, CAR_Y - 640)
              c.closePath()
            } else {
              c.moveTo(x + 105, CAR_Y)
              c.arc(x, CAR_Y, 105, 0, PI * 2)
            }
            c.fill('evenodd')
            if (!io.held('horn', 0)) txt(c, 'Темно! Держите фары', 800, 300, 60, { col: PAPER })
          }
          c.fillStyle = '#fff8'
          c.fillRect(1500, 130, 22, 700)
          c.fillStyle = RED
          c.fillRect(1500, 830 - (700 * Math.min(pos, FINISH)) / FINISH, 22, (700 * Math.min(pos, FINISH)) / FINISH)
          if (hits) txt(c, `Коров: ${hits}`, 110, 850, 32, { st: '#fff' })
        })
      },
    }
  },
})
