import { face, rr, txt } from '../core/draw'
import { tap } from '../core/input'
import { num, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { boom, snd, tune } from '../core/sound'
import { COL, GRN, INK, PAPER, RED, TAU } from '../core/theme'

export const lightGame = {
  id: 'light',
  cat: 'race',
  name: 'Светофор',
  key: 'Быстро нажимай, пока зелёный',
  rule: 'Каждое нажатие делает шаг. Нажал на красный: летишь назад. Побеждает тот, кто первым добежит до флага.',
  bg: '#c9ef8f',
  pic(c) {
    c.fillStyle = '#fffdf5'
    c.fillRect(0, 60, 320, 120)
    c.fillStyle = INK
    rr(c, 116, 10, 88, 42, 20)
    c.fill()
    c.fillStyle = '#5a2320'
    c.beginPath()
    c.arc(139, 31, 14, 0, TAU)
    c.fill()
    c.fillStyle = '#45e07a'
    c.beginPath()
    c.arc(181, 31, 14, 0, TAU)
    c.fill()
    c.fillStyle = INK
    for (let y = 0; y < 12; y++)
      for (let x = 0; x < 2; x++) if ((x + y) % 2) c.fillRect(282 + x * 10, 60 + y * 10, 10, 10)
    ;[
      [7, 220],
      [0, 150],
      [9, 90],
    ].forEach(([i, x], k) => face(c, x, 82 + k * 36, 18, P[i], { lx: 1 }))
  },
  make(ps) {
    const st = new Map(ps.map(p => [p, { x: 0, vx: 0, stun: 0, cd: 0, r: rnd(0.18, 0.4), done: 0 }])),
      fin = []
    let go = true,
      t = 0,
      dur = 2.4,
      T = 0,
      over = null,
      need = ps.length < 4 ? 1 : 3
    return {
      get over() {
        return over
      },
      note: p =>
        st.get(p).done ? 'финиш за ' + num(st.get(p).done, 1) + ' с' : Math.round(st.get(p).x * 100) + '% пути',
      press(p) {
        const s = st.get(p)
        if (over || s.done || s.stun > 0) return
        if (go) {
          s.x = Math.min(1, s.x + 1 / 58)
          snd(300 + s.x * 500, 0.04, 'square', 0.04)
          if (s.x >= 1 - 1e-9) {
            s.done = T
            fin.push(p)
            tune()
          }
        } else if (t > 0.3) {
          s.x = Math.max(0, s.x - 0.24)
          s.stun = 1
          boom()
        }
      },
      ai(p, dt) {
        const s = st.get(p)
        s.cd -= dt
        if (s.cd < 0 && (go ? t > 0.2 : t < s.r)) {
          s.cd = rnd(0.11, 0.19)
          tap(p)
        }
        if (!go && t > 0.5 && s.r) s.n = 0
        if (go && !s.n) {
          s.r = rnd(0.12, 0.325)
          s.n = 1
        }
      },
      update(dt) {
        t += dt
        T += dt
        for (const s of st.values()) {
          s.stun -= dt
          s.vx += (s.x - s.vx) * Math.min(1, dt * 14)
        }
        if (over) return
        if (t > dur) {
          go = !go
          t = 0
          dur = go ? rnd(1.1, 3.4) : rnd(1.1, 2.5)
          snd(go ? 700 : 220, 0.15, 'square', 0.08)
        }
        if (fin.length >= need || T > 75)
          over = [
            ...fin.map(p => [p]),
            ...rank(
              ps.filter(p => !st.get(p).done),
              p => st.get(p).x,
            ),
          ]
      },
      draw(c) {
        rr(c, 40, 16, 1520, 120, 40)
        c.fillStyle = go ? GRN : RED
        c.fill()
        txt(c, go ? 'ЖМИ, ЖМИ, ЖМИ!' : 'СТОЙ!', 800, 80, 74, { col: '#fff' })
        const h = Math.min(100, 740 / ps.length),
          y0 = 150 + (740 - h * ps.length) / 2,
          r = h * 0.42
        rr(c, 40, y0, 1520, h * ps.length, 24)
        c.fillStyle = PAPER
        c.fill()
        c.fillStyle = INK
        const q = (h * ps.length) / Math.round((h * ps.length) / 20)
        for (let k = 0; k * q < h * ps.length - 1; k++)
          for (let j = 0; j < 2; j++) if ((k + j) % 2) c.fillRect(1470 + j * 20, y0 + k * q, 20, q)
        ps.forEach((p, k) => {
          const s = st.get(p),
            y = y0 + h * (k + 0.5)
          if (k) {
            c.fillStyle = '#1d1a2622'
            c.fillRect(40, y0 + h * k - 1.5, 1430, 3)
          }
          c.fillStyle = COL[p.i] + '66'
          c.fillRect(48, y - h * 0.18, s.vx * 1330 + 50, h * 0.36)
          face(c, 100 + s.vx * 1360, y - r * 0.05, r, p, {
            down: p.down,
            dead: s.stun > 0,
            rot: s.stun > 0 ? s.stun * 6 : 0,
            lx: 1,
          })
          const f = fin.indexOf(p)
          if (f >= 0) txt(c, String(f + 1), 1532, y, h * 0.5)
        })
      },
    }
  },
}
