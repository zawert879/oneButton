import { box, disc, field, line, txt } from '../../core/draw'
import { clamp, rnd } from '../../core/math'
import { snd } from '../../core/sound'
import { GRN, INK, PAPER, PI, RED } from '../../core/theme'
import { crew, near } from '../kit'

const LIMIT = 90
const GROUND = 800
const STRIP = 15600
const STRIP_END = 19400
const RINGS = 13
const RING_R = 96

const jet = (c, x, y, a, isGear, isFlaps, draw) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  if (isGear)
    for (const k of [-30, 62]) {
      line(c, k, 26, k, 54, 7, INK)
      disc(c, k, 58, 11, INK)
    }
  c.fillStyle = '#e8372f'
  c.strokeStyle = INK
  c.lineWidth = 6
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(-96, -10)
  c.lineTo(-128, -74)
  c.lineTo(-92, -74)
  c.lineTo(-46, -20)
  c.closePath()
  c.fill()
  c.stroke()
  box(c, -116, -32, 236, 62, 31, PAPER, 6)
  disc(c, 82, -8, 21, '#bfe8ff', 5)
  for (const k of [-60, -25]) disc(c, k, -8, 12, '#bfe8ff', 4)
  c.save()
  c.translate(0, 10)
  c.rotate(isFlaps ? 0.35 : 0)
  box(c, -70, -8, 92, 18, 9, '#ff8c1a', 5)
  c.restore()
  draw?.()
  c.restore()
}

const cloud = (c, x, y, r, col) => {
  for (const [a, b, q] of [
    [-1, 0.2, 0.7],
    [0, -0.2, 1],
    [1, 0.15, 0.75],
    [0.2, 0.35, 0.8],
  ])
    disc(c, x + a * r, y + b * r, q * r, col)
}

export const planeGame = crew({
  id: 'plane',
  cat: 'ride',
  name: 'Посадка',
  key: 'Один ведёт нос самолёта, другой моторы',
  rule: 'Пролетите сквозь кольца и сядьте на полосу. Перед касанием нужны шасси и медленное снижение, а ветер мешает.',
  bg: '#7ec8f2',
  swap: 26,
  roles: () => [
    { id: 'nose', name: 'Штурвал', keys: ['↑ Нос вверх', '↓ Нос вниз'] },
    { id: 'power', name: 'Моторы', keys: ['Тише', 'Газу!'] },
    { id: 'gear', name: 'Шасси и закрылки', keys: ['Шасси', 'Закрылки'], extra: true },
  ],
  pic(c) {
    cloud(c, 60, 50, 24, '#fff')
    cloud(c, 270, 120, 26, '#fff')
    c.save()
    c.scale(0.9, 0.9)
    jet(c, 170, 110, -0.12, false, false)
    c.restore()
  },
  make(io) {
    const rings = Array.from({ length: RINGS }, (_, k) => ({ x: 1700 + k * 1040, y: 440 + 190 * Math.sin(k * 0.9 + rnd(-0.3, 0.3)) + k * 6, got: null }))
    const clouds = Array.from({ length: 22 }, (_, k) => ({ x: k * 420 + rnd(-100, 100), y: rnd(140, 560), r: rnd(40, 80) }))
    let x = 0
    let y = 330
    let v = 300
    let pitch = 0
    let power = 0.55
    let isGear = false
    let isFlaps = false
    let gust = 0
    let gustLeft = 3
    let rolling = null
    let flashLeft = 0
    const got = () => rings.filter(q => q.got).length
    const flaws = () => (rings.filter(q => q.got === false).length > 3 ? 1 : 0) + (rolling?.hard ? 1 : 0) + (rolling && !isGear ? 1 : 0)
    const vertical = () => v * Math.sin(pitch) * 1.05 + Math.max(0, (isFlaps ? 170 : 230) - v) * 1.6 + gust
    return {
      press(id, key) {
        if (id !== 'gear' || rolling) return
        if (key === 0) isGear = !isGear
        else isFlaps = !isFlaps
        snd(key ? 420 : 260, 0.2, 'square', 0.06, key ? 300 : 180)
      },
      auto(id) {
        const ring = rings.find(q => q.x > x + 30)
        if (id === 'nose') {
          const far = ring ? ring.x - x : 1
          const speed = ring ? ((ring.y - y) / Math.max(200, far)) * v * 1.25 : x < STRIP + 200 ? clamp((610 - y) * 0.8, -160, 160) : clamp((GROUND - 40 - y) * 0.45 + 40, 60, 150)
          const want = Math.asin(clamp((speed - gust) / Math.max(150, v), -0.55, 0.55))
          return Math.abs(want - pitch) < 0.03 ? 0 : want - pitch
        }
        if (id === 'power') {
          const top = ring ? 340 : 250
          return Math.abs(v - top) < 12 ? 0 : top - v
        }
        return [!isGear && x > STRIP - 2200, !isFlaps && x > STRIP - 1800]
      },
      hud: () => ({
        left: LIMIT - io.T,
        text: x < STRIP - 1500 ? `Кольца: ${got()} из ${RINGS}` : isGear ? 'Садимся' : 'Выпустите шасси!',
        stars: Math.max(1, 3 - flaws()),
      }),
      update(dt) {
        flashLeft -= dt
        gustLeft -= dt
        if (gustLeft <= 0) {
          gustLeft = rnd(1.6, 3)
          gust = Math.abs(gust) > 1 ? 0 : (Math.random() < 0.5 ? -1 : 1) * rnd(50, 105)
          if (gust) flashLeft = 0.18
        }
        if (rolling) {
          v = Math.max(0, v - 190 * dt)
          x += v * dt
          rolling.t += dt
          if (rolling.t > 1.7) {
            const lost = flaws()
            io.win(Math.max(1, 3 - lost), lost ? `Сели, но с помаркой. Колец ${got()}` : `Идеальная посадка! Колец ${got()}`)
          }
          return
        }
        pitch = clamp(pitch + io.axis('nose') * 0.95 * dt, -0.6, 0.6)
        power = clamp(power + io.axis('power') * 0.55 * dt, 0, 1)
        const top = (130 + power * 380) * (isGear ? 0.93 : 1) * (isFlaps ? 0.88 : 1) + Math.sin(pitch) * 150
        v = near(v, top, 150 * dt)
        const fall = vertical()
        y = Math.max(150, y + fall * dt)
        x += v * Math.cos(pitch) * dt
        for (const ring of rings) {
          if (ring.got !== null || ring.x > x) continue
          ring.got = Math.abs(ring.y - y) < RING_R - 6
          if (ring.got) {
            io.fx.pop(420, y - 90, 'Есть!', GRN, 46)
            snd(700 + got() * 40, 0.12, 'triangle', 0.09)
          }
        }
        const feet = isGear ? 66 : 30
        if (y + feet >= GROUND) {
          y = GROUND - feet
          if (x < STRIP || x > STRIP_END) {
            io.fx.burst(420, y, RED, 30, 460)
            io.win(0, x < STRIP ? 'Сели мимо полосы' : 'Проскочили полосу')
            return
          }
          rolling = { t: 0, hard: fall > 215 }
          pitch = 0
          io.fx.burst(420, GROUND, '#fff', 14)
          snd(120, 0.4, 'sawtooth', 0.12, 50)
        } else if (x > STRIP_END + 300) io.win(0, 'Проскочили полосу')
        else if (io.T >= LIMIT) io.win(0, 'Топливо закончилось')
      },
      draw(c) {
        field(c, '#7ec8f2', () => {
          c.fillStyle = flashLeft > 0 ? '#eaf6ff' : '#7ec8f2'
          c.fillRect(0, 0, 1600, 900)
          const at = q => q - x + 420
          for (const q of clouds) cloud(c, ((((q.x - x * 0.4) % 1900) + 1900) % 1900) - 150, q.y, q.r, '#ffffffb0')
          c.fillStyle = '#7cc65a'
          c.fillRect(0, GROUND, 1600, 100)
          for (let k = Math.floor((x - 500) / 260); k * 260 < x + 1300; k++) disc(c, at(k * 260 + 90), GROUND + 4, 26 + (Math.abs(k) % 3) * 10, '#4fa645')
          c.fillStyle = '#55506a'
          c.fillRect(at(STRIP), GROUND - 4, STRIP_END - STRIP, 60)
          for (let k = STRIP + 80; k < STRIP_END; k += 200) {
            c.fillStyle = '#fff'
            c.fillRect(at(k), GROUND + 20, 100, 10)
          }
          for (const q of rings) {
            if (at(q.x) < -200 || at(q.x) > 1800) continue
            c.lineWidth = 18
            c.strokeStyle = q.got === null ? '#ffc81a' : q.got ? GRN : '#e8291c88'
            c.beginPath()
            c.ellipse(at(q.x), q.y, 34, RING_R, 0, PI / 2, PI * 1.5)
            c.stroke()
          }
          jet(c, 420, y, pitch, isGear, isFlaps, () => {
            io.seat(c, 'nose', 82, -10, 18)
            io.seat(c, 'power', 30, -10, 18)
          })
          for (const q of rings) {
            if (at(q.x) < -200 || at(q.x) > 1800) continue
            c.lineWidth = 18
            c.strokeStyle = q.got === null ? '#ffde6b' : q.got ? '#7fe0a0' : '#e8291c88'
            c.beginPath()
            c.ellipse(at(q.x), q.y, 34, RING_R, 0, -PI / 2, PI / 2)
            c.stroke()
          }
          if (gust && !rolling) {
            txt(c, gust > 0 ? 'Ветер вниз' : 'Ветер вверх', 420, y - 130, 32, { col: RED, st: '#fff' })
            for (const k of [-70, 0, 70]) line(c, 420 + k, y + (gust > 0 ? -100 : 110), 420 + k, y + (gust > 0 ? -70 : 80), 8, '#fff')
          }
          box(c, 1290, 700, 270, 150, 24, PAPER, 5)
          txt(c, `Скорость ${Math.round(v)}`, 1425, 732, 26)
          box(c, 1320, 752, 210, 20, 10, '#1d1a2622')
          box(c, 1320, 752, clamp(((v - 100) / 420) * 210, 8, 210), 20, 10, v < 220 ? RED : GRN)
          const fall = rolling ? 0 : vertical()
          txt(c, fall > 215 ? 'Падаем быстро!' : fall < -30 ? 'Набираем' : 'Снижение в норме', 1425, 800, 22, { thin: 1, col: fall > 215 ? RED : INK })
          txt(c, isGear ? 'Шасси выпущены' : 'Шасси убраны', 1425, 828, 20, { thin: 1 })
        })
      },
    }
  },
})
