import { box, disc, field, line, txt } from '../../core/draw'
import { clamp } from '../../core/math'
import { snd } from '../../core/sound'
import { INK, RED } from '../../core/theme'
import { crew, pairRoles, teamsFor } from '../kit'

const LIMIT = 90
const FINISH = 11500
const SPACING = 1150
const FIRST = 1300
const COATS = ['#b9722e', '#8d879c', '#e0b27a']
const AIR = 0.56

const legs = (c, x, y, step, isIn) => {
  for (const k of [0, 1]) {
    const swing = isIn ? 14 : Math.sin(step + k * Math.PI) * 20
    line(c, x + k * 16 - 8, y, x + k * 16 - 8 + swing, y + 48 - (isIn ? 16 : 0), 13, INK)
    line(c, x + k * 16 - 8, y, x + k * 16 - 8 + swing, y + 46 - (isIn ? 16 : 0), 8, k ? '#4b465c' : '#77738a')
  }
}

const steed = (c, x, y, coat, o) => {
  const { front = 0, back = 0, stepF = 0, stepB = 0, stretch = 0, down = false } = o
  c.save()
  c.translate(x, y)
  if (down) {
    c.translate(0, 26)
    c.rotate(0.16)
  }
  const len = 62 + stretch * 0.5
  legs(c, -len, 26 - back, stepB, back > 4)
  legs(c, len, 26 - front, stepF, front > 4)
  c.fillStyle = coat
  c.strokeStyle = INK
  c.lineWidth = 6
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(-len - 34, -30 - back)
  c.lineTo(len + 30, -30 - front)
  c.lineTo(len + 30, 34 - front)
  c.lineTo(-len - 34, 34 - back)
  c.closePath()
  c.fill()
  c.stroke()
  line(c, 0, -30 - (front + back) / 2, 0, 34 - (front + back) / 2, 4, '#0003')
  line(c, -len - 32, -18 - back, -len - 62, 14 - back, 14, INK)
  c.fillStyle = coat
  c.beginPath()
  c.moveTo(len + 2, -24 - front)
  c.lineTo(len + 34, -84 - front)
  c.lineTo(len + 92, -62 - front)
  c.lineTo(len + 88, -40 - front)
  c.lineTo(len + 44, -34 - front)
  c.lineTo(len + 34, 0 - front)
  c.closePath()
  c.fill()
  c.stroke()
  disc(c, len + 52, -62 - front, 5, INK)
  line(c, len + 30, -86 - front, len + 8, -34 - front, 12, INK)
  o.draw?.(len, front, back)
  c.restore()
}

export const horseGame = crew({
  id: 'horse',
  cat: 'body',
  name: 'Конь',
  key: 'Один передние ноги, другой задние',
  rule: 'Жми левую и правую по очереди, ноги побегут. Две сразу: прыжок. Перед барьером прыгают передние, потом задние. Не растяните коня!',
  bg: '#b7e27a',
  roles: (n, b) =>
    pairRoles(
      b,
      k => ({ id: `front${k}`, name: 'Передние ноги', keys: ['Передняя левая', 'Передняя правая'] }),
      k => ({ id: `back${k}`, name: 'Задние ноги', keys: ['Задняя левая', 'Задняя правая'] }),
    ),
  pic(c) {
    c.fillStyle = '#d8b27a'
    c.fillRect(0, 130, 320, 50)
    c.save()
    c.scale(0.9, 0.9)
    steed(c, 140, 106, COATS[0], { front: 22, stepB: 1 })
    box(c, 262, 128, 12, 50, 3, RED, 4)
    box(c, 244, 118, 48, 14, 3, '#fff', 4)
    c.restore()
  },
  make(io) {
    const count = teamsFor(io.b)
    const height = 760 / count
    const half = () => ({ v: 0, last: -1, at: [-9, -9], air: 0, step: 0, z: 0 })
    const steeds = Array.from({ length: count }, (_, k) => ({ k, pos: 0, gap: 0, down: 0, falls: 0, front: half(), back: half(), end: 0 }))
    const partOf = id => {
      const isFront = id.startsWith('front')
      const steedOf = steeds[Number(id.at(-1))]
      return { h: steedOf, part: isFront ? steedOf.front : steedOf.back, shift: isFront ? 70 : -70 }
    }
    const hurdleAfter = d => FIRST + Math.max(0, Math.ceil((d - FIRST) / SPACING)) * SPACING
    const fall = (h, text) => {
      h.down = 1.3
      h.falls++
      h.gap = 0
      for (const part of [h.front, h.back]) Object.assign(part, { v: 0, air: 0, z: 0 })
      io.fx.pop(480, 110 + height * (h.k + 0.4), text, RED, 44)
      snd(150, 0.35, 'sawtooth', 0.1, 60)
    }
    const speed = h => (h.front.v + h.back.v) / 2
    return {
      press(id, key) {
        const { h, part } = partOf(id)
        if (h.down > 0 || h.end) return
        part.at[key] = io.T
        if (Math.abs(part.at[0] - part.at[1]) < 0.09) {
          if (part.air <= 0) {
            part.air = AIR
            snd(420, 0.12, 'triangle', 0.08, 700)
          }
          return
        }
        if (part.air > 0) return
        part.v += part.last === key ? 14 : 66
        part.last = key
        snd(key ? 210 : 170, 0.04, 'square', 0.03)
      },
      auto(id) {
        const { h, part, shift } = partOf(id)
        const next = hurdleAfter(h.pos + shift - 10)
        const eta = (next - h.pos - shift) / Math.max(60, speed(h))
        if (next < FINISH && part.air <= 0) {
          if (eta < 0.3) return [true, true]
          if (eta < 0.5) return [false, false]
        }
        if (h.gap * Math.sign(shift) > 34) return [false, false]
        const beat = Math.floor(io.T / 0.18) % 2
        return [beat === 0, beat === 1]
      },
      hud: () => ({ left: LIMIT - io.T, text: count > 1 ? 'Дойти должны все кони' : 'Скачки', stars: io.T < 52 ? 3 : io.T < 68 ? 2 : 1 }),
      update(dt) {
        for (const h of steeds) {
          if (h.end) continue
          h.down -= dt
          if (h.down > 0) continue
          for (const part of [h.front, h.back]) {
            part.air = Math.max(0, part.air - dt)
            part.z = part.air > 0 ? Math.sin((part.air / AIR) * Math.PI) * 62 : 0
            if (part.air <= 0) part.v *= Math.exp(-1.1 * dt)
          }
          const pull = h.gap * 2.4
          h.front.v = clamp(h.front.v - pull * dt, 0, 420)
          h.back.v = clamp(h.back.v + pull * dt, 0, 420)
          h.gap += (h.front.v - h.back.v) * dt
          const v = speed(h)
          h.front.step += h.front.v * dt * 0.045
          h.back.step += h.back.v * dt * 0.045
          const was = h.pos
          h.pos += v * dt
          if (Math.abs(h.gap) > 95) {
            fall(h, h.gap > 0 ? 'Задние отстали!' : 'Задние обогнали!')
            continue
          }
          for (const [part, shift] of [
            [h.front, 70],
            [h.back, -70],
          ]) {
            const next = hurdleAfter(was + shift)
            if (next < FINISH && next <= h.pos + shift && part.z < 20) {
              h.pos = next + 80
              fall(h, 'Барьер!')
              break
            }
          }
          if (h.pos >= FINISH) {
            h.end = io.T
            io.fx.burst(520, 110 + height * (h.k + 0.5), '#ffd21f', 24)
          }
        }
        const last = Math.max(...steeds.map(h => h.end))
        const falls = steeds.reduce((sum, h) => sum + h.falls, 0)
        if (steeds.every(h => h.end)) io.win(last < 52 ? 3 : last < 68 ? 2 : 1, `Доскакали за ${Math.round(last)} с, падений ${falls}`)
        else if (io.T >= LIMIT) io.win(steeds.every(h => h.pos > FINISH * 0.8) ? 1 : 0, 'Не доскакали')
      },
      draw(c) {
        field(c, '#b7e27a', () => {
          const scale = count > 2 ? 0.78 : count > 1 ? 0.95 : 1.25
          for (const h of steeds) {
            const top = 110 + height * h.k
            const y = top + height - 26
            c.fillStyle = h.k % 2 ? '#a8d66a' : '#b7e27a'
            c.fillRect(0, top, 1600, height)
            c.fillStyle = '#d8b27a'
            c.fillRect(0, y - 26, 1600, 52)
            const at = d => 420 + (d - h.pos) * scale
            for (let k = Math.floor((h.pos - 500) / 300); at(k * 300) < 1700; k++) line(c, at(k * 300), y + 12, at(k * 300) + 60, y + 12, 6, '#c49a62')
            for (let d = hurdleAfter(h.pos - 500); at(d) < 1700 && d < FINISH; d += SPACING) {
              box(c, at(d) - 7, y - 50, 14, 60, 4, RED, 4)
              box(c, at(d) - 30, y - 58, 60, 16, 4, '#fff', 4)
            }
            if (at(FINISH) < 1700)
              for (let k = 0; k < 8; k++) {
                c.fillStyle = k % 2 ? INK : '#fff'
                c.fillRect(at(FINISH), top + (k * height) / 8, 26, height / 8)
              }
            c.save()
            c.translate(420, y - 72 * scale)
            c.scale(scale, scale)
            steed(c, 0, 0, COATS[h.k], {
              front: h.front.z,
              back: h.back.z,
              stepF: h.front.step,
              stepB: h.back.step,
              stretch: h.gap,
              down: h.down > 0,
              draw(len, front, back) {
                io.seat(c, `front${h.k}`, len - 14, -56 - front, 28)
                io.seat(c, `back${h.k}`, -len + 6, -56 - back, 28)
              },
            })
            c.restore()
            if (Math.abs(h.gap) > 55) txt(c, h.gap > 0 ? 'Задние, быстрее!' : 'Передние, быстрее!', 420, top + 40, 30, { col: RED, st: '#fff' })
            c.fillStyle = '#fff9'
            c.fillRect(900, top + 14, 640, 12)
            c.fillStyle = COATS[h.k]
            c.fillRect(900, top + 14, 640 * Math.min(1, h.pos / FINISH), 12)
            disc(c, 900 + 640 * Math.min(1, h.pos / FINISH), top + 20, 13, COATS[h.k], 4)
          }
        })
      },
    }
  },
})
