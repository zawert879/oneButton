import { face, size1, spread, txt } from '../core/draw'
import { press, release } from '../core/input'
import { expo, num, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { boom, snd } from '../core/sound'
import { GRN, INK, RED, TAU } from '../core/theme'

export const balloonGame = {
  id: 'balloon',
  cat: 'sly',
  name: 'Жадный шарик',
  key: 'Держи кнопку, шарик растёт',
  rule: 'Чем дольше держишь, тем больше очков. Отпустил: очки твои. Лопнул, пока держишь: ноль за раунд. Пять раундов.',
  bg: '#b6a1ff',
  pic(c) {
    c.fillStyle = RED
    c.strokeStyle = INK
    c.lineWidth = 6
    c.beginPath()
    c.ellipse(160, 72, 62, 66, 0, 0, TAU)
    c.fill()
    c.stroke()
    c.fillStyle = '#fff8'
    c.beginPath()
    c.ellipse(136, 44, 12, 20, 0.5, 0, TAU)
    c.fill()
    c.lineWidth = 3
    ;[
      [2, 60],
      [11, 260],
    ].forEach(([i, x]) => {
      c.beginPath()
      c.moveTo(160, 138)
      c.lineTo(x, 126)
      c.stroke()
      face(c, x, 146, 26, P[i], { down: 1 })
    })
  },
  make(ps) {
    const st = new Map(ps.map(p => [p, { sum: 0, in: false, got: null, b: 0 }]))
    let round = 0,
      ph = 'grab',
      t = 0,
      pop = 0,
      over = null,
      bits = [],
      left = 0
    const val = x => Math.round(10 * x ** 1.5)
    const next = () => {
      round++
      ph = 'grab'
      t = 0
      pop = 1.4 + Math.min(11, expo(4))
      bits = []
      for (const s of st.values()) {
        s.in = false
        s.got = null
        s.b = rnd(0.8, 2) + expo(2.4)
      }
    }
    next()
    const end = () => {
      for (const s of st.values()) s.sum += s.got || 0
      ph = 'show'
      t = 0
    }
    return {
      get over() {
        return over
      },
      note: p => st.get(p).sum + ' очк. в шарике',
      press() {},
      release(p) {
        const s = st.get(p)
        if (ph == 'up' && s.in) {
          s.in = false
          s.got = val(t)
          snd(600, 0.12, 'triangle', 0.12, 1100)
        }
      },
      ai(p) {
        const s = st.get(p)
        if (ph == 'grab' && t > 0.6 && !p.down) press(p.i)
        if (ph == 'up' && p.down && t > s.b) release(p.i)
        if (ph == 'show' && p.down) release(p.i)
      },
      update(dt) {
        t += dt
        bits.forEach(b => {
          b.x += b.vx * dt
          b.y += b.vy * dt
          b.vy += 900 * dt
        })
        if (over) return
        if (ph == 'grab' && t > 3) {
          ph = 'up'
          t = 0
          for (const p of ps) st.get(p).in = p.down
        } else if (ph == 'up') {
          const n = ps.filter(p => st.get(p).in).length
          if (t >= pop) {
            for (const s of st.values())
              if (s.in) {
                s.in = false
                s.got = 0
                s.burst = 1
              }
            boom()
            left = 0
            for (let k = 0; k < 26; k++) {
              const a = rnd(0, TAU)
              bits.push({
                x: 800,
                y: 330,
                vx: Math.cos(a) * rnd(200, 800),
                vy: Math.sin(a) * rnd(200, 800),
                r: rnd(8, 26),
              })
            }
            end()
          } else if (!n) {
            left = pop - t
            end()
          } else if (Math.random() < dt * 7) snd(180 + t * 45, 0.05, 'sine', 0.05)
        } else if (ph == 'show' && t > 3) {
          for (const s of st.values()) s.burst = 0
          if (round >= 5) over = rank(ps, p => st.get(p).sum)
          else next()
        }
      },
      draw(c) {
        txt(c, `Раунд ${round} из 5`, 800, 50, 40)
        const R = Math.min(270, 80 + (ph == 'up' ? t : 0) * 24),
          by = 350,
          flew = ph == 'show' && left > 0,
          n = ps.length,
          r = size1(n, 70)
        if (ph != 'show' || flew) {
          const y = flew ? by - t * 420 : by,
            z = flew ? 80 + (pop - left) * 24 : R,
            w = ph == 'up' ? Math.sin(t * 30) * Math.min(5, t) : 0
          c.strokeStyle = INK
          c.lineWidth = 4
          if (ph == 'up')
            ps.forEach((p, k) => {
              if (st.get(p).in) {
                c.beginPath()
                c.moveTo(800, by + z)
                c.lineTo(spread(n, k), 690)
                c.stroke()
              }
            })
          c.fillStyle = RED
          c.beginPath()
          c.ellipse(800 + w, y, z * 0.94, z, 0, 0, TAU)
          c.fill()
          c.lineWidth = 8
          c.stroke()
          c.fillStyle = '#fff7'
          c.beginPath()
          c.ellipse(800 - z * 0.38, y - z * 0.42, z * 0.13, z * 0.24, 0.6, 0, TAU)
          c.fill()
          if (ph == 'up') txt(c, String(val(t)), 800, y, Math.max(64, z * 0.6), { col: '#fff' })
        }
        for (const b of bits) {
          c.fillStyle = RED
          c.beginPath()
          c.ellipse(b.x, b.y, b.r, b.r * 0.5, b.x * 0.02, 0, TAU)
          c.fill()
        }
        if (ph == 'grab') txt(c, 'Зажмите кнопки и держите: ' + Math.ceil(3 - t), 800, 560, 46)
        if (ph == 'show')
          txt(
            c,
            left > 0 ? `Улетел! Лопнул бы через ${num(left, 1)} с` : 'БАХ!',
            800,
            left > 0 ? 470 : 350,
            left > 0 ? 46 : 150,
            { st: '#fff' },
          )
        ps.forEach((p, k) => {
          const s = st.get(p),
            x = spread(n, k)
          face(c, x, 730, r, p, { down: p.down, dead: s.burst, ly: -1 })
          if (s.got != null) txt(c, s.got ? '+' + s.got : '0', x, 635, 38, { col: s.got ? GRN : RED, st: '#fff' })
          txt(c, String(s.sum), x, 830, 34)
        })
      },
    }
  },
}
