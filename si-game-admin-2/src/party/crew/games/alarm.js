import { box, disc, field, ring, txt } from '../../core/draw'
import { clamp, mixed, pick } from '../../core/math'
import { boom, snd } from '../../core/sound'
import { GRN, INK, PAPER, RED } from '../../core/theme'
import { crew } from '../kit'

const LIMIT = 65
const HP = 6
const SYNC = 0.5
const NAMES = ['Реактор', 'Шлюз', 'Антенна', 'Насос', 'Щит', 'Радар', 'Люк', 'Кофе', 'Двигатель', 'Свет', 'Лазер', 'Помпа']
const HUES = ['#ff7a6a', '#ffc81a', '#7affb0', '#5cc8ff', '#c9a5ff', '#ffb3f0', '#9ad42a', '#e0a04a', '#5cf2ff', '#fff3a8', '#ff8c1a', '#b9c2cf']

export const alarmGame = crew({
  id: 'alarm',
  cat: 'crowd',
  inOrder: true,
  name: 'Авария',
  key: 'Каждый отвечает за свой прибор',
  rule: 'На экране приказы: нажать дважды, держать, нажать вместе. Ищите свой прибор и кричите остальным. А иногда трогать нельзя ничего!',
  bg: '#5a2530',
  roles: (n, b) => Array.from({ length: clamp(b, 3, 12) }, (_, k) => ({ id: `unit${k}`, name: NAMES[k], keys: [NAMES[k]] })),
  pic(c) {
    c.fillStyle = '#5a2530'
    c.fillRect(0, 0, 320, 180)
    box(c, 30, 26, 260, 58, 14, PAPER, 5)
    txt(c, 'Держи Шлюз!', 160, 57, 30, { max: 230 })
    for (let k = 0; k < 4; k++) disc(c, 62 + k * 66, 132, 25, HUES[k], 5)
  },
  make(io) {
    const units = io.roles.map((role, k) => ({ id: role.id, k, name: NAMES[k], taps: 0, at: -9, down: 0 }))
    let cards = []
    let hp = HP
    let done = 0
    let wait = 1
    let flash = 0
    let made = 0
    const free = () => units.filter(q => !cards.some(card => card.who.includes(q)))
    const names = list => list.map(q => q.name).join(' + ')
    const kinds = {
      tap(list) {
        const need = pick([1, 2, 3])
        return { who: [list[0]], need, title: `${list[0].name}: ${need === 1 ? 'нажми' : `${need} раза`}`, long: 1 }
      },
      hold: list => ({ who: [list[0]], need: 1.4, title: `${list[0].name}: держи`, long: 1.25 }),
      pair: list => (list.length > 1 ? { who: list.slice(0, 2), title: `${names(list.slice(0, 2))} вместе`, long: 1.2 } : null),
      duo: list => (list.length > 1 ? { who: list.slice(0, 2), need: 1.2, title: `Держите ${names(list.slice(0, 2))}`, long: 1.35 } : null),
      all: list => (list.length === units.length ? { who: units, title: 'Все разом!', long: 1.2 } : null),
      none: list => (list.length === units.length ? { who: units, title: 'Ничего не трогать!', long: 0.62 } : null),
    }
    const deal = () => {
      const heat = clamp(io.T / LIMIT, 0, 1)
      const list = mixed(free())
      if (!list.length) return
      made++
      const kind = made % 7 === 0 ? 'all' : made % 5 === 0 ? 'none' : pick(['tap', 'tap', 'hold', 'pair', 'duo'])
      const card = kinds[kind](list) ?? kinds.tap(list)
      const time = (5.6 - heat * 1.7) * card.long
      cards.push({ ...card, kind: card.title.startsWith('Все') || card.title.startsWith('Ничего') || kinds[kind](list) ? kind : 'tap', time, left: time, got: 0, held: 0, grace: 0.7 })
      for (const q of card.who) q.taps = 0
      snd(560, 0.08, 'square', 0.05)
    }
    const settle = (card, isOk, text) => {
      cards = cards.filter(q => q !== card)
      flash = isOk ? 0.25 : -0.4
      if (isOk) {
        done++
        io.fx.pop(800, 640, text, GRN, 48)
        snd(760, 0.14, 'triangle', 0.12, 1000)
      } else {
        hp--
        io.fx.pop(800, 640, text, RED, 52)
        boom()
      }
    }
    const isDown = q => io.held(q.id, 0)
    const stars = () => (hp >= 5 ? 3 : hp >= 3 ? 2 : 1)
    return {
      press(id) {
        const q = units.find(item => item.id === id)
        q.at = io.T
        q.taps++
        const card = cards.find(item => item.who.includes(q))
        snd(260 + q.k * 40, 0.05, 'square', 0.04)
        if (!card) return
        if (card.kind === 'none') {
          if (card.grace <= 0) settle(card, false, `${q.name}, нельзя!`)
          return
        }
        if (card.kind === 'tap' && q.taps >= card.need) settle(card, true, 'Есть!')
        else if ((card.kind === 'pair' || card.kind === 'all') && card.who.every(p => io.T - p.at < (card.kind === 'all' ? SYNC * 1.5 : SYNC))) settle(card, true, 'Вместе!')
      },
      auto(id) {
        const q = units.find(item => item.id === id)
        const card = cards.find(item => item.who.includes(q))
        if (!card || card.kind === 'none' || card.time - card.left < 0.9) return [false]
        if (card.kind === 'hold' || card.kind === 'duo') return [true]
        if (card.kind === 'tap') return [Math.floor(io.T / 0.18) % 2 === 0]
        return [Math.floor(io.T / 0.5) % 2 === 0]
      },
      hud: () => ({ left: LIMIT - io.T, hp, max: HP, text: `Починили: ${done}`, stars: stars() }),
      update(dt) {
        flash = Math.abs(flash) <= dt ? 0 : flash - Math.sign(flash) * dt
        wait -= dt
        const most = units.length < 5 ? (io.T > 30 ? 2 : 1) : io.T > 40 ? 3 : io.T > 14 ? 2 : 1
        const isWhole = cards.some(q => q.who === units)
        if (wait <= 0 && cards.length < most && !isWhole && io.T < LIMIT - 4) {
          deal()
          wait = 1.1 - 0.5 * (io.T / LIMIT)
        }
        for (const card of [...cards]) {
          card.left -= dt
          card.grace -= dt
          if (card.kind === 'hold' || card.kind === 'duo') {
            card.held = card.who.every(isDown) ? card.held + dt : Math.max(0, card.held - dt * 2)
            if (card.held >= card.need) settle(card, true, 'Есть!')
            else if (card.left <= 0) settle(card, false, 'Не удержали!')
          } else if (card.left <= 0) settle(card, card.kind === 'none', card.kind === 'none' ? 'Выдержали!' : 'Опоздали!')
        }
        if (hp <= 0) io.win(0, `Корабль сломался, починили ${done}`)
        else if (io.T >= LIMIT) io.win(stars(), `Починили ${done}, поломок ${HP - hp}`)
      },
      draw(c) {
        field(c, flash < 0 ? '#8f2a36' : '#5a2530', () => {
          for (let k = 0; k < 9; k++) box(c, 20 + k * 178, 100, 150, 14, 7, '#ffffff14')
          const h = 150
          cards.forEach((card, k) => {
            const y = 380 + (k - (cards.length - 1) / 2) * (h + 16) - h / 2
            box(c, 250, y, 1100, h, 34, card.kind === 'none' ? '#ffd9d4' : PAPER, 8)
            const need = card.kind === 'tap' && card.need > 1 ? `  ${card.who[0].taps}/${card.need}` : ''
            txt(c, card.title + need, 800, y + 62, 64, { max: 1040, col: card.kind === 'none' ? RED : INK })
            box(c, 290, y + 110, 1020, 18, 9, '#0002')
            box(c, 290, y + 110, Math.max(18, 1020 * clamp(card.left / card.time, 0, 1)), 18, 9, card.left < 1.5 ? RED : GRN)
            if (card.held > 0) ring(c, 1290, y + 52, 30, card.held / card.need, GRN)
          })
          if (!cards.length) txt(c, 'Пока спокойно…', 800, 380, 60, { col: '#fff9' })
          const w = Math.min(190, 1560 / units.length)
          units.forEach((q, k) => {
            const x = 800 + (k - (units.length - 1) / 2) * w
            box(c, x - w * 0.46, 706, w * 0.92, 176, 22, isDown(q) ? '#fff' : HUES[k], 6)
            io.seat(c, q.id, x, 772, Math.min(46, w * 0.34))
            txt(c, q.name, x, 852, Math.min(28, w * 0.18), { max: w * 0.84 })
          })
          disc(c, 60, 160, 26, Math.floor(io.T * 3) % 2 && cards.length ? RED : '#7a3a44', 5)
          disc(c, 1540, 160, 26, Math.floor(io.T * 3) % 2 && cards.length ? RED : '#7a3a44', 5)
        })
      },
    }
  },
})
