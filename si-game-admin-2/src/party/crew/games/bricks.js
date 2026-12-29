import { box, field, line, txt } from '../../core/draw'
import { mixed } from '../../core/math'
import { boom, snd } from '../../core/sound'
import { GRN, INK, PAPER, RED } from '../../core/theme'
import { crew, pairRoles, teamsFor } from '../kit'

const LIMIT = 85
const COLS = 8
const ROWS = 14
const CELL = 46
const SIDE = 130
const TOP = 120
const GOAL = 6
const REPEAT = 0.11
const HOLD = 0.22
const SHAPES = [
  { col: '#5cc8ff', cells: [[0, 1], [1, 1], [2, 1], [3, 1]], size: 4 },
  { col: '#ffc81a', cells: [[0, 0], [1, 0], [0, 1], [1, 1]], size: 2 },
  { col: '#9b5cff', cells: [[1, 0], [0, 1], [1, 1], [2, 1]], size: 3 },
  { col: '#ff8c1a', cells: [[2, 0], [0, 1], [1, 1], [2, 1]], size: 3 },
  { col: '#3b6cff', cells: [[0, 0], [0, 1], [1, 1], [2, 1]], size: 3 },
  { col: '#1fa34d', cells: [[1, 0], [2, 0], [0, 1], [1, 1]], size: 3 },
  { col: '#e8372f', cells: [[0, 0], [1, 0], [1, 1], [2, 1]], size: 3 },
]

const spun = (cells, size) => cells.map(([x, y]) => [size - 1 - y, x])

const brick = (c, x, y, s, col) => {
  box(c, x + 2, y + 2, s - 4, s - 4, s * 0.18, col, s * 0.08)
  box(c, x + s * 0.18, y + s * 0.16, s * 0.4, s * 0.13, s * 0.06, '#fff8')
}

export const bricksGame = crew({
  id: 'bricks',
  cat: 'thing',
  name: 'Кирпичики',
  key: 'Один двигает, другой крутит и роняет',
  rule: 'Собирайте полные ряды. Один игрок двигает фигуру, второй крутит её и решает, когда уронить. Переполнили стакан: он обнулится.',
  bg: '#cfd4f5',
  roles: (n, b) =>
    pairRoles(
      b,
      k => ({ id: `move${k}`, name: 'Двигает', keys: ['← Влево', 'Вправо →'] }),
      k => ({ id: `spin${k}`, name: 'Крутит', keys: ['Крути', 'Роняй'] }),
    ),
  pic(c) {
    box(c, 70, 6, 180, 168, 10, PAPER, 6)
    const s = 28
    for (const [x, y, col] of [
      [0, 4, '#5cc8ff'],
      [1, 4, '#5cc8ff'],
      [2, 4, '#5cc8ff'],
      [4, 4, '#e8372f'],
      [5, 4, '#e8372f'],
      [0, 3, '#ffc81a'],
      [1, 3, '#ffc81a'],
      [5, 3, '#1fa34d'],
      [2, 1, '#9b5cff'],
      [3, 1, '#9b5cff'],
      [4, 1, '#9b5cff'],
      [3, 2, '#9b5cff'],
    ])
      brick(c, 76 + x * s, 28 + y * s, s, col)
  },
  make(io) {
    const count = teamsFor(io.b)
    const goal = GOAL * count
    const wide = COLS * CELL
    const gap = (1560 - count * (wide + SIDE)) / (count + 1)
    let lines = 0
    let bangs = 0
    const wells = Array.from({ length: count }, (_, k) => ({ k, left: 28 + gap + k * (wide + SIDE + gap), grid: Array.from({ length: ROWS }, () => Array(COLS).fill('')), bag: [], piece: null, next: null, tick: 0, slide: 0, plan: null, flash: 0 }))
    const draw1 = w => {
      if (!w.bag.length) w.bag = mixed(SHAPES)
      return w.bag.pop()
    }
    const fits = (w, cells, x, y) => cells.every(([cx, cy]) => x + cx >= 0 && x + cx < COLS && y + cy < ROWS && (y + cy < 0 || !w.grid[y + cy][x + cx]))
    const fallY = (w, cells, x, y) => {
      let to = y
      while (fits(w, cells, x, to + 1)) to++
      return to
    }
    const score = (w, cells, x, y) => {
      const grid = w.grid.map(row => [...row])
      for (const [cx, cy] of cells) {
        if (y + cy < 0) return 9e9
        grid[y + cy][x + cx] = '#'
      }
      const kept = grid.filter(row => row.some(q => !q))
      const full = ROWS - kept.length
      let holes = 0
      let rough = 0
      let tall = 0
      let was = null
      for (let q = 0; q < COLS; q++) {
        const first = kept.findIndex(row => row[q])
        const h = first < 0 ? 0 : kept.length - first
        if (first >= 0) for (let r = first; r < kept.length; r++) if (!kept[r][q]) holes++
        if (was != null) rough += Math.abs(was - h)
        was = h
        tall += h
      }
      return holes * 7 + rough * 1.1 + tall * 0.6 - full * 9
    }
    const planFor = w => {
      let best = null
      let { cells } = w.piece
      for (let turns = 0; turns < 4; turns++) {
        for (let x = -2; x < COLS; x++) {
          if (!fits(w, cells, x, w.piece.y)) continue
          const value = score(w, cells, x, fallY(w, cells, x, w.piece.y)) + turns * 0.01
          if (!best || value < best.value) best = { value, x, cells }
        }
        cells = spun(cells, w.piece.size)
      }
      return best
    }
    const deal = w => {
      const shape = w.next ?? draw1(w)
      w.next = draw1(w)
      w.piece = { ...shape, x: Math.floor((COLS - shape.size) / 2), y: -1 }
      w.plan = null
      if (fits(w, w.piece.cells, w.piece.x, 0)) return
      w.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(''))
      bangs++
      io.fx.pop(w.left + wide / 2, 460, 'Переполнили!', RED, 54)
      boom()
    }
    const land = w => {
      for (const [x, y] of w.piece.cells) if (w.piece.y + y >= 0) w.grid[w.piece.y + y][w.piece.x + x] = w.piece.col
      const kept = w.grid.filter(row => row.some(q => !q))
      const full = ROWS - kept.length
      if (full) {
        lines += full
        w.flash = 0.3
        w.grid = [...Array.from({ length: full }, () => Array(COLS).fill('')), ...kept]
        io.fx.pop(w.left + wide / 2, 500, full > 1 ? `Сразу ${full}!` : 'Ряд!', GRN, 50 + full * 8)
        io.fx.burst(w.left + wide / 2, 700, '#ffd21f', 10 + full * 8)
        snd(520 + full * 90, 0.2, 'triangle', 0.13, 900)
      } else snd(150, 0.06, 'square', 0.05)
      deal(w)
    }
    const move = (w, d) => {
      if (!fits(w, w.piece.cells, w.piece.x + d, w.piece.y)) return
      w.piece.x += d
      snd(300, 0.03, 'square', 0.03)
    }
    const spin = w => {
      const cells = spun(w.piece.cells, w.piece.size)
      const kick = [0, -1, 1, -2, 2].find(d => fits(w, cells, w.piece.x + d, w.piece.y))
      if (kick == null) return
      w.piece.cells = cells
      w.piece.x += kick
      snd(440, 0.05, 'triangle', 0.06)
    }
    const same = (a, b) => {
      const key = cells => cells.map(q => q.join()).sort().join(';')
      return key(a) === key(b)
    }
    wells.forEach(deal)
    const stars = () => (io.T < 60 && bangs <= 1 ? 3 : 2)
    return {
      press(id, key) {
        const w = wells[Number(id.at(-1))]
        if (id.startsWith('move')) {
          move(w, key ? 1 : -1)
          w.slide = HOLD
        } else if (key === 0) spin(w)
        else {
          w.piece.y = fallY(w, w.piece.cells, w.piece.x, w.piece.y)
          land(w)
        }
      },
      auto(id) {
        const w = wells[Number(id.at(-1))]
        w.plan ??= planFor(w)
        if (!w.plan) return 0
        const beat = Math.floor(io.T * 4) % 2 === 0
        const isTurned = same(w.piece.cells, w.plan.cells)
        if (id.startsWith('move')) return isTurned && beat ? w.plan.x - w.piece.x : 0
        return [!isTurned && beat, isTurned && w.piece.x === w.plan.x && w.piece.y > 1 && beat]
      },
      hud: () => ({ left: LIMIT - io.T, text: `Ряды: ${Math.min(lines, goal)} из ${goal}`, stars: stars() }),
      update(dt) {
        for (const w of wells) {
          w.flash -= dt
          const d = io.axis(`move${w.k}`)
          if (d) {
            w.slide -= dt
            if (w.slide <= 0) {
              w.slide = REPEAT
              move(w, d)
            }
          }
          w.tick += dt
          if (w.tick < Math.max(0.26, 0.55 - io.T * 0.004)) continue
          w.tick = 0
          if (fits(w, w.piece.cells, w.piece.x, w.piece.y + 1)) w.piece.y++
          else land(w)
        }
        if (lines >= goal) io.win(stars(), `Все ряды собраны за ${Math.round(io.T)} с`)
        else if (io.T >= LIMIT) io.win(lines >= goal * 0.75 ? 2 : lines >= goal * 0.4 ? 1 : 0, `Собрали рядов: ${lines} из ${goal}`)
      },
      draw(c) {
        field(c, '#cfd4f5', () => {
          for (const w of wells) {
            const { left } = w
            box(c, left - 10, TOP - 10, wide + 20, ROWS * CELL + 20, 18, w.flash > 0 ? '#fff6c9' : PAPER, 8)
            for (let x = 1; x < COLS; x++) line(c, left + x * CELL, TOP, left + x * CELL, TOP + ROWS * CELL, 2, '#ece8dc')
            w.grid.forEach((row, y) => row.forEach((col, x) => col && brick(c, left + x * CELL, TOP + y * CELL, CELL, col)))
            const low = fallY(w, w.piece.cells, w.piece.x, w.piece.y)
            for (const [x, y] of w.piece.cells) {
              if (low + y >= 0) box(c, left + (w.piece.x + x) * CELL + 6, TOP + (low + y) * CELL + 6, CELL - 12, CELL - 12, 8, '#0001')
            }
            for (const [x, y] of w.piece.cells) if (w.piece.y + y >= 0) brick(c, left + (w.piece.x + x) * CELL, TOP + (w.piece.y + y) * CELL, CELL, w.piece.col)
            const side = left + wide + 70
            box(c, side - 50, TOP, 100, 100, 16, PAPER, 5)
            for (const [x, y] of w.next.cells) brick(c, side - 48 + x * 24 + (4 - w.next.size) * 12, TOP + 24 + y * 24, 24, w.next.col)
            io.seat(c, `move${w.k}`, side, TOP + 210, 38)
            txt(c, 'Двигает', side, TOP + 272, 22, { thin: 1 })
            io.seat(c, `spin${w.k}`, side, TOP + 360, 38)
            txt(c, 'Крутит', side, TOP + 422, 22, { thin: 1 })
          }
          line(c, 0, 893, 1600, 893, 4, INK)
        })
      },
    }
  },
})
