import { box, disc, face, line, rr, txt } from './draw'
import { INK, PAPER, PI, RED, TAU } from './theme'

export const wing = (c, x, y, r, p, f, o = {}) => {
  c.save()
  c.translate(x, y)
  if (o.a) c.globalAlpha = o.a
  c.fillStyle = '#fff'
  c.strokeStyle = INK
  c.lineWidth = Math.max(2, r * 0.09)
  for (const k of [-1, 1]) {
    c.save()
    c.translate(k * r * 0.75, r * 0.1)
    c.rotate(k * (0.25 - f * 0.55))
    c.beginPath()
    c.ellipse(k * r * 0.5, 0, r * 0.62, r * 0.3, 0, 0, TAU)
    c.fill()
    c.stroke()
    c.restore()
  }
  c.restore()
  face(c, x, y, r, p, o)
}

export const bomb = (c, x, y, r, q) => {
  c.save()
  c.translate(x, y)
  c.strokeStyle = '#8b5a2b'
  c.lineWidth = r * 0.16
  c.beginPath()
  c.moveTo(r * 0.5, -r * 0.8)
  c.quadraticCurveTo(r * 0.8, -r * 1.4, r * 1.15, -r * 1.15)
  c.stroke()
  c.fillStyle = '#ffe23d'
  c.beginPath()
  c.arc(r * 1.15, -r * 1.15, r * (0.16 + 0.2 * q), 0, TAU)
  c.fill()
  c.fillStyle = `rgb(${Math.round(40 + q * 200)},${Math.round(36 + q * 4)},${Math.round(50 - q * 20)})`
  c.strokeStyle = '#fff'
  c.lineWidth = r * 0.12
  c.beginPath()
  c.arc(0, 0, r, 0, TAU)
  c.stroke()
  c.fill()
  c.fillStyle = '#fff8'
  c.beginPath()
  c.ellipse(-r * 0.4, -r * 0.42, r * 0.2, r * 0.12, -0.7, 0, TAU)
  c.fill()
  c.restore()
}

export const duck = (c, x, y, r, d, col, f = 0) => {
  c.save()
  c.translate(x, y)
  c.scale(d, 1)
  c.strokeStyle = INK
  c.lineWidth = r * 0.12
  c.lineJoin = 'round'
  c.fillStyle = '#ff8c1a'
  c.beginPath()
  c.moveTo(r * 1.05, -r * 0.62)
  c.lineTo(r * 1.6, -r * 0.45)
  c.lineTo(r * 1.05, -r * 0.25)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = col
  c.beginPath()
  c.moveTo(-r * 0.8, 0)
  c.lineTo(-r * 1.35, -r * 0.5)
  c.lineTo(-r * 0.5, -r * 0.4)
  c.closePath()
  c.fill()
  c.stroke()
  c.beginPath()
  c.ellipse(0, 0, r, r * 0.62, 0, 0, TAU)
  c.fill()
  c.stroke()
  c.beginPath()
  c.arc(r * 0.72, -r * 0.5, r * 0.42, 0, TAU)
  c.fill()
  c.stroke()
  c.beginPath()
  c.ellipse(-r * 0.15, -r * 0.1, r * 0.5, r * (0.2 + 0.18 * Math.abs(Math.sin(f))), -0.25, 0, TAU)
  c.fill()
  c.stroke()
  c.fillStyle = INK
  c.beginPath()
  c.arc(r * 0.84, -r * 0.58, r * 0.09, 0, TAU)
  c.fill()
  c.restore()
}

export const gun = (c, x, y, r, p, a, o = {}) => {
  c.save()
  c.translate(x, y - r * 0.3)
  c.rotate(a)
  c.fillStyle = '#4b465c'
  c.strokeStyle = INK
  c.lineWidth = Math.max(3, r * 0.09)
  rr(c, 0, -r * 0.3, r * 1.75, r * 0.6, r * 0.14)
  c.fill()
  c.stroke()
  c.restore()
  face(c, x, y, r, p, { ...o, lx: Math.cos(a), ly: Math.sin(a) })
}

export const drum = (c, x, y, r, h) => {
  c.save()
  c.translate(x, y + (h ? r * 0.05 : 0))
  c.strokeStyle = INK
  c.lineWidth = r * 0.07
  c.fillStyle = RED
  c.beginPath()
  c.moveTo(-r, 0)
  c.lineTo(-r * 0.9, r * 0.8)
  c.quadraticCurveTo(0, r * 1.12, r * 0.9, r * 0.8)
  c.lineTo(r, 0)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = h ? '#ffe23d' : PAPER
  c.beginPath()
  c.ellipse(0, 0, r, r * 0.36, 0, 0, TAU)
  c.fill()
  c.stroke()
  c.restore()
}

export const mole = (c, x, y, r) => {
  c.save()
  c.translate(x, y)
  c.lineWidth = r * 0.09
  c.strokeStyle = INK
  c.fillStyle = '#8b5a3c'
  c.beginPath()
  c.ellipse(0, 0, r * 0.8, r, 0, 0, TAU)
  c.fill()
  c.stroke()
  disc(c, -r * 0.28, -r * 0.3, r * 0.1, INK)
  disc(c, r * 0.28, -r * 0.3, r * 0.1, INK)
  c.fillStyle = '#ff9fb8'
  c.beginPath()
  c.ellipse(0, -r * 0.05, r * 0.22, r * 0.15, 0, 0, TAU)
  c.fill()
  c.stroke()
  c.fillStyle = '#fff'
  c.fillRect(-r * 0.12, r * 0.12, r * 0.24, r * 0.22)
  c.restore()
}

export const bunny = (c, x, y, r) => {
  c.save()
  c.translate(x, y)
  c.lineWidth = r * 0.09
  c.strokeStyle = INK
  for (const k of [-1, 1]) {
    c.fillStyle = '#fff'
    c.beginPath()
    c.ellipse(k * r * 0.32, -r * 1.05, r * 0.19, r * 0.6, k * 0.15, 0, TAU)
    c.fill()
    c.stroke()
    c.fillStyle = '#ffb3d1'
    c.beginPath()
    c.ellipse(k * r * 0.32, -r * 1.05, r * 0.08, r * 0.4, k * 0.15, 0, TAU)
    c.fill()
  }
  c.fillStyle = '#fff'
  c.beginPath()
  c.ellipse(0, 0, r * 0.75, r * 0.85, 0, 0, TAU)
  c.fill()
  c.stroke()
  disc(c, -r * 0.26, -r * 0.2, r * 0.1, INK)
  disc(c, r * 0.26, -r * 0.2, r * 0.1, INK)
  disc(c, 0, r * 0.08, r * 0.1, '#ff7ac2')
  c.restore()
}

export const hog = (c, x, y, r) => {
  c.save()
  c.translate(x, y)
  c.fillStyle = '#4b465c'
  c.strokeStyle = INK
  c.lineWidth = r * 0.08
  c.lineJoin = 'round'
  c.beginPath()
  for (let k = 0; k <= 22; k++) {
    const a = PI + (k / 22) * PI,
      q = k % 2 ? r * 1.15 : r * 0.86
    c.lineTo(Math.cos(a) * q, Math.sin(a) * q + r * 0.2)
  }
  c.lineTo(r * 0.8, r * 0.9)
  c.lineTo(-r * 0.8, r * 0.9)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = '#f0c9a0'
  c.beginPath()
  c.ellipse(0, r * 0.25, r * 0.58, r * 0.6, 0, 0, TAU)
  c.fill()
  c.stroke()
  disc(c, -r * 0.22, r * 0.08, r * 0.09, INK)
  disc(c, r * 0.22, r * 0.08, r * 0.09, INK)
  disc(c, 0, r * 0.34, r * 0.12, INK)
  c.restore()
}

export const sheep = (c, x, y, r, a = 0) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.strokeStyle = INK
  c.lineWidth = r * 0.12
  for (const k of [-0.45, -0.15, 0.25, 0.5]) {
    c.beginPath()
    c.moveTo(k * r, r * 0.4)
    c.lineTo(k * r, r * 0.95)
    c.stroke()
  }
  c.fillStyle = '#fff'
  c.lineWidth = r * 0.1
  c.beginPath()
  for (let k = 0; k < 9; k++) {
    const q = (k / 9) * TAU
    c.moveTo(Math.cos(q) * r * 0.62 + r * 0.34, Math.sin(q) * r * 0.36)
    c.arc(Math.cos(q) * r * 0.62, Math.sin(q) * r * 0.36, r * 0.34, 0, TAU)
  }
  c.stroke()
  c.fill()
  c.beginPath()
  c.ellipse(0, 0, r * 0.6, r * 0.34, 0, 0, TAU)
  c.fill()
  c.fillStyle = INK
  c.beginPath()
  c.ellipse(-r * 0.9, -r * 0.12, r * 0.3, r * 0.24, 0.3, 0, TAU)
  c.fill()
  disc(c, -r * 0.98, -r * 0.18, r * 0.06, '#fff')
  c.restore()
}

export const tree = (c, x, y, r) => {
  c.fillStyle = '#7a4a24'
  c.fillRect(x - r * 0.16, y + r * 0.3, r * 0.32, r * 0.7)
  c.fillStyle = '#1f8a4d'
  c.strokeStyle = INK
  c.lineWidth = r * 0.1
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(x, y - r * 1.5)
  c.lineTo(x + r * 0.95, y + r * 0.45)
  c.lineTo(x - r * 0.95, y + r * 0.45)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = '#fff'
  c.beginPath()
  c.moveTo(x, y - r * 1.42)
  c.lineTo(x + r * 0.32, y - r * 0.8)
  c.lineTo(x - r * 0.32, y - r * 0.8)
  c.closePath()
  c.fill()
}

export const fishy = (c, x, y, r, d, col) => {
  c.save()
  c.translate(x, y)
  c.scale(d, 1)
  c.fillStyle = col
  c.strokeStyle = INK
  c.lineWidth = r * 0.1
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(-r * 0.8, 0)
  c.lineTo(-r * 1.45, -r * 0.5)
  c.lineTo(-r * 1.45, r * 0.5)
  c.closePath()
  c.fill()
  c.stroke()
  c.beginPath()
  c.ellipse(0, 0, r, r * 0.58, 0, 0, TAU)
  c.fill()
  c.stroke()
  disc(c, r * 0.5, -r * 0.12, r * 0.1, INK)
  c.restore()
}

export const boot = (c, x, y, r) => {
  c.save()
  c.translate(x, y)
  c.rotate(0.3)
  c.fillStyle = '#7a5a3c'
  c.strokeStyle = INK
  c.lineWidth = r * 0.12
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(-r * 0.5, -r)
  c.lineTo(r * 0.15, -r)
  c.lineTo(r * 0.2, r * 0.1)
  c.quadraticCurveTo(r, r * 0.15, r, r * 0.7)
  c.lineTo(-r * 0.5, r * 0.7)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
}

export const coin = (c, x, y, r, v) => {
  disc(c, x, y, r, v > 1 ? '#ff8c1a' : '#ffd21f', r * 0.18)
  txt(c, String(v), x, y + r * 0.06, r * 1.1)
}

export const zomb = (c, x, y, r, t = 0) => {
  c.save()
  c.translate(x, y)
  c.rotate(Math.sin(t * 5) * 0.1)
  for (const k of [-1, 1])
    box(
      c,
      k * r * 0.95 - r * 0.2,
      -r * 0.15 + Math.sin(t * 6 + k) * r * 0.15,
      r * 0.4,
      r * 0.75,
      r * 0.18,
      '#5fae3a',
      r * 0.09,
    )
  box(c, -r * 0.8, -r * 0.9, r * 1.6, r * 1.75, r * 0.4, '#7fd14a', r * 0.1)
  c.fillStyle = '#3d2b5a'
  c.fillRect(-r * 0.74, r * 0.42, r * 1.48, r * 0.3)
  disc(c, -r * 0.32, -r * 0.25, r * 0.27, '#fff', r * 0.07)
  disc(c, r * 0.34, -r * 0.22, r * 0.19, '#fff', r * 0.07)
  disc(c, -r * 0.28, -r * 0.22, r * 0.1, RED)
  disc(c, r * 0.34, -r * 0.2, r * 0.08, RED)
  line(c, -r * 0.3, r * 0.2, r * 0.35, r * 0.2, r * 0.08, INK)
  for (const q of [-0.15, 0.05, 0.25]) line(c, q * r, r * 0.12, q * r, r * 0.28, r * 0.06, INK)
  c.restore()
}

export const tank = (c, x, y, r, p, a, o = {}) => {
  c.save()
  if (o.a != null) c.globalAlpha = o.a
  c.translate(x, y)
  for (const k of [-1, 1]) box(c, -r * 1.15, k * r * 0.95 - r * 0.25, r * 2.3, r * 0.5, r * 0.2, '#3a3548', r * 0.09)
  c.save()
  c.rotate(a)
  box(c, 0, -r * 0.24, r * 1.9, r * 0.48, r * 0.1, '#4b465c', r * 0.1)
  c.restore()
  disc(c, 0, 0, r * 1.02, '#d8d3c4', r * 0.1)
  c.restore()
  face(c, x, y - r * 0.05, r * 0.8, p, { ...o, lx: Math.cos(a), ly: Math.sin(a) })
}

export const car = (c, x, y, w, d, col) => {
  c.save()
  c.translate(x, y)
  c.scale(d, 1)
  const h = Math.min(44, w * 0.42)
  c.fillStyle = INK
  for (const k of [-0.3, 0.3]) for (const q of [-1, 1]) c.fillRect(k * w - w * 0.09, q * h * 0.5 - 4, w * 0.18, 8)
  box(c, -w / 2, -h / 2, w, h, h * 0.3, col, 4)
  box(c, w * 0.12, -h * 0.36, w * 0.16, h * 0.72, 4, '#bfe8ff', 3)
  box(c, -w * 0.36, -h * 0.36, w * 0.12, h * 0.72, 4, '#bfe8ff', 3)
  c.restore()
}

export const cat = (c, x, y, r, look, ear) => {
  c.save()
  c.translate(x, y)
  c.strokeStyle = INK
  c.lineWidth = r * 0.06
  c.lineJoin = 'round'
  c.fillStyle = '#8a7fa8'
  c.beginPath()
  c.ellipse(r * 0.25, r * 0.75, r * 1.15, r * 0.62, 0, 0, TAU)
  c.fill()
  c.stroke()
  for (const k of [-1, 1]) {
    c.save()
    c.translate(k * r * 0.5, -r * 0.5)
    c.rotate(k * 0.15 + ear * 0.18)
    c.beginPath()
    c.moveTo(-r * 0.28, r * 0.15)
    c.lineTo(k * r * 0.12, -r * 0.62)
    c.lineTo(r * 0.28, r * 0.15)
    c.closePath()
    c.fill()
    c.stroke()
    c.restore()
  }
  c.beginPath()
  c.ellipse(0, 0, r * 0.85, r * 0.72, 0, 0, TAU)
  c.fill()
  c.stroke()
  for (const k of [-1, 1]) {
    if (look) {
      disc(c, k * r * 0.34, -r * 0.08, r * 0.2, '#ffe23d', r * 0.05)
      c.fillStyle = INK
      c.beginPath()
      c.ellipse(k * r * 0.34 - r * 0.06, -r * 0.08, r * 0.05, r * 0.16, 0, 0, TAU)
      c.fill()
    } else {
      c.lineWidth = r * 0.06
      c.beginPath()
      c.arc(k * r * 0.34, -r * 0.1, r * 0.16, 0.1 * PI, 0.9 * PI)
      c.stroke()
    }
    line(c, k * r * 0.42, r * 0.24, k * r * 1.02, r * 0.14, r * 0.03, INK)
    line(c, k * r * 0.42, r * 0.32, k * r * 1.02, r * 0.36, r * 0.03, INK)
  }
  disc(c, 0, r * 0.18, r * 0.08, '#ff7ac2')
  c.lineWidth = r * 0.05
  c.beginPath()
  c.arc(-r * 0.1, r * 0.28, r * 0.1, 0, PI)
  c.moveTo(r * 0.2, r * 0.28)
  c.arc(r * 0.1, r * 0.28, r * 0.1, 0, PI)
  c.stroke()
  c.restore()
}

export const crown = (c, x, y, r) => {
  c.save()
  c.translate(x, y)
  c.fillStyle = '#ffd21f'
  c.strokeStyle = INK
  c.lineWidth = r * 0.14
  c.lineJoin = 'round'
  c.beginPath()
  for (const [a, b] of [
    [-1, 0.6],
    [-1.1, -0.5],
    [-0.5, 0.02],
    [0, -0.85],
    [0.5, 0.02],
    [1.1, -0.5],
    [1, 0.6],
  ])
    c.lineTo(a * r, b * r)
  c.closePath()
  c.fill()
  c.stroke()
  disc(c, 0, r * 0.25, r * 0.16, RED)
  c.restore()
}

export const pie = (c, x, y, r, a = 0) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  box(c, -r, -r * 0.15, r * 2, r * 0.75, r * 0.2, '#ffb3d1', r * 0.1)
  c.fillStyle = '#fff'
  c.strokeStyle = INK
  c.lineWidth = r * 0.1
  c.beginPath()
  c.moveTo(-r, r * 0.1)
  for (let k = 0; k < 4; k++) c.arc(-r * 0.75 + k * r * 0.5, r * 0.05, r * 0.25, PI, 0)
  c.lineTo(r, -r * 0.2)
  c.quadraticCurveTo(0, -r * 0.75, -r, -r * 0.2)
  c.closePath()
  c.fill()
  c.stroke()
  disc(c, 0, -r * 0.62, r * 0.24, RED, r * 0.08)
  c.restore()
}

export const pad = (c, x, y, r) => {
  c.save()
  c.translate(x, y)
  c.scale(1, 0.5)
  c.fillStyle = '#3fae4f'
  c.strokeStyle = INK
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, r, -0.3, TAU - 0.75)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
}
