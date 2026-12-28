import { box } from '../core/draw'
import { flash } from '../core/kit'
import { pick } from '../core/math'
import { boot, bunny, duck, fishy, hog, mole, sheep } from '../core/props'
import { PAPER } from '../core/theme'

export const pairGame = {
  id: 'pair',
  cat: 'mind',
  name: 'Дубль',
  key: 'Нажми, если картинка повторилась',
  rule: 'Картинки идут одна за другой. Та же, что была только что? Жми первым. Рыбки разного цвета не считаются.',
  bg: '#17b8a6',
  pic(c) {
    box(c, 24, 40, 128, 96, 16, PAPER, 5)
    box(c, 168, 40, 128, 96, 16, PAPER, 5)
    fishy(c, 92, 88, 34, 1, '#ff8c1a')
    fishy(c, 236, 88, 34, 1, '#ff8c1a')
  },
  make: (() => {
    const A = [
      c => mole(c, 800, 325, 140),
      c => bunny(c, 800, 375, 125),
      c => hog(c, 800, 320, 130),
      c => sheep(c, 810, 320, 130),
      c => fishy(c, 830, 315, 130, 1, '#ff8c1a'),
      c => fishy(c, 830, 315, 130, 1, '#5cc8ff'),
      c => fishy(c, 830, 315, 130, 1, '#ff7ac2'),
      c => duck(c, 780, 350, 120, 1, '#fff'),
      c => duck(c, 780, 350, 120, 1, '#ffe23d'),
      c => boot(c, 790, 330, 130),
    ]
    return flash({
      N: 18,
      dur: 1.2,
      gen(q) {
        const ok = !!q && Math.random() < 0.38
        return { ok, k: ok ? q.k : pick([...A.keys()].filter(k => k != q?.k)) }
      },
      paint(c, q) {
        A[q.k](c)
      },
    })
  })(),
}
