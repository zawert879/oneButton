import { face, size1, spread, txt } from '../core/draw'
import { now, tap } from '../core/input'
import { clamp, num, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { snd, tune } from '../core/sound'
import { GRN, INK, PAPER, RED, TAU } from '../core/theme'

export const timeGame = {
  id: 'time',
  cat: 'aim',
  name: 'Ровно по времени',
  key: 'Нажми, когда решишь, что время вышло',
  rule: 'Часы покажут первые две секунды, а дальше считай про себя. Чем точнее, тем лучше. Три раунда.',
  bg: '#ffb347',
  pic(c) {
    c.fillStyle = PAPER
    c.strokeStyle = INK
    c.lineWidth = 9
    c.beginPath()
    c.arc(160, 94, 66, 0, TAU)
    c.fill()
    c.stroke()
    txt(c, '?', 160, 98, 74)
    face(c, 48, 128, 28, P[6], { shut: 1 })
    face(c, 272, 128, 28, P[4], { shut: 1 })
  },
  make(ps) {
    const st = new Map(ps.map(p => [p, { sum: 0, at: null, b: 0 }]))
    let round = 0,
      ph = 'say',
      t = 0,
      goal = 0,
      t0 = 0,
      over = null
    const goals = [Math.round(rnd(4, 6)), Math.round(rnd(7, 9)), Math.round(rnd(10, 13))].sort(
      () => Math.random() - 0.5,
    )
    const next = () => {
        goal = goals[round++]
        ph = 'say'
        t = 0
        for (const s of st.values()) {
          s.at = null
          s.b = goal + rnd(-1, 1) * rnd(0.1, 1.7)
        }
      },
      err = p => {
        const s = st.get(p)
        return s.at == null ? 5 : Math.min(5, Math.abs(s.at - goal))
      }
    next()
    return {
      get over() {
        return over
      },
      note: p => 'общая ошибка ' + num(st.get(p).sum) + ' с',
      press(p, at) {
        const s = st.get(p)
        if (ph == 'run' && s.at == null) {
          s.at = (at - t0) / 1000
          snd(400 + p.i * 30)
        }
      },
      ai(p) {
        const s = st.get(p)
        if (ph == 'run' && s.at == null && t > s.b) tap(p)
      },
      update(dt) {
        t += dt
        if (over) return
        if (ph == 'say' && t > 2.6) {
          ph = 'run'
          t = 0
          t0 = now
          snd(880, 0.2)
        } else if (ph == 'run' && (t > goal + 4 || (t > 0.5 && ps.every(p => st.get(p).at != null)))) {
          ph = 'show'
          t = 0
          ps.forEach(p => (st.get(p).sum += err(p)))
          tune()
        } else if (ph == 'show' && t > 5.5) {
          if (round >= 3) over = rank(ps, p => st.get(p).sum, true)
          else next()
        }
      },
      draw(c) {
        txt(c, `Раунд ${round} из 3`, 800, 50, 40)
        if (ph != 'show') {
          c.beginPath()
          c.arc(800, 350, 240, 0, TAU)
          c.fillStyle = PAPER
          c.fill()
          c.lineWidth = 22
          c.strokeStyle = INK
          c.stroke()
          if (ph == 'say') {
            txt(c, String(goal), 800, 320, 190)
            txt(c, goal < 5 ? 'секунды' : 'секунд', 800, 455, 44)
          } else txt(c, t < 2 ? num(t, 1) : '?', 800, 355, t < 2 ? 130 : 210)
          ps.forEach((p, k) => {
            const s = st.get(p)
            face(c, spread(ps.length, k), 730, size1(ps.length, 74), p, {
              down: s.at != null,
              shut: s.at == null && ph == 'run',
            })
          })
        } else {
          const l = [...ps].sort((a, b) => err(a) - err(b)),
            h = Math.min(80, 740 / l.length),
            X = v => 300 + clamp(v / (goal + 4), 0, 1) * 900
          txt(c, `Надо было ${goal},00`, 800, 112, 44, { col: RED })
          const y0 = 150
          c.fillStyle = RED
          c.fillRect(X(goal) - 3, y0, 6, h * l.length)
          l.forEach((p, k) => {
            const s = st.get(p),
              y = y0 + h * (k + 0.5)
            txt(c, p.name, 90, y, h * 0.44, { al: 'left', thin: 1, max: 200 })
            c.fillStyle = '#1d1a2633'
            c.fillRect(300, y - 2, 900, 4)
            if (s.at != null) {
              face(c, X(s.at), y - h * 0.04, h * 0.42, p)
              txt(c, num(s.at), 1290, y, h * 0.5)
              txt(c, (s.at > goal ? '+' : '−') + num(Math.abs(s.at - goal)), 1450, y, h * 0.44, {
                thin: 1,
                col: k ? INK : GRN,
              })
            } else txt(c, 'проспал', 1370, y, h * 0.44, { thin: 1 })
          })
        }
      },
    }
  },
}
