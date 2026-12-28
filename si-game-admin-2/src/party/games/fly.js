import { rr, txt } from '../core/draw'
import { tap } from '../core/input'
import { clamp, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { wing } from '../core/props'
import { boom, snd } from '../core/sound'
import { H, INK, TAU, W } from '../core/theme'

export const flyGame = {
  id: 'fly',
  cat: 'live',
  name: 'Летуны',
  key: 'Нажми, чтобы взмахнуть крыльями',
  rule: 'Пролетай в просветы и не падай. Они всё уже, а скорость всё выше. Побеждает тот, кто пройдёт больше ворот.',
  bg: '#8fe3ff',
  pic(c) {
    c.fillStyle = '#ff8c1a'
    c.strokeStyle = INK
    c.lineWidth = 5
    for (const [x, h] of [
      [118, 52],
      [246, 92],
    ]) {
      rr(c, x, -12, 42, h + 12, 8)
      c.fill()
      c.stroke()
      rr(c, x, h + 74, 42, 180, 8)
      c.fill()
      c.stroke()
    }
    wing(c, 62, 96, 25, P[2], 1)
    wing(c, 200, 112, 25, P[9], -0.4)
  },
  make(ps) {
    const n = ps.length,
      ord = ps.map((_, k) => k).sort(() => Math.random() - 0.5),
      st = new Map(
        ps.map((p, k) => [
          p,
          {
            x: 430 + (n < 2 ? 0 : (ord[k] / (n - 1) - 0.5) * 400),
            y: rnd(340, 460),
            v: 0,
            live: true,
            g: 0,
            fl: 0,
            e: 0,
            id: 0,
          },
        ]),
      ),
      gates = []
    let T = 0,
      made = 0,
      pc = 430,
      over = null
    const live = () => ps.filter(p => st.get(p).live),
      ahead = s => gates.find(g => g.x + 70 > s.x)
    return {
      get over() {
        return over
      },
      dead: p => !st.get(p).live,
      note: p => 'ворот пройдено: ' + st.get(p).g,
      press(p) {
        const s = st.get(p)
        if (!s.live) return
        s.v = -510
        s.fl = 0.22
        snd(360 + p.i * 25, 0.08, 'triangle', 0.06, 560)
      },
      ai(p) {
        const s = st.get(p)
        if (!s.live || T < 1.2) return
        const g = ahead(s)
        if (g && g.id != s.id) {
          s.id = g.id
          s.e = rnd(-1, 1) * g.h * 0.2 * (Math.random() < 0.13 ? 2.6 : 1)
        }
        if (s.y > (g && g.x - s.x < 520 ? g.c + s.e + 38 : 470) && s.v > -60) tap(p)
      },
      update(dt) {
        T += dt
        for (const s of st.values()) {
          s.fl -= dt
          if (T > 1.6 || s.v) {
            s.v += 1500 * dt
            s.y += s.v * dt
          } else s.y += Math.sin(T * 6) * 0.4
          if (s.live && s.y < 40) {
            s.y = 40
            s.v = Math.max(0, s.v)
          }
          if (!s.live) s.x -= 140 * dt
        }
        if (over) return
        const v = Math.min(520, 280 + T * 4.5)
        for (const g of gates) g.x -= v * dt
        if (gates[0]?.x < -300) gates.shift()
        if (!gates.length || gates.at(-1).x < W - 470) {
          made++
          const h = Math.max(150, 350 - made * 11)
          pc = clamp(pc + rnd(-250, 250), 70 + h / 2, 800 - h / 2)
          gates.push({ x: W + 80, c: pc, h, id: made, by: new Set() })
        }
        for (const p of live()) {
          const s = st.get(p)
          let hit = s.y > 835
          for (const g of gates) {
            if (Math.abs(g.x - s.x) < 66 && (s.y - 22 < g.c - g.h / 2 || s.y + 22 > g.c + g.h / 2)) hit = true
            if (g.x + 68 < s.x && !g.by.has(p)) {
              g.by.add(p)
              s.g++
            }
          }
          if (hit) {
            s.live = false
            s.v = -420
            boom()
          }
        }
        const l = live(),
          best = Math.max(-1, ...ps.filter(p => !st.get(p).live).map(p => st.get(p).g))
        if (!l.length || (n > 1 && l.length == 1 && st.get(l[0]).g > best))
          over = rank(ps, p => st.get(p).g + (st.get(p).live ? 0.5 : 0))
      },
      draw(c) {
        c.save()
        rr(c, 20, 16, 1560, 868, 34)
        c.clip()
        c.fillStyle = '#8fe3ff'
        c.fillRect(0, 0, W, H)
        c.fillStyle = '#fff9'
        for (let k = 0; k < 5; k++) {
          const x = ((((k * 420 - T * 60) % 2100) + 2100) % 2100) - 250
          c.beginPath()
          c.ellipse(x, 150 + (k % 3) * 190, 120, 38, 0, 0, TAU)
          c.ellipse(x + 60, 125 + (k % 3) * 190, 70, 40, 0, 0, TAU)
          c.fill()
        }
        c.strokeStyle = INK
        c.lineWidth = 8
        for (const g of gates) {
          c.fillStyle = '#ff8c1a'
          const a = g.c - g.h / 2,
            b = g.c + g.h / 2
          rr(c, g.x - 45, -30, 90, a + 30, 16)
          c.fill()
          c.stroke()
          rr(c, g.x - 45, b, 90, 900, 16)
          c.fill()
          c.stroke()
          txt(c, String(g.id), g.x, a - 46, 40)
        }
        c.fillStyle = '#c98a5e'
        c.fillRect(0, 858, W, 42)
        c.fillStyle = INK
        c.fillRect(0, 854, W, 7)
        for (const p of ps) {
          const s = st.get(p)
          if (!s.live && s.y < 1000) wing(c, s.x, s.y, 32, p, 0, { dead: 1, rot: T * 7, a: 0.6 })
        }
        for (const p of live()) {
          const s = st.get(p)
          wing(c, s.x, s.y, 32, p, s.fl > 0 ? 1 : -0.5, { lx: 1, down: 0, rot: clamp(s.v / 2200, -0.3, 0.4) })
        }
        c.restore()
      },
    }
  },
}
