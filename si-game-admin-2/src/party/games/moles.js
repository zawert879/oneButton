import { face } from '../core/draw'
import { flash } from '../core/kit'
import { pick } from '../core/math'
import { P } from '../core/players'
import { bunny, hog, mole } from '../core/props'
import { TAU } from '../core/theme'

export const molesGame = {
  id: 'moles',
  cat: 'mind',
  name: 'Кроты',
  key: 'Нажми, если вылез крот',
  rule: 'Кто стукнет раньше, получит больше очков. Зайцев и ежей не трогай: минус 2.',
  bg: '#8fce4a',
  pic(c) {
    ;[
      [60, mole],
      [160, bunny],
      [260, hog],
    ].forEach(([x, f]) => {
      c.fillStyle = '#5a3a22'
      c.beginPath()
      c.ellipse(x, 134, 46, 14, 0, 0, TAU)
      c.fill()
      c.save()
      c.beginPath()
      c.rect(x - 50, 0, 100, 136)
      c.clip()
      f(c, x, 110, 34)
      c.restore()
    })
    face(c, 60, 42, 22, P[0], { down: 1 })
  },
  make: flash({
    N: 16,
    dur: 1.25,
    gen() {
      const z = Math.random() < 0.58 ? mole : pick([bunny, hog])
      return { z, ok: z == mole }
    },
    own(c, x, cur, k, s, n) {
      const r = Math.min(56, (1340 / n) * 0.4),
        y = 540
      c.fillStyle = '#5a3a22'
      c.beginPath()
      c.ellipse(x, y, r * 1.2, r * 0.36, 0, 0, TAU)
      c.fill()
      if (cur) {
        c.save()
        c.beginPath()
        c.rect(x - r * 1.4, y - r * 4, r * 2.8, r * 4.15)
        c.clip()
        cur.z(c, x, y + r * 1.15 - k * (s.add > 0 ? 0.5 : 1) * r * 1.7, r * 0.9)
        c.restore()
      }
    },
  }),
}
