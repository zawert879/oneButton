import { face, field, line, spread, txt } from '../core/draw'
import { tap } from '../core/input'
import { game } from '../core/kit'
import { num, pick, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { car } from '../core/props'
import { boom, snd, tune } from '../core/sound'
import { COL, W } from '../core/theme'

export const roadGame = {
  id: 'road',
  cat: 'race',
  name: 'Через дорогу',
  key: 'Нажми, чтобы шагнуть вперёд',
  rule: 'Перейди девять полос. Собьёт машина, вернёшься на последний газон. Побеждает тот, кто первым окажется на той стороне.',
  bg: '#5b566c',
  pic(c) {
    c.fillStyle = '#8fce4a'
    c.fillRect(0, 0, 320, 34)
    c.fillRect(0, 146, 320, 34)
    line(c, 10, 90, 310, 90, 4, '#fff8')
    car(c, 90, 62, 64, 1, '#ffd21f')
    car(c, 236, 118, 64, -1, '#ff7ac2')
    face(c, 160, 116, 22, P[0], { ly: -1 })
    face(c, 50, 152, 22, P[7], { ly: -1 })
  },
  make: ps => {
    const n = ps.length,
      fin = [],
      need = n < 4 ? 1 : 3,
      YY = r => 836 - r * 66,
      road = r => r > 0 && r < 12 && r % 4,
      L = [...Array(13).keys()].map(r => {
        if (!road(r)) return null
        const v = rnd(170, 390) * (Math.random() < 0.5 ? 1 : -1),
          a = []
        for (let x = 0; x < 2000 - 260; x += rnd(340, 620))
          a.push({ x, w: Math.random() < 0.2 ? 190 : 120, c: pick(COL) })
        return { v, a }
      }),
      hit = (r, x, t, m) =>
        L[r] &&
        L[r].a.some(q => {
          const X = ((((q.x + L[r].v * t) % 2000) + 2000) % 2000) - 200
          return Math.abs(X - x) < q.w / 2 + m
        })
    return game(
      ps,
      (p, k) => ({ r: 0, x: spread(n, k, 110, 1490), cd: 0, st: 0, hop: 0, done: 0, think: 0 }),
      (o, S) => ({
        note: p => (S(p).done ? 'перешёл за ' + num(S(p).done, 1) + ' с' : 'полос: ' + S(p).r),
        press(p) {
          const s = S(p)
          if (s.done || s.st > 0 || s.cd > 0 || o.over) return
          s.r++
          s.cd = 0.13
          s.hop = 0.13
          snd(380 + s.r * 30, 0.06, 'triangle', 0.05)
          if (s.r == 12) {
            s.done = o.T
            fin.push(p)
            tune()
          }
        },
        ai(p, dt) {
          const s = S(p)
          if ((s.think -= dt) > 0 || s.done || s.st > 0) return
          s.think = rnd(0.09, 0.26)
          const safe = r => ![0, 0.12, 0.24, 0.36, 0.5].some(t => hit(r, s.x, t, 34))
          if (
            !road(s.r + 1) ||
            safe(s.r + 1) ||
            (road(s.r) && !safe(s.r) && Math.random() < 0.5) ||
            Math.random() < 0.012
          )
            tap(p)
        },
        update(dt) {
          o.T += dt
          for (const l of L) if (l) for (const q of l.a) q.x = (((q.x + l.v * dt) % 2000) + 2000) % 2000
          for (const p of ps) {
            const s = S(p)
            s.cd -= dt
            s.hop -= dt
            s.st -= dt
            if (!s.done && !o.over && road(s.r) && hit(s.r, s.x, 0, 20)) {
              s.r = Math.floor(s.r / 4) * 4
              s.st = 0.9
              boom()
            }
          }
          if (fin.length >= need) o.F ??= o.T
          if (!o.over && (fin.length == n || o.T > (o.F ?? 99) + 3.5 || o.T > 70))
            o.over = [
              ...fin.map(p => [p]),
              ...rank(
                ps.filter(p => !S(p).done),
                p => S(p).r,
              ),
            ]
        },
        draw(c) {
          field(c, '#5b566c', () => {
            for (let r = 0; r < 13; r++) {
              if (!road(r)) {
                c.fillStyle = r == 12 ? '#ffd21f' : '#8fce4a'
                c.fillRect(0, YY(r) - 33, W, 66)
              } else if (road(r + 1)) {
                c.fillStyle = '#ffffff66'
                for (let x = 0; x < W; x += 90) c.fillRect(x + 20, YY(r) - 35, 46, 4)
              }
              if (L[r]) for (const q of L[r].a) car(c, q.x - 200, YY(r), q.w, Math.sign(L[r].v), q.c)
            }
            txt(c, 'ФИНИШ', 800, YY(12) + 4, 36)
            for (const p of [...ps].sort((a, b) => S(b).r - S(a).r)) {
              const s = S(p)
              face(c, s.x, YY(s.r) + (s.hop > 0 ? s.hop * 380 : 0), 29, p, {
                ly: -1,
                dead: s.st > 0,
                rot: s.st > 0 ? s.st * 7 : 0,
              })
            }
          })
        },
      }),
    )
  },
}
