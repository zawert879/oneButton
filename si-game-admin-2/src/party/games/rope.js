import { face, rr, size1, spread, txt } from '../core/draw'
import { tap } from '../core/input'
import { rnd } from '../core/math'
import { P } from '../core/players'
import { boom, snd } from '../core/sound'
import { INK, RED, TAU } from '../core/theme'

export const ropeGame = {
  id: 'rope',
  cat: 'live',
  name: 'Скакалка',
  key: 'Нажми, чтобы подпрыгнуть',
  rule: 'Скакалка крутится всё быстрее. Задела второй раз: выбываешь. Последний на ногах побеждает.',
  bg: '#ff9fb8',
  pic(c) {
    c.strokeStyle = INK
    c.lineWidth = 7
    c.beginPath()
    c.moveTo(14, 70)
    c.quadraticCurveTo(160, 250, 306, 70)
    c.stroke()
    ;[1, 5, 8, 3].forEach((i, k) => face(c, 68 + k * 62, 86 - (k % 2) * 16, 25, P[i], { ly: 1 }))
  },
  make(ps) {
    const D = 0.52,
      st = new Map(ps.map(p => [p, { j: -1, rest: 0, lives: 2, hurt: 0, e: rnd(-0.1, 0.1) }])),
      out = []
    let f = 0.35,
      per = 1.7,
      turn = 0,
      over = null
    const h = s => (s.j < 0 ? 0 : 600 * (s.j / D) * (1 - s.j / D)),
      live = () => ps.filter(p => st.get(p).lives > 0)
    return {
      get over() {
        return over
      },
      dead: p => st.get(p).lives <= 0,
      note: p => (st.get(p).out ? 'продержался ' + st.get(p).out + ' об.' : 'остался на ногах'),
      press(p) {
        const s = st.get(p)
        if (s.lives > 0 && s.j < 0 && s.rest <= 0) {
          s.j = 0
          snd(320 + p.i * 20, 0.12, 'triangle', 0.07, 640)
        }
      },
      ai(p) {
        const s = st.get(p)
        if (s.lives > 0 && s.j < 0 && (1 - f) * per < 0.26 + s.e && (1 - f) * per > 0.02) tap(p)
      },
      update(dt) {
        for (const s of st.values()) {
          s.hurt -= dt
          s.rest -= dt
          if (s.j >= 0 && (s.j += dt) >= D) {
            s.j = -1
            s.rest = 0.12
          }
        }
        if (over) return
        f += dt / per
        if (f >= 1) {
          f -= 1
          turn++
          snd(120, 0.06, 'square', 0.08)
          const g = []
          for (const p of live()) {
            const s = st.get(p)
            s.e = rnd(-0.13, 0.13) * (Math.random() < 0.14 ? 2.4 : 1)
            if (h(s) < 28) {
              s.lives--
              s.hurt = 0.8
              boom()
              if (!s.lives) {
                s.out = turn
                g.push(p)
              }
            }
          }
          if (g.length) out.push(g)
          per = Math.max(0.58, 1.6 * 0.957 ** turn) * (turn > 9 ? rnd(0.86, 1.12) : 1)
          const l = live()
          if (l.length <= (ps.length > 1 ? 1 : 0)) over = [...(l.length ? [l] : []), ...out.slice().reverse()]
        }
      },
      draw(c) {
        rr(c, 40, 640, 1520, 190, 40)
        c.fillStyle = '#ff7d9c'
        c.fill()
        const y = Math.cos(f * TAU),
          front = Math.sin(f * TAU) < 0,
          rope = () => {
            c.strokeStyle = INK
            c.lineWidth = front ? 16 : 9
            c.lineCap = 'round'
            c.beginPath()
            c.moveTo(70, 430)
            c.bezierCurveTo(300, 430 + y * 390, 1300, 430 + y * 390, 1530, 430)
            c.stroke()
          }
        if (!front) rope()
        const R = size1(ps.length, 72) * 0.98
        ps.forEach((p, k) => {
          const s = st.get(p),
            x = spread(ps.length, k, 150, 1450),
            d = s.lives <= 0
          c.fillStyle = '#0003'
          c.beginPath()
          c.ellipse(x, 730, R * 0.9, R * 0.24, 0, 0, TAU)
          c.fill()
          face(c, x, 730 - R * 0.9 - h(s), R, p, {
            down: s.j >= 0 && s.j < 0.08,
            dead: d || s.hurt > 0,
            a: d ? 0.35 : 1,
            rot: s.hurt > 0 ? Math.sin(s.hurt * 40) * 0.12 : 0,
          })
          if (!d)
            for (let i = 0; i < s.lives; i++) {
              c.fillStyle = RED
              c.beginPath()
              c.arc(x + (i - (s.lives - 1) / 2) * 26, 790, 9, 0, TAU)
              c.fill()
            }
        })
        if (front) rope()
        c.fillStyle = INK
        rr(c, 48, 410, 34, 300, 14)
        c.fill()
        rr(c, 1518, 410, 34, 300, 14)
        c.fill()
        txt(c, 'Оборот ' + turn, 800, 60, 46)
      },
    }
  },
}
