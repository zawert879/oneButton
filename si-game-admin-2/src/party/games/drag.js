import { box, face, field, line, txt } from '../core/draw'
import { tap } from '../core/input'
import { game, series } from '../core/kit'
import { rank, rnd } from '../core/math'
import { P } from '../core/players'
import { boom, snd } from '../core/sound'
import { RED } from '../core/theme'

export const dragGame = {
  id: 'drag',
  cat: 'race',
  name: 'Дрэг-рейсинг',
  key: 'Нажми, чтобы переключить передачу',
  rule: 'Стрелка оборотов ползёт вверх. Переключай в зелёной зоне: рано теряешь тягу, поздно глохнешь. Три заезда.',
  bg: '#5b566c',
  pic(c) {
    box(c, 40, 30, 240, 34, 17, '#fff', 5)
    box(c, 206, 33, 50, 28, 8, '#3ecf6b')
    line(c, 188, 24, 188, 70, 8, RED)
    line(c, 0, 150, 320, 150, 4, '#fff')
    face(c, 86, 118, 26, P[10], { lx: 1 })
    face(c, 216, 118, 26, P[3], { lx: 1 })
  },
  make: series(ps => {
    const n = ps.length,
      DUR = [1.1, 1.2, 1.35, 1.5],
      ACC = [520, 430, 330, 250, 170],
      END = 5400
    return game(
      ps,
      () => ({ g: 0, rpm: 0.25, q: 1, v: 0, x: 0, done: 0, t: rnd(0.76, 0.95), msg: '', mt: 0 }),
      (o, S) => ({
        dead: () => false,
        note: () => '',
        press(p) {
          const s = S(p)
          if (s.g > 3 || s.done || o.over) return
          const r = s.rpm
          s.q = r > 0.8 && r < 0.93 ? 1.35 : r > 0.67 ? 1 : 0.55
          s.msg = s.q > 1 ? 'отлично!' : s.q == 1 ? 'неплохо' : 'рано'
          s.mt = 0.7
          s.g++
          s.rpm = 0.25
          s.t = rnd(0.74, 0.96)
          snd(s.q > 1 ? 700 : 300, 0.12, 'sawtooth', 0.05, s.q > 1 ? 1000 : 200)
        },
        ai(p) {
          const s = S(p)
          if (s.g < 4 && s.rpm > s.t) tap(p)
        },
        update(dt) {
          o.T += dt
          if (o.over) return
          for (const p of ps) {
            const s = S(p)
            s.mt -= dt
            if (s.done) continue
            if (s.g < 4 && (s.rpm += (0.75 / DUR[s.g]) * dt) >= 1) {
              s.q = 0.4
              s.g++
              s.rpm = 0.25
              s.msg = 'поздно'
              s.mt = 0.7
              s.t = rnd(0.74, 0.96)
              boom()
            }
            s.v += ACC[s.g] * s.q * dt
            s.x += s.v * dt
            if (s.x >= END) s.done = o.T - (s.x - END) / s.v
          }
          if (ps.every(p => S(p).done) || o.T > 16) o.over = rank(ps, p => (S(p).done ? -S(p).done : S(p).x - 1e6))
        },
        draw(c) {
          field(c, '#5b566c', () => {
            const h = Math.min(104, 840 / n),
              y0 = 450 - (h * n) / 2
            c.fillStyle = '#fff'
            for (let k = 0; k < n * 2; k++)
              if (k % 2) c.fillRect(1500, y0 + (k * h) / 2, 16, h / 2)
              else c.fillRect(1516, y0 + (k * h) / 2, 16, h / 2)
            ps.forEach((p, k) => {
              const s = S(p),
                y = y0 + h * (k + 0.5),
                r = h * 0.36
              if (k) ((c.fillStyle = '#ffffff33'), c.fillRect(20, y - h / 2 - 1, 1560, 3))
              box(c, 40, y - h * 0.24, 300, h * 0.48, h * 0.2, '#fff', 4)
              box(c, 40 + 300 * 0.8, y - h * 0.2, 300 * 0.13, h * 0.4, 6, '#3ecf6b')
              if (s.g < 4) line(c, 40 + 300 * s.rpm, y - h * 0.3, 40 + 300 * s.rpm, y + h * 0.3, 7, RED)
              txt(c, String(s.g + 1), 366, y, h * 0.42, { col: '#fff' })
              const x = 420 + Math.min(1, s.x / END) * 1080
              if (s.v > 300) line(c, x - r - 20 - s.v * 0.03, y, x - r, y, 6, '#ffffff77')
              face(c, x, y, r, p, { lx: 1, down: p.down })
              if (s.mt > 0 && !s.done)
                txt(c, s.msg, x + r + 16, y, h * 0.32, {
                  al: 'left',
                  thin: 1,
                  col: s.q > 1 ? '#7dffa5' : s.q < 1 ? '#ff9b94' : '#fff',
                })
            })
          })
        },
      }),
    )
  }, 3),
}
