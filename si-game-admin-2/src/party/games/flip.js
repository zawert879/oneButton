import { cap, face, field } from '../core/draw'
import { tap } from '../core/input'
import { far, game, lineup } from '../core/kit'
import { clamp, rnd } from '../core/math'
import { P } from '../core/players'
import { boom, snd } from '../core/sound'
import { INK, PI, W } from '../core/theme'

export const flipGame = {
  id: 'flip',
  cat: 'live',
  name: 'Вверх ногами',
  key: 'Нажми, чтобы упасть на другую сторону',
  rule: 'Пол и потолок меняются местами по нажатию. Уворачивайся от шипов, они всё быстрее.',
  bg: '#17b8a6',
  pic(c) {
    c.fillStyle = INK
    c.fillRect(0, 0, 320, 26)
    c.fillRect(0, 154, 320, 26)
    c.fillStyle = '#fff'
    for (const [x, y, d] of [
      [150, 154, -1],
      [176, 154, -1],
      [252, 26, 1],
      [278, 26, 1],
    ]) {
      c.beginPath()
      c.moveTo(x - 13, y)
      c.lineTo(x + 13, y)
      c.lineTo(x, y + d * 44)
      c.fill()
    }
    face(c, 66, 130, 24, P[3], { lx: 1 })
    face(c, 164, 50, 24, P[9], { lx: 1, rot: PI })
  },
  make: ps => {
    const X = lineup(ps.length, 440, 440),
      B = []
    let v = 430,
      id = 0
    return game(
      ps,
      (p, k) => ({ x: X(k), u: 0, side: 0, live: true, g: 0, e: 0.4, id: 0, vy: 0, y: 0 }),
      (o, S) => {
        const yy = s => 704 - s.u * 508
        return {
          dead: p => !S(p).live,
          note: p => 'шипов пройдено: ' + S(p).g,
          press(p) {
            const s = S(p)
            if (s.live) {
              s.side = 1 - s.side
              snd(s.side ? 420 : 300, 0.08, 'triangle', 0.06, s.side ? 640 : 180)
            }
          },
          ai(p) {
            const s = S(p)
            if (!s.live) return
            const b = B.find(b => b.x + b.w > s.x - 34)
            if (!b) return
            if (b.id != s.id) {
              s.id = b.id
              s.e = Math.random() < 0.05 + o.T * 0.0012 ? rnd(0.02, 0.12) : rnd(0.26, 0.48)
            }
            if (b.side == s.side && (b.x - s.x) / v < s.e) tap(p)
          },
          update(dt) {
            o.T += dt
            for (const p of ps) {
              const s = S(p)
              if (!s.live) {
                s.vy += 1600 * dt
                s.y += s.vy * dt
                s.x -= v * 0.4 * dt
              }
            }
            if (o.over) return
            v = Math.min(1700, 430 + o.T * 19)
            for (const b of B) b.x -= v * dt
            if (B[0]?.x < -400) B.shift()
            const l = B.at(-1)
            if (!l || l.x + l.w < W - l.gap)
              B.push({
                x: W + 60,
                w: rnd(60, 200),
                h: rnd(90, 230),
                side: Math.random() < 0.5 ? 0 : 1,
                id: ++id,
                gap: v * rnd(0.5, 0.9) - 60,
              })
            for (const p of ps) {
              const s = S(p)
              if (!s.live) continue
              s.u = clamp(s.u + ((s.side ? 1 : -1) * dt) / 0.2, 0, 1)
              const y = yy(s)
              for (const b of B) {
                if (
                  b.x < s.x + 22 &&
                  b.x + b.w > s.x - 22 &&
                  (b.side ? y - 22 < 172 + b.h * 0.85 : y + 22 > 728 - b.h * 0.85)
                ) {
                  s.live = false
                  s.y = y
                  s.vy = -300
                  boom()
                  break
                }
                if (b.x + b.w < s.x - 24) s.g = Math.max(s.g, b.id)
              }
            }
            o.over = far(ps, S)
          },
          draw(c) {
            field(c, '#17b8a6', () => {
              c.fillStyle = '#ffffff18'
              for (let k = 0; k < 12; k++)
                c.fillRect(((((k * 160 - o.T * 220) % 1920) + 1920) % 1920) - 160, 172, 70, 556)
              c.fillStyle = '#0d5c53'
              c.fillRect(0, 0, W, 172)
              c.fillRect(0, 728, W, 200)
              c.fillStyle = INK
              c.fillRect(0, 164, W, 8)
              c.fillRect(0, 728, W, 8)
              for (const b of B) {
                const m = Math.max(1, Math.round(b.w / 50)),
                  w = b.w / m,
                  y = b.side ? 172 : 728,
                  d = b.side ? 1 : -1
                c.fillStyle = '#fff'
                c.strokeStyle = INK
                c.lineWidth = 6
                c.lineJoin = 'round'
                for (let k = 0; k < m; k++) {
                  c.beginPath()
                  c.moveTo(b.x + k * w, y)
                  c.lineTo(b.x + (k + 1) * w, y)
                  c.lineTo(b.x + (k + 0.5) * w, y + d * b.h)
                  c.closePath()
                  c.fill()
                  c.stroke()
                }
              }
              for (const p of ps) {
                const s = S(p),
                  y = s.live ? yy(s) : s.y
                if (y < 1000) face(c, s.x, y, 29, p, { lx: 1, dead: !s.live, rot: s.live ? s.u * PI : o.T * 7 })
              }
              cap(c, 'Шипов: ' + Math.max(...ps.map(p => S(p).g)))
            })
          },
        }
      },
    )
  },
}
