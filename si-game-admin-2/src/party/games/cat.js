import { face, field, txt } from '../core/draw'
import { hold } from '../core/input'
import { game } from '../core/kit'
import { num, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { cat } from '../core/props'
import { boom, snd, tune } from '../core/sound'
import { COL, INK, RED } from '../core/theme'

export const catGame = {
  id: 'cat',
  cat: 'race',
  name: 'Кот и мыши',
  key: 'Держи: мышь крадётся. Отпусти: замри',
  rule: 'Кот шевелит ушами перед тем, как проснуться, а иногда просто так. Поймает на ходу, вернёшься в норку.',
  bg: '#ffb347',
  pic(c) {
    cat(c, 236, 96, 54, 0, 1)
    c.fillStyle = '#ffd21f'
    c.beginPath()
    c.moveTo(150, 150)
    c.lineTo(196, 150)
    c.lineTo(196, 122)
    c.fill()
    ;[
      [11, 46, 60],
      [8, 90, 130],
    ].forEach(([i, x, y]) => face(c, x, y, 22, P[i], { lx: 1 }))
  },
  make: ps => {
    const n = ps.length,
      fin = [],
      need = n < 4 ? 1 : 3
    let ph = 'sleep',
      t = 0,
      d = 2.2,
      real = true
    return game(
      ps,
      () => ({ x: 0, st: 0, done: 0, r: 0, sl: false }),
      (o, S) => ({
        note: p => (S(p).done ? 'добрался за ' + num(S(p).done, 1) + ' с' : Math.round(S(p).x * 100) + '% пути'),
        ai(p) {
          const s = S(p)
          if (s.done || s.st > 0) return hold(p, false)
          hold(p, (ph == 'sleep' && t > 0.15) || (ph == 'ear' && t < s.r) || (ph == 'look' && s.sl && t < 0.32))
        },
        update(dt) {
          o.T += dt
          t += dt
          if (o.over) return
          if (t > d) {
            t = 0
            if (ph == 'sleep') {
              ph = 'ear'
              d = rnd(0.35, 0.65)
              real = Math.random() < 0.72
              for (const p of ps) {
                S(p).r = rnd(0.12, 0.42)
                S(p).sl = Math.random() < 0.09
              }
              snd(900, 0.05, 'sine', 0.08)
            } else if (ph == 'ear' && real) {
              ph = 'look'
              d = rnd(1, 1.9)
              snd(240, 0.35, 'sawtooth', 0.09, 420)
            } else {
              ph = 'sleep'
              d = rnd(1.1, 3.4)
            }
          }
          for (const p of ps) {
            const s = S(p)
            if (s.done) continue
            if (s.st > 0) {
              s.st -= dt
              s.x = Math.max(0, s.x - dt * 2.2)
              continue
            }
            if (p.down) {
              if (ph == 'look' && t > 0.2) {
                s.st = 0.9
                boom()
                continue
              }
              s.x += dt / 14
              if (s.x >= 1) {
                s.x = 1
                s.done = o.T
                fin.push(p)
                tune()
              }
            }
          }
          if (fin.length >= need) o.F ??= o.T
          if (fin.length == n || o.T > (o.F ?? 99) + 3.5 || o.T > 70)
            o.over = [
              ...fin.map(p => [p]),
              ...rank(
                ps.filter(p => !S(p).done),
                p => S(p).x,
              ),
            ]
        },
        draw(c) {
          field(c, ph == 'look' ? '#ff8a7a' : '#ffcf8a', () => {
            const h = Math.min(100, 840 / n),
              y0 = 450 - (h * n) / 2
            ps.forEach((p, k) => {
              const s = S(p),
                y = y0 + h * (k + 0.5)
              c.fillStyle = k % 2 ? '#ffffff33' : '#ffffff55'
              c.fillRect(20, y - h / 2, 1090, h)
              const x = 90 + s.x * 950
              c.strokeStyle = COL[p.i]
              c.lineWidth = 5
              c.beginPath()
              c.moveTo(x - 30, y + 12)
              c.quadraticCurveTo(x - 62, y + (p.down ? Math.sin(o.T * 18) * 16 : 0), x - 80, y + 10)
              c.stroke()
              face(c, x, y, h * 0.4, p, { lx: 1, down: p.down && !s.st, dead: s.st > 0 })
              c.fillStyle = '#ffd21f'
              c.strokeStyle = INK
              c.lineWidth = 4
              c.beginPath()
              c.moveTo(1050, y + h * 0.26)
              c.lineTo(1104, y + h * 0.26)
              c.lineTo(1104, y - h * 0.24)
              c.closePath()
              c.fill()
              c.stroke()
            })
            cat(c, 1340, 500, 190, ph == 'look' ? 1 : 0, ph == 'ear' ? Math.sin(t * 40) : 0)
            txt(c, ph == 'look' ? 'ЗАМРИ!' : ph == 'ear' ? '…?' : 'Хр-р-р…', 1340, 150, 70, {
              col: ph == 'look' ? RED : INK,
              st: '#fff',
            })
          })
        },
      }),
    )
  },
}
