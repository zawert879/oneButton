import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, rnd } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, RED } from '../../core/theme'
import { crew } from '../kit'

const LIMIT = 95
const FINISH = 15000
const HP = 10
const GAP = 96
const BASE = 720
const BEND = 74
const HALF = 58

export const sofaGame = crew({
  id: 'sofa',
  cat: 'thing',
  name: 'Диван',
  key: 'Каждый несёт свой край',
  rule: 'Длинный диван едет по коридору сам, а вы двигаете свои части влево и вправо. Изгибайтесь вместе с поворотами и не чиркайте стены.',
  bg: '#e6d3ba',
  roles: (n, b) => {
    const count = clamp(Math.ceil(b / 2), 2, 6)
    return Array.from({ length: count }, (_, k) => ({ id: `part${k}`, name: k === 0 ? 'Передний край' : k === count - 1 ? 'Задний край' : `Середина ${count > 3 ? k : ''}`.trim(), keys: ['← Левее', 'Правее →'] }))
  },
  pic(c) {
    c.fillStyle = '#8d6f52'
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(90, 0)
    c.quadraticCurveTo(70, 90, 110, 180)
    c.lineTo(0, 180)
    c.fill()
    c.beginPath()
    c.moveTo(320, 0)
    c.lineTo(210, 0)
    c.quadraticCurveTo(190, 90, 230, 180)
    c.lineTo(320, 180)
    c.fill()
    line(c, 150, 30, 140, 90, 56, INK)
    line(c, 140, 90, 164, 150, 56, INK)
    line(c, 150, 30, 140, 90, 44, RED)
    line(c, 140, 90, 164, 150, 44, RED)
  },
  make(io) {
    const count = io.roles.length
    const seeds = [rnd(0, 6), rnd(0, 6), rnd(0, 6)]
    const ramp = d => clamp((d - 700) / 1200, 0, 1) * clamp((FINISH - d) / 700, 0, 1)
    const mid = d => 800 + ramp(d) * (190 * Math.sin(d / 520 + seeds[0]) + 120 * Math.sin(d / 270 + seeds[1]))
    const wide = d => 296 - 112 * clamp(d / FINISH, 0, 1) + 26 * Math.sin(d / 700 + seeds[2]) + (1 - ramp(d)) * 90
    const parts = Array.from({ length: count }, (_, k) => ({ k, x: 800, v: 0, hurt: 0, side: 0 }))
    const lots = []
    for (let d = 2200; d < FINISH - 900; d += rnd(1000, 1500)) lots.push({ d, side: Math.random() < 0.5 ? -1 : 1, kind: Math.random() < 0.5 })
    let pos = 0
    let hp = HP
    let bumps = 0
    const placeOf = k => pos - k * GAP
    const wallsAt = d => {
      const lot = lots.find(q => Math.abs(q.d - d) < 60)
      const left = mid(d) - wide(d) + (lot?.side === -1 ? 74 : 0)
      const right = mid(d) + wide(d) - (lot?.side === 1 ? 74 : 0)
      return { left, right }
    }
    const stars = () => (bumps <= 2 ? 3 : bumps <= 5 ? 2 : 1)
    return {
      auto(id) {
        const q = parts[Number(id.slice(4))]
        const ahead = [40, 110, 170].map(shift => wallsAt(placeOf(q.k) + shift))
        const goal = (Math.max(...ahead.map(w => w.left)) + Math.min(...ahead.map(w => w.right))) / 2
        const d = goal - q.x - q.v * 0.08
        return Math.abs(d) < 14 ? 0 : d
      },
      hud: () => ({ left: LIMIT - io.T, hp, max: HP, text: `До двери ${Math.max(0, Math.ceil((FINISH - pos) / 100))} м`, stars: stars() }),
      update(dt) {
        pos += (175 + 45 * clamp(pos / FINISH, 0, 1)) * (parts.some(q => q.hurt > 0.6) ? 0.45 : 1) * dt
        for (const q of parts) {
          q.hurt -= dt
          q.v += (io.axis(`part${q.k}`) * 430 - q.v) * Math.min(1, dt * 9)
          q.x += q.v * dt
        }
        for (let pass = 0; pass < 3; pass++)
          for (let k = 1; k < count; k++) {
            const d = parts[k].x - parts[k - 1].x
            const extra = Math.abs(d) - BEND
            if (extra <= 0) continue
            parts[k].x -= (Math.sign(d) * extra) / 2
            parts[k - 1].x += (Math.sign(d) * extra) / 2
          }
        for (const q of parts) {
          const { left, right } = wallsAt(placeOf(q.k))
          const isLeft = q.x - HALF < left
          if (!isLeft && q.x + HALF <= right) continue
          q.x = isLeft ? left + HALF : right - HALF
          q.v = isLeft ? 160 : -160
          if (q.hurt > 0) continue
          q.hurt = 1
          q.side = isLeft ? -1 : 1
          bumps++
          hp--
          io.fx.burst(q.x + q.side * HALF, BASE - (count - 1 - q.k) * GAP, '#b98a4a', 12)
          io.fx.pop(q.x, BASE - (count - 1 - q.k) * GAP - 20, 'Хрусть!', RED, 40)
          snd(200, 0.2, 'sawtooth', 0.1, 90)
        }
        if (hp <= 0) io.win(0, 'Диван развалился')
        else if (pos >= FINISH) io.win(stars(), `Занесли! Царапин: ${bumps}`)
        else if (io.T >= LIMIT) io.win(pos > FINISH * 0.8 ? 1 : 0, 'Не успели занести')
      },
      draw(c) {
        field(c, '#e6d3ba', () => {
          const top = BASE - (count - 1) * GAP
          const at = d => top - (d - pos)
          for (let k = Math.floor((pos - 300) / 90); at(k * 90) > -100; k++) line(c, 0, at(k * 90), 1600, at(k * 90), 3, '#d6bf9f')
          for (const side of ['left', 'right']) {
            c.fillStyle = '#8d6f52'
            c.strokeStyle = INK
            c.lineWidth = 9
            c.beginPath()
            const edge = side === 'left' ? -20 : 1620
            c.moveTo(edge, -20)
            for (let y = -20; y <= 920; y += 20) {
              const d = pos + top - y
              c.lineTo(mid(d) + (side === 'left' ? -wide(d) : wide(d)), y)
            }
            c.lineTo(edge, 920)
            c.closePath()
            c.fill()
            c.stroke()
          }
          for (const q of lots) {
            const y = at(q.d)
            if (y < -80 || y > 980) continue
            const x = mid(q.d) + q.side * (wide(q.d) - 34)
            if (q.kind) {
              box(c, x - 34, y - 54, 68, 108, 10, '#b98a4a', 6)
              line(c, x - 24, y, x + 24, y, 5, INK)
            } else {
              disc(c, x, y, 36, '#1f8a4d', 6)
              disc(c, x, y, 17, '#b9722e', 5)
            }
          }
          if (at(FINISH) > -60) {
            c.fillStyle = GRN
            c.fillRect(mid(FINISH) - wide(FINISH), at(FINISH) - 12, wide(FINISH) * 2, 24)
            txt(c, 'Дверь', mid(FINISH), at(FINISH) - 46, 50, { st: '#fff' })
          }
          for (const [w, col] of [
            [118, INK],
            [102, RED],
            [58, '#ff6a5e'],
          ]) {
            c.strokeStyle = col
            c.lineWidth = w
            c.lineCap = 'round'
            c.lineJoin = 'round'
            c.beginPath()
            parts.forEach((q, k) => (k ? c.lineTo(q.x, top + k * GAP) : c.moveTo(q.x, top)))
            c.stroke()
          }
          c.lineCap = 'butt'
          parts.forEach((q, k) => {
            io.seat(c, `part${k}`, q.x, top + k * GAP, 32, { dead: q.hurt > 0.4 })
            if (q.hurt > 0.5) disc(c, q.x + q.side * HALF, top + k * GAP, 16, '#ffe23d', 5)
          })
        })
      },
    }
  },
})
