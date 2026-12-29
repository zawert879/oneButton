import { arrow, box, disc, field, line, txt } from '../../core/draw'
import { clamp, rnd } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, PAPER, RED, TAU } from '../../core/theme'
import { crew, pairRoles, teamsFor } from '../kit'

const LIMIT = 90
const FINISH = 12500
const FALL = 0.95
const FRAMES = ['#e8372f', '#3b6cff', '#1f9d4d']

const rider = (c, x, y, a, spin, col, draw) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.lineWidth = 16
  c.strokeStyle = INK
  c.beginPath()
  c.ellipse(0, -62, 13, 62, 0, 0, TAU)
  c.stroke()
  line(c, 0, -120, 0, -210, 14, col)
  line(c, -58, -218, 58, -218, 12, INK)
  for (const k of [-1, 1]) {
    const up = Math.sin(spin + (k > 0 ? Math.PI : 0)) * 24
    line(c, k * 18, -150, k * 26, -72 + up, 15, '#4b465c')
    box(c, k * 26 - 15, -74 + up, 30, 14, 6, INK)
  }
  box(c, -36, -206, 72, 74, 26, col, 6)
  draw?.()
  c.restore()
}

export const bikeGame = crew({
  id: 'bike',
  cat: 'body',
  name: 'Велосипед',
  key: 'Один крутит педали, другой держит равновесие',
  rule: 'Педали жмут по очереди: левая, правая, левая. Чем быстрее едете, тем легче не упасть. Ветер толкает вбок, на горке крутить тяжелее.',
  bg: '#bfe3a0',
  roles: (n, b) =>
    pairRoles(
      b,
      k => ({ id: `pedal${k}`, name: 'Педали', keys: ['Левая педаль', 'Правая педаль'] }),
      k => ({ id: `lean${k}`, name: 'Равновесие', keys: ['← Наклон', 'Наклон →'] }),
    ),
  pic(c) {
    c.fillStyle = '#77738a'
    c.beginPath()
    c.moveTo(60, 180)
    c.lineTo(140, 50)
    c.lineTo(180, 50)
    c.lineTo(260, 180)
    c.fill()
    c.save()
    c.scale(0.62, 0.62)
    rider(c, 258, 276, 0.16, 1, FRAMES[0])
    c.restore()
    disc(c, 184, 36, 22, '#ff8c1a', 5)
  },
  make(io) {
    const count = teamsFor(io.b)
    const width = 1560 / count
    const bikes = Array.from({ length: count }, (_, k) => ({ k, pos: 0, v: 120, a: 0, w: 0, last: -1, spin: 0, down: 0, falls: 0, end: 0, gust: 0, wait: rnd(3, 5) }))
    const hill = d => Math.max(0, Math.sin(d / 780) - 0.45)
    const stars = () => (io.T < 50 ? 3 : io.T < 66 ? 2 : 1)
    return {
      press(id, key) {
        if (!id.startsWith('pedal')) return
        const q = bikes[Number(id.at(-1))]
        if (q.down > 0 || q.end) return
        q.v += (q.last === key ? 8 : 58) * (1 - hill(q.pos) * 0.5)
        q.last = key
        snd(key ? 250 : 200, 0.04, 'triangle', 0.04)
      },
      auto(id) {
        const q = bikes[Number(id.at(-1))]
        if (id.startsWith('pedal')) {
          const beat = Math.floor(io.T / 0.18) % 2
          return [beat === 0, beat === 1]
        }
        const need = q.a + q.w * 0.3
        return Math.abs(need) < 0.05 ? 0 : -need
      },
      hud: () => ({ left: LIMIT - io.T, text: count > 1 ? 'Доехать должны все' : 'Не падать!', stars: stars() }),
      update(dt) {
        for (const q of bikes) {
          if (q.end) continue
          if (q.down > 0) {
            q.down -= dt
            if (q.down <= 0) Object.assign(q, { a: 0, w: 0, v: 130, gust: 0 })
            continue
          }
          q.wait -= dt
          if (q.wait <= 0) {
            q.gust = q.gust ? 0 : (Math.random() < 0.5 ? -1 : 1) * rnd(1, 1.9)
            q.wait = q.gust ? rnd(0.9, 1.6) : rnd(2, 4)
          }
          q.v = clamp(q.v * Math.exp(-(0.95 + hill(q.pos) * 0.9) * dt), 40, 460)
          q.pos += q.v * dt
          q.spin += q.v * dt * 0.02
          const shaky = clamp(1.5 - q.v / 300, 0.45, 1.4)
          q.w += (q.a * 5.2 * shaky + q.gust + io.axis(`lean${q.k}`) * 5 + rnd(-3, 3)) * dt
          q.w *= Math.exp(-0.9 * dt)
          q.a += q.w * dt
          if (Math.abs(q.a) > FALL) {
            q.down = 1.7
            q.falls++
            q.a = Math.sign(q.a) * 1.4
            io.fx.pop(20 + width * (q.k + 0.5), 430, 'Бах!', RED, 60)
            snd(140, 0.35, 'sawtooth', 0.12, 50)
          }
          if (q.pos >= FINISH) {
            q.end = io.T
            io.fx.burst(20 + width * (q.k + 0.5), 420, '#ffd21f', 24)
          }
        }
        const falls = bikes.reduce((sum, q) => sum + q.falls, 0)
        if (bikes.every(q => q.end)) io.win(stars(), `Доехали за ${Math.round(io.T)} с, падений ${falls}`)
        else if (io.T >= LIMIT) io.win(bikes.every(q => q.pos > FINISH * 0.8) ? 1 : 0, 'Не доехали')
      },
      draw(c) {
        field(c, '#bfe3a0', () => {
          for (const q of bikes) {
            const left = 20 + width * q.k
            const mid = left + width / 2
            const sky = 330 - hill(q.pos) * 90
            c.save()
            c.beginPath()
            c.rect(left, 0, width, 900)
            c.clip()
            c.fillStyle = '#a8dcf5'
            c.fillRect(left, 0, width, sky + 4)
            for (const k of [-1, 0, 1]) disc(c, mid + k * width * 0.4, sky + 40, width * 0.2, '#8cc977')
            c.fillStyle = q.k % 2 ? '#a9d688' : '#bfe3a0'
            c.fillRect(left, sky, width, 900)
            c.fillStyle = '#77738a'
            c.beginPath()
            c.moveTo(mid - 24, sky)
            c.lineTo(mid + 24, sky)
            c.lineTo(mid + 250, 900)
            c.lineTo(mid - 250, 900)
            c.fill()
            for (let k = 0; k < 9; k++) {
              const z = 1 - ((q.pos / 520 + k / 9) % 1)
              const y = sky + (900 - sky) / (1 + z * 9)
              const w = 40 / (1 + z * 9)
              c.fillStyle = '#fff'
              c.fillRect(mid - w / 5, y - w, w / 2.5, w * 1.6)
              for (const d of [-1, 1]) {
                const x = mid + d * (60 + 1100 / (1 + z * 9) / 2)
                disc(c, x, y - w * 1.4, w * 1.5, '#4fa645', w * 0.1)
              }
            }
            if (q.gust && q.down <= 0) {
              txt(c, 'Ветер!', mid, 200, 40, { col: RED, st: '#fff' })
              arrow(c, mid, 260, q.gust > 0 ? 0 : Math.PI, '#fff', 20)
            }
            if (hill(q.pos) > 0.2) txt(c, 'Горка, крутите!', mid, 150, 34, { st: '#fff' })
            rider(c, mid, 800, q.a, q.spin, FRAMES[q.k], () => {
              io.seat(c, `lean${q.k}`, 0, -262, 46)
              io.seat(c, `pedal${q.k}`, 0, -168, 30)
            })
            if (q.end) txt(c, 'Финиш!', mid, 420, 70, { col: GRN, st: '#fff' })
            box(c, left + 24, 824, width - 48, 40, 20, PAPER, 4)
            box(c, left + 30, 830, Math.max(28, (width - 60) * Math.min(1, q.pos / FINISH)), 28, 14, FRAMES[q.k])
            c.restore()
            if (q.k) line(c, left, 100, left, 890, 8, '#fff')
          }
        })
      },
    }
  },
})
