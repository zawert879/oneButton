import { face, size1, spread, txt } from '../core/draw'
import { now, tap } from '../core/input'
import { num, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { drum } from '../core/props'
import { snd } from '../core/sound'
import { COL, GRN, INK, RED, TAU } from '../core/theme'

export const echoGame = {
  id: 'echo',
  cat: 'mind',
  name: 'Эхо',
  key: 'Послушай ритм и настучи такой же',
  rule: 'Барабан играет, потом все повторяют хором. Начать можно в любой момент, важны паузы между ударами. Четыре раунда, ритм всё длиннее.',
  bg: '#ffb3d1',
  pic(c) {
    drum(c, 160, 80, 62, 1)
    ;[
      [3, 46],
      [11, 274],
    ].forEach(([i, x]) => face(c, x, 140, 27, P[i], { down: 1 }))
  },
  make(ps) {
    const n = ps.length,
      st = new Map(ps.map(p => [p, { t: [], sum: 0, e: 0, plan: [] }]))
    let round = 0,
      ph = 'play',
      t = 0,
      pat = [],
      k = 0,
      hit = 9,
      over = null
    const next = () => {
      round++
      ph = 'play'
      t = -1.2
      k = 0
      const u = 0.24 - round * 0.012
      pat = [0]
      for (let i = 1; i < round + 3; i++) pat.push(pat.at(-1) + u * [1, 1, 2, 2, 3][Math.floor(rnd(0, 5))])
      for (const s of st.values()) {
        s.t = []
        const o = rnd(0.35, 1),
          q = rnd(0.02, 0.07)
        s.plan = pat.map(x => o + x + rnd(-q, q) + rnd(-q, q))
      }
    }
    next()
    const err = s => {
      if (!s.t.length) return 0.5 * pat.length
      let e = 0
      pat.forEach((x, i) => (e += s.t[i] == null ? 0.5 : Math.min(0.5, Math.abs((s.t[i] - s.t[0]) / 1000 - x))))
      return e + Math.max(0, s.t.length - pat.length) * 0.15
    }
    return {
      get over() {
        return over
      },
      note: p => 'общая ошибка ' + num(st.get(p).sum) + ' с',
      press(p, at) {
        const s = st.get(p)
        if (ph == 'rep' && s.t.length < pat.length + 3) {
          s.t.push(at)
          snd(260 + p.i * 28, 0.06, 'triangle', 0.05)
        }
      },
      ai(p) {
        const s = st.get(p)
        if (ph == 'rep' && s.t.length < s.plan.length && t > s.plan[s.t.length] && !p.down) tap(p)
      },
      update(dt) {
        t += dt
        hit += dt
        if (over) return
        if (ph == 'play') {
          if (k < pat.length && t >= pat[k]) {
            k++
            hit = 0
            snd(170, 0.16, 'sine', 0.3, 70)
            snd(1200, 0.03, 'square', 0.05)
          }
          if (t > pat.at(-1) + 0.7) {
            ph = 'rep'
            t = 0
            snd(880, 0.12)
          }
        } else if (
          ph == 'rep' &&
          (t > pat.at(-1) + 3 ||
            (ps.every(p => st.get(p).t.length >= pat.length) &&
              now - Math.max(...ps.map(p => st.get(p).t.at(-1))) > 700))
        ) {
          ph = 'show'
          t = 0
          for (const s of st.values()) {
            s.e = err(s)
            s.sum += s.e
          }
        } else if (ph == 'show' && t > 4.2) {
          if (round >= 4) over = rank(ps, p => Math.round(st.get(p).sum * 100), true)
          else next()
        }
      },
      draw(c) {
        txt(c, `Раунд ${round} из 4`, 800, 50, 40)
        if (ph != 'show') {
          drum(c, 800, 300, 190, hit < 0.12 ? 1 : 0)
          txt(c, ph == 'play' ? 'Слушай…' : 'Повторяй!', 800, 560, 70, { col: ph == 'rep' ? RED : INK })
          if (ph == 'play')
            pat.slice(0, k).forEach(x => {
              c.fillStyle = INK
              c.beginPath()
              c.arc(560 + (x / Math.max(1, pat.at(-1))) * 480, 625, 13, 0, TAU)
              c.fill()
            })
          ps.forEach((p, j) =>
            face(c, spread(n, j), 750, size1(n, 70), p, { down: p.down, shut: ph == 'play' && !p.down }),
          )
        } else {
          const l = [...ps].sort((a, b) => st.get(a).e - st.get(b).e),
            h = Math.min(82, 730 / n),
            X = v => 400 + Math.min(1.12, v / pat.at(-1)) * 820
          for (const x of pat) {
            c.fillStyle = '#1d1a2640'
            c.fillRect(X(x) - 4, 120, 8, h * n)
          }
          l.forEach((p, j) => {
            const s = st.get(p),
              y = 120 + h * (j + 0.5)
            face(c, 80, y - h * 0.04, h * 0.42, p)
            txt(c, p.name, 130, y, h * 0.42, { al: 'left', thin: 1, max: 220 })
            c.strokeStyle = INK
            c.lineWidth = 4
            for (const q of s.t) {
              c.fillStyle = COL[p.i]
              c.beginPath()
              c.arc(X((q - s.t[0]) / 1000), y, h * 0.24, 0, TAU)
              c.fill()
              c.stroke()
            }
            txt(c, s.t.length ? num(s.e) + ' с' : 'молчал', 1430, y, h * 0.46, { col: j ? INK : GRN })
          })
        }
      },
    }
  },
}
