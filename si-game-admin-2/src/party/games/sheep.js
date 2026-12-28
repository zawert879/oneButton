import { cap, face, field, size1, spread, txt } from '../core/draw'
import { tapFor } from '../core/input'
import { game } from '../core/kit'
import { mixed, pick, rank, rnd, word } from '../core/math'
import { hog, sheep } from '../core/props'
import { snd, tune } from '../core/sound'
import { GRN, RED, W } from '../core/theme'

export const sheepGame = {
  id: 'sheep',
  cat: 'mind',
  name: 'Овцы',
  key: 'Сосчитай овец и нажми столько же раз',
  rule: 'Сначала только смотри. Ежей не считай. Потом жми столько раз, сколько было овец. Три раунда, овец всё больше.',
  bg: '#8fce4a',
  pic(c) {
    sheep(c, 70, 70, 30)
    sheep(c, 176, 110, 30)
    sheep(c, 268, 60, 30)
    hog(c, 80, 140, 20)
  },
  make: ps =>
    game(
      ps,
      () => ({ k: 0, sum: 0, goal: 0, next: 0 }),
      (o, S, n) => {
        let r = 0,
          ph,
          t,
          L,
          N,
          q
        const X = e => 1700 - (t - e.at) * e.v,
          go = () => {
            r++
            ph = 'look'
            t = 0
            N = Math.floor(rnd(3 + r * 2, 6 + r * 3))
            let at = 0.5
            L = mixed([...Array(N).fill(0), ...Array(r > 1 ? Math.floor(rnd(1, r + 1)) : 0).fill(1)]).map(z => {
              const e = { z, at, v: rnd(430, 620) + r * 50, y: rnd(230, 640), f: rnd(0, 9) }
              at += rnd(0.14, 0.8 - r * 0.12)
              return e
            })
            for (const p of ps) {
              const s = S(p)
              s.k = 0
              s.goal = Math.max(1, N + pick([0, 0, 0, 1, -1, r > 1 ? 1 : 0, r > 2 ? -2 : 0]))
              s.next = rnd(0.3, 0.9)
            }
          }
        go()
        return {
          note: p =>
            S(p).sum ? 'ошибка: ' + S(p).sum + ' ' + word(S(p).sum, 'овца', 'овцы', 'овец') : 'ни одной ошибки',
          press(p) {
            if (ph == 'tap') {
              S(p).k++
              q = 0
              snd(380 + p.i * 20, 0.05, 'triangle', 0.05)
            }
          },
          ai(p) {
            const s = S(p)
            if (ph == 'tap' && s.k < s.goal && t > s.next && !p.down) {
              tapFor(p, 0.06)
              s.next = t + rnd(0.16, 0.3)
            }
          },
          update(dt) {
            t += dt
            if (o.over) return
            if (ph == 'look') {
              if (L.every(e => X(e) < -140)) {
                ph = 'tap'
                t = q = 0
                snd(880, 0.2, 'square', 0.07)
              }
            } else if (ph == 'tap') {
              q += dt
              if ((t > 3 && q > 1.7) || t > 9) {
                ph = 'show'
                t = 0
                for (const p of ps) S(p).sum += Math.abs(S(p).k - N)
                tune()
              }
            } else if (t > 3) {
              if (r >= 3) o.over = rank(ps, p => S(p).sum, true)
              else go()
            }
          },
          draw(c) {
            field(c, '#9ed65c', () => {
              c.fillStyle = '#8bc748'
              for (let k = 0; k < 5; k++) c.fillRect(0, 190 + k * 110, W, 50)
              if (ph == 'look')
                for (const e of [...L].sort((a, b) => a.y - b.y)) {
                  const x = X(e)
                  if (x > -150 && x < 1750)
                    (e.z ? hog : sheep)(c, x, e.y - Math.abs(Math.sin(t * 9 + e.f)) * 26, e.z ? 42 : 54)
                }
              cap(c, `Раунд ${r} из 3`)
              if (ph == 'tap') {
                txt(c, 'Сколько было овец?', 800, 300, 84, { st: '#fff' })
                txt(c, 'Жми столько раз', 800, 420, 56, { col: RED, st: '#fff' })
              }
              if (ph == 'show') {
                txt(c, `${N} ${word(N, 'овца', 'овцы', 'овец')}`, 800, 360, 150, { st: '#fff' })
              }
              ps.forEach((p, k) => {
                const s = S(p),
                  x = spread(n, k),
                  d = Math.abs(s.k - N)
                face(c, x, 770, size1(n, 56), p, { down: p.down })
                if (ph == 'show') txt(c, String(s.k), x, 670, 54, { col: d ? RED : GRN, st: '#fff' })
              })
            })
          },
        }
      },
    ),
}
