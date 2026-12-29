import { box, disc, field, ring, txt } from '../../core/draw'
import { rnd, word } from '../../core/math'
import { boom, snd } from '../../core/sound'
import { GRN, INK, PAPER, RED, TAU } from '../../core/theme'
import { crew } from '../kit'

const LIMIT = 100
const CLASH = 0.45

export const countGame = crew({
  id: 'count',
  cat: 'crowd',
  inOrder: true,
  name: 'Отсчёт',
  key: 'Считаем вслух, не сговариваясь',
  rule: 'Досчитайте вместе до цели. Любой жмёт, когда хочет, но два нажатия сразу сбрасывают счёт. Дважды подряд нельзя. И никаких подсказок!',
  bg: '#bfe0e8',
  roles: n => Array.from({ length: n }, (_, k) => ({ id: `voice${k}`, name: 'Голос', keys: ['Скажи число'] })),
  pic(c) {
    disc(c, 160, 90, 66, PAPER, 7)
    txt(c, '7', 160, 96, 84)
    for (const [x, y, s] of [
      [44, 44, '5'],
      [276, 50, '6'],
      [52, 142, '8'],
      [270, 140, '?'],
    ]) {
      disc(c, x, y, 26, '#ffc81a', 5)
      txt(c, s, x, y + 3, 30)
    }
  },
  make(io) {
    const goal = io.n < 6 ? 12 : 15
    let value = 0
    let best = 0
    let resets = 0
    let lastWho = null
    let lastAt = -9
    let freeze = 1.6
    let heat = 0
    const seats = io.roles.map((role, k) => ({ id: role.id, k, plan: rnd(1, 5), said: 0 }))
    const members = new Map()
    const stars = () => (resets <= 2 ? 3 : resets <= 5 ? 2 : 1)
    const spot = k => {
      const a = -TAU / 4 + (k * TAU) / seats.length
      return { x: 800 + Math.cos(a) * 560, y: 500 + Math.sin(a) * 300 }
    }
    const replan = () => {
      for (const q of seats) q.plan = io.T + freeze + 0.5 + rnd(0, 0.62 * seats.length)
    }
    replan()
    const reset = (x, y) => {
      resets++
      value = 0
      lastWho = null
      freeze = 1.7
      heat = 0.5
      io.fx.pop(x, y, 'Вместе! Сначала', RED, 60)
      boom()
      replan()
    }
    return {
      press(id, key, p) {
        const seat = seats.find(q => q.id === id)
        const who = p?.id ?? id
        members.set(id, who)
        if (freeze > 0) return
        if (io.T - lastAt < CLASH && who !== lastWho) {
          reset(800, 300)
          return
        }
        if (who === lastWho) {
          snd(150, 0.08, 'square', 0.04)
          return
        }
        value++
        best = Math.max(best, value)
        lastWho = who
        lastAt = io.T
        seat.said = 0.9
        seat.number = value
        for (const q of seats) if (q.plan < io.T + CLASH + 0.35) q.plan = io.T + CLASH + rnd(0.3, 0.6 * seats.length)
        snd(330 + value * 32, 0.18, 'triangle', 0.13)
        if (value >= goal) io.win(stars(), `Досчитали до ${goal}, ${resets ? `сбивались ${resets} ${word(resets, 'раз', 'раза', 'раз')}` : 'ни разу не сбились'}`)
      },
      auto(id) {
        const q = seats.find(item => item.id === id)
        if (freeze > 0 || io.T < q.plan || (members.get(id) ?? id) === lastWho || io.T - lastAt < CLASH - 0.12) return [false]
        q.plan = io.T + rnd(1, 0.7 * seats.length + 1.5)
        return [true]
      },
      hud: () => ({ left: LIMIT - io.T, text: `Лучший счёт: ${best}`, stars: stars() }),
      update(dt) {
        freeze -= dt
        heat -= dt
        for (const q of seats) q.said -= dt
        if (io.T >= LIMIT) io.win(best >= goal * 0.4 ? 1 : 0, `Дошли до ${best} из ${goal}`)
      },
      draw(c) {
        field(c, heat > 0 ? '#f7b8b0' : '#bfe0e8', () => {
          disc(c, 800, 500, 190, PAPER, 9)
          ring(c, 800, 500, 214, value / goal, GRN)
          txt(c, freeze > 0 && value === 0 ? 'Тихо…' : String(value), 800, 506, freeze > 0 && value === 0 ? 76 : 170, { col: heat > 0 ? RED : INK })
          txt(c, `до ${goal}`, 800, 618, 40, { thin: 1 })
          const r = seats.length > 8 ? 50 : 62
          for (const q of seats) {
            const { x, y } = spot(q.k)
            io.seat(c, q.id, x, y, r, { sleep: false })
            if (q.said > 0) {
              const k = x > 800 ? -1 : 1
              box(c, x + k * (r + 46) - 40, y - r - 28, 80, 66, 22, PAPER, 5)
              txt(c, String(q.number), x + k * (r + 46), y - r + 7, 44)
            }
          }
          for (let k = 0; k < Math.min(resets, 12); k++) txt(c, '×', 70 + k * 34, 860, 40, { col: RED })
        })
      },
    }
  },
})
