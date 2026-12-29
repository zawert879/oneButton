import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, mixed, rnd } from '../../core/math'
import { snd, tune } from '../../core/sound'
import { INK, RED } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 100
const COLS = 6
const ROWS = 4
const WAVES = [5, 8, 11]
const LEFT = 250
const GAP = 220
const TOP = 235
const FLOOR = 135

const winX = col => LEFT + col * GAP
const winY = row => TOP + row * FLOOR

const flame = (c, x, y, r, t) => {
  for (const [col, k] of [
    ['#e8372f', 1],
    ['#ff8c1a', 0.7],
    ['#ffe23d', 0.4],
  ]) {
    const h = r * k * (1.5 + 0.2 * Math.sin(t * 9 + x))
    c.fillStyle = col
    c.beginPath()
    c.moveTo(x - r * k, y)
    c.quadraticCurveTo(x - r * k * 1.1, y - h * 0.7, x + Math.sin(t * 7 + x) * r * 0.2, y - h)
    c.quadraticCurveTo(x + r * k * 1.1, y - h * 0.7, x + r * k, y)
    c.closePath()
    c.fill()
  }
}

const drop = (c, x, y, d, t) => {
  c.lineCap = 'round'
  for (const [w, col] of [
    [26, '#5cc8ff'],
    [12, '#d9f3ff'],
  ]) {
    c.lineWidth = w
    c.strokeStyle = col
    c.beginPath()
    c.moveTo(x + d * 34, y)
    c.quadraticCurveTo(x + d * 90, y - 50 + Math.sin(t * 20) * 5, x + d * 160, y - 4)
    c.stroke()
  }
  c.lineCap = 'butt'
}

export const fireGame = crew({
  id: 'fire',
  cat: 'ride',
  name: 'Пожарные',
  key: 'Машина, лестница, брандспойт и насос',
  rule: 'Подгоните машину к окну, поднимите лестницу и лейте влево или вправо. Вода кончается, насос её возвращает. Три пожара подряд.',
  bg: '#ffd9a8',
  swap: 38,
  roles: () => [
    { id: 'truck', name: 'Машина', keys: ['← Едем', 'Едем →'] },
    { id: 'ladder', name: 'Лестница', keys: ['↑ Выше', '↓ Ниже'] },
    { id: 'hose', name: 'Брандспойт', keys: ['← Лей', 'Лей →'] },
    { id: 'pump', name: 'Насос', keys: ['Качай!'] },
  ],
  pic(c) {
    box(c, 90, 20, 190, 170, 6, '#c98a5e', 5)
    for (const [x, y] of [
      [130, 60],
      [235, 60],
      [130, 125],
      [235, 125],
    ])
      box(c, x - 24, y - 24, 48, 48, 6, '#3a3548', 4)
    flame(c, 235, 84, 20, 1)
    flame(c, 130, 148, 20, 2)
    line(c, 40, 170, 180, 70, 8, '#b9c2cf')
    box(c, 4, 136, 84, 40, 10, RED, 5)
    disc(c, 24, 174, 11, INK)
    disc(c, 68, 174, 11, INK)
  },
  make(io) {
    const cells = Array.from({ length: COLS * ROWS }, (_, k) => ({ col: k % COLS, row: Math.floor(k / COLS), heat: 0, hot: 0, burnt: false }))
    let x = 800
    let y = 560
    let water = 100
    let wave = -1
    let pauseLeft = 0.6
    const burnt = () => cells.filter(q => q.burnt).length
    const fires = () => cells.filter(q => q.heat > 0)
    const stars = () => (burnt() <= 1 ? 3 : burnt() <= 4 ? 2 : 1)
    const target = () => fires().sort((a, b) => Math.abs(winX(a.col) - x) + Math.abs(winY(a.row) - y) * 1.2 - a.heat * 90 - (Math.abs(winX(b.col) - x) + Math.abs(winY(b.row) - y) * 1.2 - b.heat * 90))[0]
    const aimed = d => fires().find(q => Math.abs(winX(q.col) - x - d * 130) < 80 && Math.abs(winY(q.row) - y) < 62)
    const start = () => {
      wave++
      mixed(cells.filter(q => !q.burnt))
        .slice(0, WAVES[wave])
        .forEach(q => {
          q.heat = rnd(0.4, 0.7)
          q.hot = 0
        })
      snd(700, 0.4, 'square', 0.06, 500)
    }
    return {
      press(id) {
        if (id !== 'pump') return
        water = Math.min(100, water + 4)
        snd(180 + water, 0.05, 'triangle', 0.05)
      },
      auto(id) {
        const q = target()
        if (id === 'pump') return [water < 96 && Math.floor(io.T * 5.5) % 2 === 0]
        if (!q) return 0
        if (id === 'truck') {
          const side = winX(q.col) > 1300 || (winX(q.col) > 380 && x < winX(q.col)) ? -1 : 1
          const d = winX(q.col) + side * 130 - x
          return Math.abs(d) < 24 ? 0 : d
        }
        if (id === 'ladder') return Math.abs(winY(q.row) - y) < 18 ? 0 : winY(q.row) - y
        return [Boolean(aimed(-1)) && water > 3, Boolean(aimed(1)) && water > 3]
      },
      hud: () => ({ left: LIMIT - io.T, text: `Пожар ${Math.max(1, wave + 1)} из ${WAVES.length}, горит окон: ${fires().length}`, stars: stars() }),
      update(dt) {
        x = clamp(x + io.axis('truck') * 340 * dt, 130, 1470)
        y = clamp(y + io.axis('ladder') * 260 * dt, 215, 660)
        water = Math.min(100, water + 5 * dt)
        for (const [key, d] of [
          [0, -1],
          [1, 1],
        ]) {
          if (!io.held('hose', key) || water <= 1) continue
          water = Math.max(0, water - 15 * dt)
          const q = aimed(d)
          if (!q) continue
          q.heat = near(q.heat, 0, 0.62 * dt)
          if (q.heat === 0) {
            q.hot = 0
            io.fx.burst(winX(q.col), winY(q.row), '#d9f3ff', 12)
            snd(620, 0.12, 'triangle', 0.09)
          }
        }
        for (const q of fires()) {
          q.heat = Math.min(1, q.heat + 0.05 * dt)
          if (q.heat < 1) continue
          q.hot += dt
          if (q.hot > 4 && Math.random() < dt * 0.14) {
            const next = cells.find(p => p.heat === 0 && !p.burnt && Math.abs(p.col - q.col) + Math.abs(p.row - q.row) === 1)
            if (next) next.heat = 0.2
          }
          if (q.hot > 15) {
            q.burnt = true
            q.heat = 0
            io.fx.pop(winX(q.col), winY(q.row), 'Сгорело', RED, 36)
            snd(130, 0.4, 'sawtooth', 0.1, 50)
          }
        }
        if (fires().length === 0) {
          pauseLeft -= dt
          if (pauseLeft <= 0) {
            if (wave >= WAVES.length - 1) {
              io.win(stars(), `Потушили за ${Math.round(io.T)} с, сгорело окон: ${burnt()}`)
              return
            }
            start()
            pauseLeft = 1.4
            if (wave > 0) tune()
          }
        }
        if (burnt() > 9) io.win(0, 'Дом сгорел')
        else if (io.T >= LIMIT) io.win(wave === WAVES.length - 1 && fires().length <= 3 ? 1 : 0, 'Не успели потушить')
      },
      draw(c) {
        field(c, '#ffd9a8', () => {
          box(c, 120, 130, 1360, 650, 14, '#c98a5e', 8)
          for (let k = 0; k < 13; k++) line(c, 126, 175 + k * 46, 1474, 175 + k * 46, 3, '#b87a50')
          for (const q of cells) {
            const wx = winX(q.col)
            const wy = winY(q.row)
            box(c, wx - 52, wy - 50, 104, 100, 10, q.burnt ? '#1d1a26' : q.heat > 0 ? '#5a2a20' : '#bfe8ff', 6)
            if (!q.burnt && q.heat === 0) {
              line(c, wx, wy - 46, wx, wy + 46, 5, INK)
              line(c, wx - 48, wy, wx + 48, wy, 5, INK)
            }
            if (q.heat > 0) flame(c, wx, wy + 44, 22 + q.heat * 26, io.T)
            if (q.hot > 8) txt(c, '!', wx + 40, wy - 44, 50, { col: RED, st: '#fff' })
          }
          c.fillStyle = '#6b6579'
          c.fillRect(0, 780, 1600, 120)
          for (const k of [-1, 1]) line(c, x + k * 20, 790, x + k * 16, y + 30, 9, '#e9ecf2')
          for (let k = y + 50; k < 780; k += 34) line(c, x - 19, k, x + 19, k, 6, '#b9c2cf')
          for (const [key, d] of [
            [0, -1],
            [1, 1],
          ]) {
            if (io.held('hose', key) && water > 1) drop(c, x, y - 4, d, io.T)
            else line(c, x + d * 20, y - 2, x + d * 46, y - 10, 14, '#4b465c')
          }
          box(c, x - 40, y + 2, 80, 40, 10, '#ffc81a', 5)
          io.seat(c, 'hose', x, y - 6, 34)
          box(c, x - 130, 770, 260, 76, 18, RED, 6)
          box(c, x + 50, 780, 66, 40, 10, '#bfe8ff', 4)
          io.seat(c, 'truck', x + 83, 798, 24)
          io.seat(c, 'ladder', x, 796, 26)
          io.seat(c, 'pump', x - 84, 796, 26)
          for (const k of [-80, 80]) {
            disc(c, x + k, 850, 27, INK)
            disc(c, x + k, 850, 11, '#b9c2cf')
          }
          box(c, 40, 130, 50, 330, 20, '#0004', 4)
          box(c, 45, 135 + 320 * (1 - water / 100), 40, Math.max(1, 3.2 * water), 14, water < 25 ? RED : '#5cc8ff')
          txt(c, 'Вода', 65, 488, 26, { st: '#fff' })
          if (water < 8) txt(c, 'Нет воды, качайте!', x, y - 80, 36, { col: RED, st: '#fff' })
        })
      },
    }
  },
})
