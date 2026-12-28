import { disc, face, field, line, txt } from '../core/draw'
import { tap } from '../core/input'
import { game } from '../core/kit'
import { clamp, pm, rank, rnd, turn } from '../core/math'
import { P } from '../core/players'
import { snd, tune } from '../core/sound'
import { COL, GRN, INK, PAPER, PI, RED, TAU } from '../core/theme'

export const wheelGame = {
  id: 'wheel',
  cat: 'aim',
  name: 'Колесо',
  key: 'Нажми, чтобы бросить дротик',
  rule: 'Воткнул в свободное место: плюс очко. Попал в другой дротик: минус очко и пауза. Яблоко даёт 3.',
  bg: '#c98a5e',
  pic(c) {
    disc(c, 160, 90, 58, '#f0c98a', 6)
    disc(c, 160, 90, 20, '#e8372f', 4)
    for (const [a, i] of [
      [0.3, 0],
      [1.5, 3],
      [2.6, 7],
      [4.2, 9],
      [5.3, 1],
    ]) {
      const x = Math.cos(a),
        y = Math.sin(a)
      line(c, 160 + x * 54, 90 + y * 54, 160 + x * 78, 90 + y * 78, 7, COL[i])
    }
    disc(c, 160, 40, 13, '#5fc93a', 4)
    face(c, 42, 130, 22, P[5])
    face(c, 280, 44, 22, P[11])
  },
  make: ps =>
    game(
      ps,
      () => ({ b: 0, cd: rnd(0.2, 0.9), fl: -1, s: 0, pop: 0, add: 0 }),
      (o, S, n) => {
        const off = rnd(0, TAU),
          f1 = rnd(0, 9),
          END = 35,
          FL = 0.13
        let a = 0,
          D = [],
          ap = rnd(0, TAU)
        ps.forEach((p, k) => (S(p).b = off + (k / n) * TAU))
        const w = () => (1.5 * Math.sin(o.T * 0.5 + f1) + 0.9 * Math.sin(o.T * 1.3)) * (1 + o.T / 60) + 0.35,
          near = l => Math.min(9, ...D.map(d => Math.abs(turn(l, d.l))))
        return {
          note: p => 'очков: ' + S(p).s,
          press(p) {
            const s = S(p)
            if (s.cd > 0 || s.fl >= 0) return
            s.fl = 0
            snd(800, 0.06, 'triangle', 0.05, 400)
          },
          ai(p) {
            const s = S(p)
            if (s.cd > 0 || s.fl >= 0) return
            const l = s.b - a - w() * FL,
              q = near(l),
              A = Math.abs(turn(l, ap))
            if ((q > 0.2 && ((A < 0.13 && Math.random() < 0.3) || Math.random() < 0.035)) || Math.random() < 0.004)
              tap(p)
          },
          update(dt) {
            o.T += dt
            if (o.over) return
            a += w() * dt
            D = D.filter(d => (d.t += dt) < 7)
            for (const p of ps) {
              const s = S(p)
              s.cd -= dt
              s.pop -= dt
              if (s.fl < 0 || (s.fl += dt) < FL) continue
              s.fl = -1
              const l = s.b - a
              s.pop = 0.8
              if (near(l) < 0.125) {
                s.s--
                s.add = -1
                s.cd = 1.5
                snd(150, 0.2, 'sawtooth', 0.08)
              } else {
                s.add = 1
                s.cd = 0.75
                D.push({ l, p, t: 0 })
                if (Math.abs(turn(l, ap)) < 0.15) {
                  s.add = 3
                  let k = 0
                  do ap = rnd(0, TAU)
                  while (near(ap) < 0.25 && k++ < 40)
                  tune()
                } else snd(420, 0.06, 'square', 0.06)
                s.s += s.add
              }
            }
            if (o.T >= END) o.over = rank(ps, p => S(p).s)
          },
          draw(c) {
            field(c, '#c98a5e', () => {
              c.save()
              c.translate(800, 450)
              c.rotate(a)
              disc(c, 0, 0, 205, '#f0c98a', 9)
              for (let k = 0; k < 8; k += 2) {
                c.fillStyle = '#e3b26a'
                c.beginPath()
                c.moveTo(0, 0)
                c.arc(0, 0, 200, (k * PI) / 4, ((k + 1) * PI) / 4)
                c.fill()
              }
              disc(c, 0, 0, 120, '#f7ddb0', 5)
              for (const d of D) {
                c.save()
                c.globalAlpha = clamp((7 - d.t) * 2, 0, 1)
                const x = Math.cos(d.l),
                  y = Math.sin(d.l)
                line(c, x * 186, y * 186, x * 252, y * 252, 15, INK)
                line(c, x * 190, y * 190, x * 250, y * 250, 9, COL[d.p.i])
                c.restore()
              }
              disc(c, Math.cos(ap) * 214, Math.sin(ap) * 214, 25, '#5fc93a', 5)
              c.restore()
              disc(c, 800, 450, 62, PAPER, 7)
              txt(c, String(Math.max(0, Math.ceil(END - o.T))), 800, 454, 54, { col: o.T > END - 6 ? RED : INK })
              for (const p of ps) {
                const s = S(p),
                  x = 800 + Math.cos(s.b) * 360,
                  y = 440 + Math.sin(s.b) * 350
                if (s.fl >= 0) {
                  const q = 355 - (s.fl / FL) * 125
                  line(
                    c,
                    800 + Math.cos(s.b) * q,
                    450 + Math.sin(s.b) * q,
                    800 + Math.cos(s.b) * (q - 40),
                    450 + Math.sin(s.b) * (q - 40),
                    10,
                    COL[p.i],
                  )
                }
                face(c, x, y, n > 9 ? 38 : 46, p, {
                  down: p.down,
                  dead: s.cd > 0.8,
                  lx: -Math.cos(s.b),
                  ly: -Math.sin(s.b),
                })
                const X = x + (Math.cos(s.b) < 0 ? -1 : 1) * (n > 9 ? 80 : 88)
                txt(c, s.pop > 0 ? pm(s.add) : pm(s.s), X, y, s.pop > 0 ? 46 : 38, {
                  col: s.pop > 0 ? (s.add > 0 ? GRN : RED) : INK,
                  st: '#fff',
                })
              }
            })
          },
        }
      },
    ),
}
