import { box, disc, face, field, line, spread, txt } from '../core/draw'
import { hold } from '../core/input'
import { game } from '../core/kit'
import { clamp, mixed, pm, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { boot, fishy } from '../core/props'
import { snd } from '../core/sound'
import { COL, GRN, INK, PI, RED, W } from '../core/theme'

export const fishGame = {
  id: 'fish',
  cat: 'aim',
  name: 'Рыбалка',
  key: 'Держи: крючок вниз. Отпусти: вверх',
  rule: 'Чем глубже рыба, тем она дороже. Золотая даёт 5 очков, сапог отнимает 2. Ловим 45 секунд.',
  bg: '#2f9be0',
  pic(c) {
    c.fillStyle = '#bfe8ff'
    c.fillRect(0, 0, 320, 50)
    line(c, 86, 50, 86, 124, 3, '#fff')
    face(c, 86, 30, 22, P[9])
    fishy(c, 120, 128, 24, -1, '#ff8c1a')
    fishy(c, 226, 84, 18, 1, '#ffd21f')
    boot(c, 262, 140, 18)
  },
  make: ps => {
    const n = ps.length,
      F = [],
      seat = mixed([...Array(n).keys()]),
      END = 45,
      TOP = 215
    const add = (t = 0) => {
      const q = Math.random(),
        y = rnd(300, 825),
        v = y < 470 ? 1 : y < 650 ? 2 : 3,
        d = Math.random() < 0.5 ? 1 : -1,
        b = { x: rnd(80, 1520), y, t, life: rnd(7, 12) }
      F.push(
        q < 0.15
          ? { ...b, z: 'boot', v: -2, r: 34, vx: d * rnd(20, 60) }
          : q < 0.22
            ? { ...b, v: 5, r: 24, vx: d * rnd(200, 280), col: '#ffd21f' }
            : {
                ...b,
                v,
                r: 22 + v * 7,
                vx: d * (rnd(60, 140) + v * 20),
                col: ['#ff8c1a', '#ff7ac2', '#e8372f'][v - 1],
              },
      )
    }
    return game(
      ps,
      (p, k) => ({ x: spread(n, seat[k], 90, 1510), y: TOP, s: 0, got: null, cd: 0, pop: 0, add: 0 }),
      (o, S) => {
        while (F.length < 6 + n) add(rnd(0, 4))
        return {
          note: p => 'очков: ' + S(p).s,
          ai(p, dt) {
            const s = S(p)
            if (s.got) return hold(p, false)
            if ((s.cd -= dt) > 0) return
            s.cd = rnd(0.08, 0.2)
            let b = null,
              m = 0
            for (const f of F) {
              if (f.by || (f.z && Math.random() < 0.9)) continue
              const tt = Math.abs(f.y - s.y) / (f.y > s.y ? 430 : 540)
              if (Math.abs(f.x + f.vx * tt - s.x) < f.r * 1.1 && f.life - f.t > tt + 0.3) {
                const q = Math.abs(f.v) / (tt + 0.6)
                if (q > m) {
                  m = q
                  b = f
                }
              }
            }
            hold(p, b ? b.y > s.y : s.y < 480)
          },
          update(dt) {
            o.T += dt
            if (o.over) return
            for (const f of F) {
              f.t += dt
              if (f.by) continue
              f.x += f.vx * dt
              if (f.x < 60 || f.x > 1540) {
                f.vx *= -1
                f.x = clamp(f.x, 60, 1540)
              }
            }
            for (const p of ps) {
              const s = S(p)
              s.pop -= dt
              if (s.got) {
                s.y -= 440 * dt
                s.got.x = s.x
                s.got.y = s.y + 14
                if (s.y <= TOP) {
                  s.s += s.add = s.got.v
                  s.pop = 1
                  F.splice(F.indexOf(s.got), 1)
                  s.got = null
                  s.y = TOP
                  s.add > 0 ? snd(500 + s.add * 80, 0.12, 'triangle', 0.08, 900) : snd(150, 0.25, 'sawtooth', 0.07)
                }
                continue
              }
              s.y = clamp(s.y + (p.down ? 430 : -540) * dt, TOP, 850)
              if (s.y > TOP + 4)
                for (const f of F)
                  if (!f.by && f.t > 0.5 && f.t < f.life && Math.hypot(f.x - s.x, f.y - s.y) < f.r * 0.75 + 8) {
                    f.by = p
                    s.got = f
                    snd(700, 0.05, 'square', 0.05)
                    break
                  }
            }
            for (let k = F.length; k--;) if (!F[k].by && F[k].t > F[k].life) F.splice(k, 1)
            while (F.length < 6 + n) add()
            if (o.T >= END) o.over = rank(ps, p => S(p).s)
          },
          draw(c) {
            field(c, '#2f9be0', () => {
              c.fillStyle = '#bfe8ff'
              c.fillRect(0, 0, W, 190)
              c.fillStyle = '#2587c9'
              c.fillRect(0, 470, W, 180)
              c.fillStyle = '#1b6fae'
              c.fillRect(0, 650, W, 250)
              c.fillStyle = '#fff'
              for (let k = 0; k < 20; k++) {
                c.beginPath()
                c.arc(k * 84 + Math.sin(o.T * 2 + k) * 8, 190, 14, 0, PI)
                c.fill()
              }
              for (const f of F) {
                c.save()
                c.globalAlpha = f.by ? 1 : clamp(Math.min(f.t / 0.5, (f.life - f.t) / 0.5), 0, 1)
                f.z ? boot(c, f.x, f.y, f.r) : fishy(c, f.x, f.y, f.r, Math.sign(f.vx), f.col)
                c.restore()
              }
              for (const p of ps) {
                const s = S(p)
                line(c, s.x, 190, s.x, s.y, 3, '#fff')
                disc(c, s.x, s.y, 8, COL[p.i], 4)
                box(c, s.x - 46, 150, 92, 38, [6, 6, 22, 22], '#a8623a', 5)
                face(c, s.x, 122, 36, p, { ly: 1, down: p.down })
                txt(c, s.pop > 0 ? pm(s.add) : s.s < 0 ? pm(s.s) : String(s.s), s.x, 48, s.pop > 0 ? 44 : 38, {
                  col: s.pop > 0 ? (s.add > 0 ? GRN : RED) : INK,
                  st: s.pop > 0 ? '#fff' : undefined,
                })
              }
              txt(c, String(Math.max(0, Math.ceil(END - o.T))), 1540, 850, 48, { col: '#fff', al: 'right' })
            })
          },
        }
      },
    )
  },
}
