import { disc, face, field, line } from '../core/draw'
import { hold } from '../core/input'
import { finish, game } from '../core/kit'
import { bell, num, rnd } from '../core/math'
import { P } from '../core/players'
import { pad } from '../core/props'
import { snd, tune } from '../core/sound'
import { COL, H, PI, TAU } from '../core/theme'

export const padsGame = {
  id: 'pads',
  cat: 'race',
  name: 'Кувшинки',
  key: 'Держи: метишься дальше. Отпусти: прыжок',
  rule: 'Точка бежит вперёд, пока держишь. Отпусти, когда она над листом. Мимо листа: бултых и назад.',
  bg: '#2f9be0',
  pic(c) {
    pad(c, 60, 130, 34)
    pad(c, 168, 130, 34)
    pad(c, 280, 130, 34)
    c.lineWidth = 4
    c.setLineDash([8, 8])
    c.strokeStyle = '#fff'
    c.beginPath()
    c.moveTo(64, 96)
    c.quadraticCurveTo(116, 10, 166, 110)
    c.stroke()
    c.setLineDash([])
    face(c, 112, 50, 26, P[3], { lx: 1, ly: 1 })
  },
  make: ps => {
    const n = ps.length,
      fin = [],
      need = n < 4 ? 1 : 3,
      xs = [80],
      V = 170,
      SH = 1450
    while (xs.at(-1) < SH - 70) xs.push(xs.at(-1) + rnd(72, 135))
    while (xs.at(-1) > SH - 60) xs.pop()
    return game(
      ps,
      () => ({ i: 0, ph: 'sit', t: 0, len: 0, x: 80, done: 0, at: rnd(0.15, 0.5), goal: 0 }),
      (o, S) => {
        const plan = s => {
            const q = xs[s.i + 1] ?? SH + 30
            s.at = rnd(0.12, 0.4)
            s.goal = q - xs[s.i] + bell(19)
          },
          len = s => Math.min(260, 40 + V * s.t)
        ps.forEach(p => plan(S(p)))
        return {
          note: p => (S(p).done ? 'доскакал за ' + num(S(p).done, 1) + ' с' : 'листьев: ' + S(p).i),
          press(p) {
            const s = S(p)
            if (s.ph == 'sit' && !s.done) {
              s.ph = 'pow'
              s.t = 0
            }
          },
          release(p) {
            const s = S(p)
            if (s.ph == 'pow') {
              s.len = len(s)
              s.ph = 'fly'
              s.t = 0
              snd(300, 0.15, 'triangle', 0.05, 700)
            }
          },
          ai(p) {
            const s = S(p)
            if (s.done) return
            if (s.ph == 'sit' && s.t > s.at) hold(p, true)
            else if (s.ph == 'pow' && len(s) >= s.goal) hold(p, false)
          },
          update(dt) {
            o.T += dt
            if (o.over) return
            for (const p of ps) {
              const s = S(p)
              if (s.done) continue
              s.t += dt
              if (s.ph == 'fly') {
                s.x = xs[s.i] + s.len * Math.min(1, s.t / 0.4)
                if (s.t >= 0.4) {
                  const j = xs.findIndex((x, k) => k > s.i && Math.abs(x - s.x) < 29)
                  s.t = 0
                  if (s.x >= SH - 8) {
                    s.done = o.T
                    fin.push(p)
                    tune()
                  } else if (j > 0) {
                    s.i = j
                    s.x = xs[j]
                    s.ph = 'sit'
                    plan(s)
                  } else {
                    s.ph = 'wet'
                    snd(260, 0.3, 'sine', 0.08, 80)
                  }
                }
              } else if (s.ph == 'wet' && s.t > 0.9) {
                s.ph = 'sit'
                s.t = 0
                s.x = xs[s.i]
                plan(s)
              }
            }
            if (fin.length >= need) o.F ??= o.T
            if (fin.length == n || o.T > (o.F ?? 99) + 3.5 || o.T > 70) o.over = finish(ps, S, fin, p => S(p).i)
          },
          draw(c) {
            field(c, '#3aa7ea', () => {
              const h = Math.min(120, 840 / n),
                y0 = 450 - (h * n) / 2
              c.fillStyle = '#8fce4a'
              c.fillRect(SH, 0, 200, H)
              c.fillStyle = '#ffffff33'
              for (let k = 1; k < n; k++) c.fillRect(20, y0 + k * h - 1, SH - 20, 3)
              ps.forEach((p, k) => {
                const s = S(p),
                  y = y0 + h * (k + 0.5),
                  r = Math.min(34, h * 0.37)
                for (const x of xs) pad(c, x, y + r * 0.6, 33)
                if (s.ph == 'pow') {
                  const x = xs[s.i] + len(s)
                  line(c, s.x + r, y + r * 0.6, x, y + r * 0.6, 4, '#ffffff99')
                  disc(c, x, y + r * 0.6, 10, COL[p.i], 4)
                }
                if (s.ph == 'wet') {
                  c.lineWidth = 5
                  c.strokeStyle = '#fff'
                  c.beginPath()
                  c.ellipse(s.x, y + r * 0.6, 20 + s.t * 40, 8 + s.t * 14, 0, 0, TAU)
                  c.stroke()
                  if (s.t < 0.5) face(c, s.x, y + s.t * 20, r * (1 - s.t), p, { dead: 1, a: 1 - s.t * 1.6 })
                } else
                  face(
                    c,
                    s.x + (s.done ? 50 : 0),
                    y - (s.ph == 'fly' ? Math.sin(Math.min(1, s.t / 0.4) * PI) * h * 0.5 : 0),
                    r,
                    p,
                    { lx: 1, down: s.ph == 'pow' },
                  )
              })
            })
          },
        }
      },
    )
  },
}
