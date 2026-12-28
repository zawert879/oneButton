import { disc, face, field, txt } from '../core/draw'
import { hold } from '../core/input'
import { game } from '../core/kit'
import { clamp, mixed, num, rank, rnd, turn } from '../core/math'
import { P } from '../core/players'
import { snd, tune } from '../core/sound'
import { INK } from '../core/theme'

export const trackGame = {
  id: 'track',
  cat: 'race',
  name: 'Автотрек',
  key: 'Держи: газ. Отпусти: тормозишь',
  rule: 'На красных поворотах сбрось скорость, иначе вылетишь и потеряешь секунду. Четыре круга.',
  bg: '#57b86a',
  pic(c) {
    c.lineWidth = 62
    c.strokeStyle = '#4b465c'
    c.beginPath()
    c.moveTo(-20, 130)
    c.bezierCurveTo(120, 130, 130, 40, 340, 50)
    c.stroke()
    c.lineWidth = 4
    c.setLineDash([14, 12])
    c.strokeStyle = '#fff'
    c.stroke()
    c.setLineDash([])
    face(c, 70, 112, 20, P[0], { lx: 1 })
    face(c, 170, 82, 20, P[2], { lx: 1 })
    face(c, 262, 44, 20, P[7], { lx: 1 })
  },
  make: ps => {
    let q = [
      [210, 250],
      [560, 150],
      [800, 400],
      [1060, 160],
      [1420, 220],
      [1410, 640],
      [1090, 730],
      [830, 600],
      [560, 750],
      [190, 650],
    ]
    for (let k = 0; k < 4; k++)
      q = q.flatMap((a, i) => {
        const b = q[(i + 1) % q.length]
        return [
          [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
          [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75],
        ]
      })
    const cum = [0]
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length]
      cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]))
    })
    const LEN = cum.at(-1),
      N = 420,
      pt = []
    for (let k = 0, i = 0; k < N; k++) {
      const s = (k / N) * LEN
      while (cum[i + 1] < s) i++
      const f = (s - cum[i]) / (cum[i + 1] - cum[i]),
        a = q[i],
        b = q[(i + 1) % q.length]
      pt.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f })
    }
    const at = k => pt[((k % N) + N) % N]
    pt.forEach((p, k) => {
      const a = at(k - 1),
        b = at(k + 1)
      p.a = Math.atan2(b.y - a.y, b.x - a.x)
    })
    pt.forEach((p, k) => {
      const c = Math.abs(turn(at(k - 7).a, at(k + 7).a)) / ((14 * LEN) / N)
      p.lim = Math.sqrt(820 / Math.max(c, 0.0005))
    })
    const LAPS = 4,
      fin = [],
      n = ps.length,
      need = n < 4 ? 1 : 3,
      ln = mixed([...Array(n).keys()]),
      lim = s => at(Math.floor((s / LEN) * N)).lim
    return game(
      ps,
      (p, k) => ({
        s: 0,
        v: 0,
        out: 0,
        off: (ln[k] - (n - 1) / 2) * Math.min(15, 130 / n),
        sk: rnd(0.84, 0.99),
        done: 0,
        cd: 0,
      }),
      (o, S) => ({
        note: p =>
          S(p).done ? 'финиш за ' + num(S(p).done, 1) + ' с' : 'кругов: ' + num(Math.max(0, S(p).s / LEN), 1),
        ai(p, dt) {
          const s = S(p)
          if ((s.cd -= dt) > 0) return
          s.cd = 0.05
          if (Math.random() < 0.01) s.sk = rnd(0.84, 1.02)
          let ok = true
          for (let d = 0; d < 560 && ok; d += 24) if (s.v * s.v - 960 * d > (lim(s.s + d) * s.sk) ** 2) ok = false
          hold(p, ok && !s.done)
        },
        update(dt) {
          o.T += dt
          if (o.over) return
          for (const p of ps) {
            const s = S(p)
            if (s.done) {
              s.v = Math.max(0, s.v - 500 * dt)
              s.s += s.v * dt
              continue
            }
            if (s.out > 0) {
              s.out -= dt
              continue
            }
            s.v = clamp(s.v + (p.down ? 440 : -480) * dt, 0, 780)
            s.s += s.v * dt
            if (s.v > lim(s.s) * 1.04) {
              s.out = 1.1
              s.v = 0
              snd(700, 0.4, 'sawtooth', 0.07, 120)
            }
            if (s.s >= LAPS * LEN) {
              s.done = o.T
              fin.push(p)
              tune()
            }
          }
          if (fin.length >= need) o.F ??= o.T
          if (fin.length == n || o.T > (o.F ?? 99) + 3.5 || o.T > 70)
            o.over = [
              ...fin.map(p => [p]),
              ...rank(
                ps.filter(p => !S(p).done),
                p => S(p).s,
              ),
            ]
        },
        draw(c) {
          field(c, '#57b86a', () => {
            c.lineJoin = 'round'
            const path = () => {
              c.beginPath()
              pt.forEach((p, k) => (k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)))
              c.closePath()
            }
            path()
            c.lineWidth = 196
            c.strokeStyle = '#fff'
            c.stroke()
            c.lineWidth = 182
            c.strokeStyle = '#5b566c'
            c.stroke()
            c.lineWidth = 182
            c.lineCap = 'butt'
            for (let k = 0; k < N; k++)
              if (pt[k].lim < 470) {
                const q = clamp((470 - pt[k].lim) / 170, 0, 1),
                  m = (a, b) => Math.round(a + (b - a) * q)
                c.strokeStyle = `rgb(${m(91, 214)},${m(86, 58)},${m(108, 58)})`
                c.beginPath()
                c.moveTo(pt[k].x, pt[k].y)
                c.lineTo(at(k + 2).x, at(k + 2).y)
                c.stroke()
              }
            const z = pt[0]
            c.save()
            c.translate(z.x, z.y)
            c.rotate(z.a)
            for (let y = -9; y < 9; y++)
              for (let x = 0; x < 2; x++) {
                c.fillStyle = (x + y) % 2 ? '#fff' : INK
                c.fillRect(x * 10, y * 10, 10, 10)
              }
            c.restore()
            for (const p of [...ps].sort((a, b) => S(a).s - S(b).s)) {
              const s = S(p),
                k = (s.s / LEN) * N,
                a = at(Math.floor(k)),
                b = at(Math.floor(k) + 1),
                f = k % 1,
                x = a.x + (b.x - a.x) * f,
                y = a.y + (b.y - a.y) * f,
                o2 = s.off + (s.out > 0 ? Math.sin(s.out * 3) * 70 * Math.sign(s.off || 1) : 0),
                X = x - Math.sin(a.a) * o2,
                Y = y + Math.cos(a.a) * o2
              if (!s.out && s.v > lim(s.s) * 0.92) disc(c, X - Math.cos(a.a) * 24, Y - Math.sin(a.a) * 24, 9, '#fff9')
              face(c, X, Y, n > 8 ? 23 : 28, p, {
                rot: s.out > 0 ? s.out * 12 : 0,
                dead: s.out > 0,
                down: p.down && s.out <= 0,
                lx: Math.cos(a.a),
                ly: Math.sin(a.a),
              })
            }
            const top = [...ps].sort((a, b) => (S(a).done || 999) - (S(b).done || 999) || S(b).s - S(a).s)
            txt(c, `Круг ${Math.min(LAPS, 1 + Math.floor(S(top[0]).s / LEN))} из ${LAPS}`, 800, 860, 40, {
              col: '#fff',
              st: INK,
            })
          })
        },
      }),
    )
  },
}
