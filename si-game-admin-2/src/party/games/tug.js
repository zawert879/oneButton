import { face, rr, txt } from '../core/draw'
import { tap } from '../core/input'
import { clamp, rnd } from '../core/math'
import { P } from '../core/players'
import { snd } from '../core/sound'
import { GRN, INK, PAPER, RED, TAU } from '../core/theme'

export const tugGame = {
  id: 'tug',
  cat: 'team',
  name: 'Канат',
  team: true,
  key: 'Нажимай точно в такт',
  rule: 'Команды выбирает случай. Жми, когда круг сожмётся до кольца: попал в такт, команда тянет, мимо, поскользнулась.',
  bg: '#c9ef8f',
  pic(c) {
    c.strokeStyle = '#8b5a2b'
    c.lineWidth = 9
    c.beginPath()
    c.moveTo(10, 120)
    c.lineTo(310, 120)
    c.stroke()
    c.fillStyle = RED
    c.beginPath()
    c.moveTo(152, 120)
    c.lineTo(170, 120)
    c.lineTo(161, 154)
    c.fill()
    ;[
      [0, 40],
      [6, 96],
    ].forEach(([i, x]) => face(c, x, 108, 26, P[i], { rot: -0.25, down: x < 50 }))
    ;[
      [3, 226],
      [9, 282],
    ].forEach(([i, x]) => face(c, x, 108, 26, P[i], { rot: 0.25, down: x > 250 }))
    c.lineWidth = 6
    c.strokeStyle = INK
    c.beginPath()
    c.arc(160, 46, 22, 0, TAU)
    c.stroke()
    c.strokeStyle = RED
    c.beginPath()
    c.arc(160, 46, 34, 0, TAU)
    c.stroke()
  },
  make(ps) {
    const mix = [...ps].sort(() => Math.random() - 0.5),
      half = Math.ceil(ps.length / 2),
      A = mix.slice(0, half),
      B = mix.slice(half),
      st = new Map(ps.map(p => [p, { d: A.includes(p) ? -1 : 1, hit: null, sh: 0, at: 1 }]))
    let f = 0.5,
      per = 0.86,
      pos = 0,
      vis = 0,
      T = 0,
      beat = 0,
      over = null
    const G = 0.07
    const aim = s => (s.at = 1 + (rnd(-0.075, 0.075) + rnd(-0.075, 0.075)) / per)
    for (const s of st.values()) aim(s)
    return {
      get over() {
        return over
      },
      note: p => (over?.length < 2 ? 'никто не уступил' : over[0].includes(p) ? 'перетянули' : 'уступили канат'),
      press(p) {
        const s = st.get(p)
        if (over || s.hit != null) return
        const e = Math.min(f, 1 - f) * per,
          v = e < G ? 1 : e < G * 2 ? 0.55 : -0.55
        s.hit = v
        s.sh = 0.5
        pos += (s.d * v * (70 + beat * 4)) / (s.d < 0 ? A : B).length
        snd(v > 0 ? 300 + v * 300 : 130, 0.07, v > 0 ? 'triangle' : 'sawtooth', 0.05)
      },
      ai(p) {
        const s = st.get(p)
        if (s.hit == null && (f < 0.5 ? f + 1 : f) >= s.at) tap(p)
      },
      update(dt) {
        T += dt
        vis += (pos - vis) * Math.min(1, dt * 9)
        for (const s of st.values()) s.sh -= dt
        if (over) return
        const o = f
        f += dt / per
        if (o < 0.5 && f >= 0.5)
          for (const s of st.values()) {
            s.hit = null
            aim(s)
          }
        if (f >= 1) {
          f -= 1
          beat++
          per = Math.max(0.5, 0.86 - beat * 0.009)
          snd(110, 0.12, 'sine', 0.3, 60)
        }
        if (Math.abs(pos) >= 300 || T > 42) {
          const w = Math.abs(pos) < 1e-6 ? null : pos < 0 ? A : B
          over = !w || !B.length ? [[...ps]] : [[...w], [...(w == A ? B : A)]]
        }
      },
      draw(c) {
        c.fillStyle = '#8fce4a'
        rr(c, 20, 560, 1560, 310, 40)
        c.fill()
        c.fillStyle = '#7a4a24'
        c.beginPath()
        c.ellipse(800, 735, 125, 42, 0, 0, TAU)
        c.fill()
        const X = 800 + vis * 0.5,
          near = Math.min(f, 1 - f) * per < G
        c.lineWidth = 16
        c.strokeStyle = near ? GRN : INK
        c.fillStyle = near ? '#d6f7e0' : PAPER
        c.beginPath()
        c.arc(800, 250, 90, 0, TAU)
        c.fill()
        c.stroke()
        const r = 90 + (1 - f) * 190
        c.globalAlpha = clamp(1.15 - (1 - f), 0.15, 1)
        c.lineWidth = 14
        c.strokeStyle = RED
        c.beginPath()
        c.arc(800, 250, r, 0, TAU)
        c.stroke()
        c.globalAlpha = 1
        if (near) txt(c, 'ЖМИ', 800, 254, 50, { col: GRN })
        if (T > 32 && !over) txt(c, String(Math.max(0, Math.ceil(42 - T))), 800, 470, 60, { col: RED })
        c.lineWidth = 20
        c.lineCap = 'round'
        c.strokeStyle = '#8b5a2b'
        c.beginPath()
        c.moveTo(X - 660, 668)
        c.lineTo(X + 660, 668)
        c.stroke()
        c.fillStyle = RED
        c.beginPath()
        c.moveTo(X - 20, 668)
        c.lineTo(X + 20, 668)
        c.lineTo(X, 752)
        c.fill()
        c.fillStyle = INK
        c.fillRect(646, 610, 8, 190)
        c.fillRect(946, 610, 8, 190)
        for (const [l, d] of [
          [A, -1],
          [B, 1],
        ])
          l.forEach((p, j) => {
            const s = st.get(p),
              g = Math.min(110, 460 / l.length),
              x = X + d * (200 + g * (j + 0.5)),
              R = Math.min(58, g * 0.52)
            face(c, x, 668 - R * 0.12 + (j % 2 ? 16 : -6), R, p, {
              rot: d * (0.16 + (s.sh > 0 && s.hit > 0 ? 0.2 : 0)),
              down: p.down,
              dead: s.sh > 0 && s.hit < 0,
              lx: -d,
            })
            if (s.sh > 0) {
              c.globalAlpha = clamp(s.sh * 3, 0, 1)
              txt(
                c,
                s.hit == 1 ? 'в такт' : s.hit > 0 ? 'почти' : 'мимо',
                x,
                570 - (j % 2) * 34 - (0.5 - s.sh) * 30,
                26,
                { thin: 1, col: s.hit == 1 ? GRN : s.hit > 0 ? INK : RED, st: '#fff' },
              )
              c.globalAlpha = 1
            }
          })
        txt(c, 'Левые', 150, 830, 44, { col: '#fff', st: INK })
        txt(c, 'Правые', 1440, 830, 44, { col: '#fff', st: INK })
      },
    }
  },
}
