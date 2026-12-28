import { box, cap, face, field, size1, spread, txt } from '../core/draw'
import { tap } from '../core/input'
import { game } from '../core/kit'
import { clamp, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { coin } from '../core/props'
import { snd, tune } from '../core/sound'

export const crowdGame = {
  id: 'crowd',
  cat: 'sly',
  name: 'Не толпись',
  key: 'Нажми, когда подсветится твоя монета',
  rule: 'Монету забирает тот, кто выбрал её один. Выбрали двое или больше: никому. Пять раундов.',
  bg: '#9b5cff',
  pic(c) {
    ;[
      [60, 1],
      [160, 3],
      [260, 5],
    ].forEach(([x, v]) => coin(c, x, 56, 28, v))
    face(c, 60, 130, 24, P[3])
    face(c, 136, 130, 24, P[0], { dead: 1 })
    face(c, 184, 130, 24, P[6], { dead: 1 })
    face(c, 260, 130, 24, P[9])
  },
  make: ps =>
    game(
      ps,
      () => ({ c: -1, s: 0, add: null, w: 0, z: 0 }),
      (o, S, n) => {
        const m = clamp(n, 4, 8),
          D = 0.85,
          N = 5
        let r = 0,
          ph,
          t
        const go = () => {
            r++
            ph = 'pick'
            t = -0.9
            for (const p of ps) {
              const s = S(p)
              s.c = -1
              s.add = null
              s.w = Math.floor(Math.max(Math.random(), Math.random()) * m)
              s.z = rnd(0.12, 0.75)
            }
          },
          cur = () => (t < 0 ? -1 : Math.floor(t / D))
        go()
        return {
          note: p => 'очков: ' + S(p).s,
          press(p) {
            const s = S(p),
              k = cur()
            if (ph != 'pick' || k < 0 || k >= m || s.c >= 0) return
            s.c = k
            snd(460, 0.05, 'triangle', 0.05)
          },
          ai(p) {
            const s = S(p)
            if (ph == 'pick' && s.c < 0 && cur() == s.w && (t / D) % 1 > s.z) tap(p)
          },
          update(dt) {
            const c0 = ph == 'pick' ? cur() : 0
            t += dt
            if (o.over) return
            if (ph == 'pick') {
              if (cur() != c0 && cur() < m) snd(300 + cur() * 40, 0.05, 'square', 0.04)
              if (t > m * D + 0.3) {
                ph = 'show'
                t = 0
                for (const p of ps) {
                  const s = S(p)
                  s.add = s.c >= 0 && ps.filter(q => S(q).c == s.c).length == 1 ? s.c + 1 : 0
                  s.s += s.add
                }
                tune()
              }
            } else if (t > 3) {
              if (r >= N) o.over = rank(ps, p => S(p).s)
              else go()
            }
          },
          draw(c) {
            field(c, '#b387ff', () => {
              cap(c, `Раунд ${r} из ${N}`)
              const k = ph == 'pick' ? cur() : -1
              for (let j = 0; j < m; j++) {
                const x = spread(m, j),
                  l = ps.filter(p => S(p).c == j),
                  sh = ph == 'show'
                box(
                  c,
                  x - 78,
                  120,
                  156,
                  sh ? 560 : 190,
                  26,
                  j == k ? '#ffe23d' : sh && l.length == 1 ? '#b9f5c9' : sh && l.length > 1 ? '#ffc2bd' : '#ffffff55',
                  j == k ? 8 : 0,
                )
                coin(c, x, j == k ? 208 : 214, j == k ? 64 : 54, j + 1)
                if (sh)
                  l.forEach((p, q) =>
                    face(
                      c,
                      x + (l.length > 5 ? (q % 2 ? 36 : -36) : 0),
                      320 + (l.length > 5 ? Math.floor(q / 2) : q) * 66,
                      l.length > 5 ? 26 : 30,
                      p,
                      { dead: l.length > 1 },
                    ),
                  )
              }
              if (ph == 'pick') txt(c, t < 0 ? 'Выбирай монету' : 'Кто рискнёт?', 800, 450, 54, { col: '#fff' })
              ps.forEach((p, j) => {
                const s = S(p),
                  x = spread(n, j)
                face(c, x, 770, size1(n, 50), p, { down: p.down, shut: ph == 'pick' && s.c >= 0 })
                txt(c, ph == 'show' && s.add ? '+' + s.add : String(s.s), x, 850, 36, {
                  col: ph == 'show' && s.add ? '#0b6b2c' : '#fff',
                })
              })
            })
          },
        }
      },
    ),
}
