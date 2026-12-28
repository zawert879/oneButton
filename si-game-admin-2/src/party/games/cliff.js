import { face, rr, size1, spread, txt } from '../core/draw'
import { tap } from '../core/input'
import { rank, rnd } from '../core/math'
import { P } from '../core/players'
import { boom, snd } from '../core/sound'
import { GRN, H, INK, W } from '../core/theme'

export const cliffGame = {
  id: 'cliff',
  cat: 'aim',
  name: 'У обрыва',
  key: 'Нажми, чтобы затормозить',
  rule: 'Все скользят по льду к воде. Тормозить можно один раз. Остановись как можно ближе к краю и не упади. Четыре раунда, скорость каждый раз другая.',
  bg: '#5cc8ff',
  pic(c) {
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 320, 122)
    c.fillStyle = '#2f7fe0'
    c.fillRect(0, 122, 320, 58)
    c.fillStyle = '#cfe9ff'
    ;[
      [1, 90, 60],
      [5, 170, 92],
      [8, 250, 40],
    ].forEach(([i, x, y]) => {
      c.fillStyle = '#cfe9ff'
      c.fillRect(x - 16, 0, 32, y)
      face(c, x, y, 25, P[i], { ly: 1 })
    })
  },
  make(ps) {
    const n = ps.length,
      E = 690,
      A = 620,
      R = size1(n, 70),
      st = new Map(ps.map(p => [p, { y: 120, v: 0, br: false, fell: 0, sum: 0, m: 0, d: 0 }])),
      wet = 300
    let round = 0,
      ph = 'ready',
      t = 0,
      V = 0,
      over = null
    const next = () => {
      round++
      ph = 'ready'
      t = 0
      V = [rnd(300, 380), rnd(560, 640), rnd(400, 520), rnd(300, 640)][round - 1]
      for (const s of st.values()) {
        s.y = 120
        s.v = 0
        s.br = false
        s.fell = 0
        s.m = Math.random() < 0.1 ? rnd(-26, -6) : rnd(4, 120) * rnd(0.4, 1)
      }
    }
    next()
    return {
      get over() {
        return over
      },
      dead: p => !!st.get(p).fell,
      note: p => 'в сумме ' + Math.round(st.get(p).sum / 3) + ' см до края',
      press(p) {
        const s = st.get(p)
        if (ph == 'go' && !s.br && !s.fell) {
          s.br = true
          snd(900, 0.25, 'sawtooth', 0.04, 300)
        }
      },
      ai(p) {
        const s = st.get(p)
        if (ph == 'go' && !s.br && !s.fell && E - s.y < (s.v * s.v) / 2 / A + s.m) tap(p)
      },
      update(dt) {
        t += dt
        for (const s of st.values()) if (s.fell) s.fell += dt
        if (over) return
        if (ph == 'ready' && t > 1.7) {
          ph = 'go'
          t = 0
          snd(700, 0.2)
          for (const s of st.values()) s.v = V
        }
        if (ph == 'go') {
          for (const s of st.values()) {
            if (s.fell) continue
            if (s.br) s.v = Math.max(0, s.v - A * dt)
            s.y += s.v * dt
            if (s.y > E) {
              s.fell = 0.001
              boom()
            }
          }
          if (ps.every(p => st.get(p).fell || !st.get(p).v)) {
            ph = 'show'
            t = 0
            for (const s of st.values()) {
              s.d = s.fell ? wet : E - s.y
              s.sum += s.d
            }
          }
        } else if (ph == 'show' && t > 2.8) {
          if (round >= 4) over = rank(ps, p => Math.round(st.get(p).sum / 3), true)
          else next()
        }
      },
      draw(c) {
        c.save()
        rr(c, 20, 16, 1560, 868, 34)
        c.clip()
        c.fillStyle = '#2f7fe0'
        c.fillRect(0, 0, W, H)
        c.strokeStyle = '#9cc8ff'
        c.lineWidth = 8
        for (let k = 0; k < 3; k++) {
          c.beginPath()
          for (let x = 0; x <= W; x += 20) c.lineTo(x, E + 70 + k * 52 + Math.sin(x * 0.02 + t * 2 + k) * 8)
          c.stroke()
        }
        c.fillStyle = '#f4fbff'
        c.fillRect(0, 0, W, E)
        c.fillStyle = '#b5d9f5'
        c.fillRect(0, E, W, 22)
        const best = ph == 'show' ? Math.min(...ps.map(p => st.get(p).d)) : -1
        ps.forEach((p, k) => {
          const s = st.get(p),
            x = spread(n, k)
          c.fillStyle = '#d8ecfa'
          c.fillRect(x - R * 0.7, 0, R * 1.4, Math.min(E, s.y))
          if (s.br && !s.fell) {
            c.fillStyle = '#7f9fb8'
            c.fillRect(x - R * 0.6, s.y - R * 2.3, R * 0.25, R * 1.4)
            c.fillRect(x + R * 0.35, s.y - R * 2.3, R * 0.25, R * 1.4)
          }
          face(c, x, s.fell ? E + 90 + Math.sin(s.fell * 4 + k) * 8 : s.y - R * 0.94, R, p, {
            dead: s.fell,
            down: s.br && s.v > 0,
            ly: 1,
          })
          if (ph == 'show')
            txt(
              c,
              s.fell ? 'буль!' : Math.round(s.d / 3) + ' см',
              x,
              s.fell ? E + 20 : s.y - R * 2.3,
              s.d == best ? 44 : 32,
              { col: s.fell ? '#fff' : s.d == best ? GRN : INK, st: s.fell ? INK : '#fff' },
            )
        })
        c.restore()
        txt(
          c,
          ph == 'ready'
            ? `Раунд ${round} из 4. ${V > 540 ? 'Быстро!' : V < 400 ? 'Медленно' : 'Средне'}`
            : `Раунд ${round} из 4`,
          800,
          60,
          46,
          { st: '#fff' },
        )
      },
    }
  },
}
