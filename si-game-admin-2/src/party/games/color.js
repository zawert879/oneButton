import { box, txt } from '../core/draw'
import { flash } from '../core/kit'
import { pick } from '../core/math'
import { INK, PAPER } from '../core/theme'

export const colorGame = {
  id: 'color',
  cat: 'mind',
  name: 'Цвет',
  key: 'Нажми, если слово совпало с цветом',
  rule: 'Написано «красный» и буквы красные? Жми первым. Не совпало, терпи: ошибка стоит 2 очка.',
  bg: '#ff7ac2',
  pic(c) {
    box(c, 30, 44, 260, 92, 18, PAPER, 5)
    txt(c, 'СИНИЙ', 160, 92, 54, { col: '#e8372f' })
  },
  make: (() => {
    const A = [
        ['КРАСНЫЙ', '#e8372f'],
        ['СИНИЙ', '#2f62ff'],
        ['ЗЕЛЁНЫЙ', '#1f9d4d'],
        ['ЖЁЛТЫЙ', '#ffd21f'],
        ['РОЗОВЫЙ', '#ff7ac2'],
        ['ЧЁРНЫЙ', '#1d1a26'],
      ],
      K = [0, 1, 2, 3, 4, 5]
    return flash({
      N: 16,
      dur: 1.35,
      gen(q) {
        const w = pick(K.filter(k => k != q?.w)),
          ok = Math.random() < 0.42
        return { w, ok, k: ok ? w : pick(K.filter(k => k != w)) }
      },
      paint(c, q) {
        txt(c, A[q.w][0], 800, 322, 118, { col: A[q.k][1], max: 640, st: q.k == 3 ? INK : '#fff' })
      },
    })
  })(),
}
