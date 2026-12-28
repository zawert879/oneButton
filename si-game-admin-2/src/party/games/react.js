import { face, rr, size1, spread, txt } from '../core/draw'
import { now, tap } from '../core/input'
import { clamp, rank, rnd } from '../core/math'
import { P } from '../core/players'
import { snd } from '../core/sound'
import { GRN, INK, PAPER, RED } from '../core/theme'

export const reactGame = {
  id: 'react',
  cat: 'mind',
  name: 'Реакция',
  key: 'Жми, как только увидишь «ЖМИ!»',
  rule: 'Слова будут похожие. Нажал раньше времени: фальстарт и секунда штрафа. Пять раундов.',
  bg: '#5cc8ff',
  pic(c) {
    rr(c, 60, 34, 200, 86, 20)
    c.fillStyle = GRN
    c.fill()
    txt(c, 'ЖМИ!', 160, 78, 48, { col: '#fff' })
    ;[0, 2, 8].forEach((i, k) => face(c, 80 + k * 80, 150, 26, P[i], { down: k == 1 }))
  },
  make(ps) {
    const st = new Map(ps.map(p => [p, { sum: 0, ms: null, bad: false, at: 0 }]))
    let round = 0,
      ph = 'wait',
      t = 0,
      sig = 0,
      seq = [],
      word = '',
      col = '',
      over = null
    const BAD = ['ЖДИ', 'ЖИР', 'ЛЖИ', 'ЖМУ', 'ЖМЫХ', 'ЖАБА', 'МЖИ', 'НЕ ЖМИ'],
      BC = ['#ff8c1a', '#3b6cff', '#9b5cff', '#17b8a6']
    const next = () => {
      round++
      ph = 'wait'
      t = 0
      seq = []
      let at = rnd(1.3, 2.4)
      for (let k = Math.floor(rnd(0, 3.6)); k > 0; k--) {
        seq.push({ at, w: BAD[Math.floor(rnd(0, BAD.length))], c: BC[Math.floor(rnd(0, 4))] })
        at = rnd(0.9, 1.9)
      }
      seq.push({ at, go: 1 })
      word = ''
      for (const s of st.values()) {
        s.ms = null
        s.bad = false
        s.at = rnd(0.23, 0.46)
        s.fool = Math.random() < 0.05
      }
    }
    next()
    return {
      get over() {
        return over
      },
      note: p => 'в среднем ' + Math.round(st.get(p).sum / 5) + ' мс',
      press(p, at) {
        const s = st.get(p)
        if (s.ms != null) return
        if (ph == 'wait') {
          s.ms = 1000
          s.bad = true
          snd(140, 0.2, 'sawtooth')
        } else if (ph == 'go') {
          s.ms = clamp(at - sig, 1, 1000)
          snd(500 + p.i * 40)
        }
      },
      ai(p) {
        const s = st.get(p)
        if (s.ms == null && ((ph == 'go' && t > s.at) || (ph == 'wait' && word && s.fool && t > 0.3))) tap(p)
      },
      update(dt) {
        t += dt
        if (over) return
        if (ph == 'wait') {
          const s = seq[0]
          s.at -= dt
          if (s.at <= 0) {
            seq.shift()
            t = 0
            if (s.go) {
              ph = 'go'
              sig = now
              word = 'ЖМИ!'
              col = GRN
              snd(880, 0.12, 'square', 0.08)
            } else {
              word = s.w
              col = s.c
              snd(330, 0.08, 'square', 0.05)
            }
          }
        } else if (ph == 'go' && (t > 1.1 || ps.every(p => st.get(p).ms != null))) {
          ph = 'show'
          t = 0
          for (const s of st.values()) {
            s.ms ??= 1000
            s.sum += s.ms
          }
        } else if (ph == 'show' && t > 2.6) {
          if (round >= 5) over = rank(ps, p => st.get(p).sum, true)
          else next()
        }
      },
      draw(c) {
        txt(c, `Раунд ${round} из 5`, 800, 50, 40)
        rr(c, 300, 110, 1000, 380, 60)
        c.fillStyle = word ? col : PAPER
        c.fill()
        txt(c, word || 'Ждём…', 800, 304, word ? 190 : 90, { col: word ? '#fff' : INK, max: 940 })
        const best = ph == 'show' ? Math.min(...ps.map(p => st.get(p).ms)) : -1
        ps.forEach((p, k) => {
          const s = st.get(p),
            x = spread(ps.length, k)
          face(c, x, 650, size1(ps.length, 70), p, { down: p.down, dead: s.bad })
          if (s.bad) txt(c, 'рано!', x, 760, 28, { thin: 1, col: RED })
          else if (ph == 'show')
            txt(c, s.ms >= 1000 ? 'спит' : Math.round(s.ms), x, 760, s.ms == best ? 46 : 34, {
              col: s.ms == best ? GRN : INK,
            })
        })
      },
    }
  },
}
