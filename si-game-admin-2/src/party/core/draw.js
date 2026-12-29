import { COL, H, INK, PI, TAU, W } from './theme'

export const rr = (c, x, y, w, h, r) => {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
}

export const txt = (c, s, x, y, z, o = {}) => {
  c.font = o.thin ? `700 ${z}px Rubik,sans-serif` : `${z}px "Dela Gothic One",Rubik,sans-serif`
  c.textAlign = o.al || 'center'
  c.textBaseline = 'middle'
  if (o.st) {
    c.lineWidth = z * 0.2
    c.lineJoin = 'round'
    c.strokeStyle = o.st
    c.strokeText(s, x, y, o.max)
  }
  c.fillStyle = o.col || INK
  c.fillText(s, x, y, o.max)
}

export function face(c, x, y, r, p, o = {}) {
  const s = o.down ? 0.6 : 1,
    top = r * 0.42
  c.save()
  c.translate(x, y)
  if (o.rot) c.rotate(o.rot)
  if (o.a != null) c.globalAlpha = o.a
  c.lineWidth = Math.max(1.5, r * 0.08)
  c.strokeStyle = INK
  c.lineJoin = 'round'
  const dome = () => {
    c.beginPath()
    c.ellipse(0, top, r * 0.8, r * 1.22 * s, 0, PI, TAU)
    c.closePath()
  }
  dome()
  c.fillStyle = o.sleep ? '#77738a' : COL[p.i]
  c.fill()
  c.save()
  c.clip()
  c.fillStyle = '#0002'
  c.beginPath()
  c.ellipse(r * 0.55, top, r * 0.6, r * 1.3 * s, 0, 0, TAU)
  c.fill()
  c.fillStyle = '#fff9'
  c.beginPath()
  c.ellipse(-r * 0.36, top - r * 0.92 * s, r * 0.2, r * 0.1, -0.5, 0, TAU)
  c.fill()
  c.restore()
  dome()
  c.stroke()
  const ey = top - r * 0.6 * s
  for (const k of [-1, 1]) {
    const ex = k * r * 0.27
    if (o.sleep || o.shut) {
      c.beginPath()
      c.arc(ex, ey, r * 0.12, 0.15 * PI, 0.85 * PI)
      c.stroke()
    } else if (o.dead) {
      c.beginPath()
      const q = r * 0.11
      c.moveTo(ex - q, ey - q)
      c.lineTo(ex + q, ey + q)
      c.moveTo(ex + q, ey - q)
      c.lineTo(ex - q, ey + q)
      c.stroke()
    } else {
      c.fillStyle = '#fff'
      c.beginPath()
      c.ellipse(ex, ey, r * 0.17, r * 0.2 * (o.down ? 0.7 : 1), 0, 0, TAU)
      c.fill()
      c.lineWidth = Math.max(1, r * 0.05)
      c.stroke()
      c.fillStyle = INK
      c.beginPath()
      c.arc(ex + (o.lx || 0) * r * 0.07, ey + (o.ly || 0) * r * 0.07, r * 0.085, 0, TAU)
      c.fill()
      c.lineWidth = Math.max(1.5, r * 0.08)
    }
  }
  if (!o.sleep) {
    c.beginPath()
    if (o.down) {
      c.fillStyle = INK
      c.ellipse(0, top - r * 0.2 * s, r * 0.1, r * 0.09, 0, 0, TAU)
      c.fill()
    } else if (o.dead) {
      c.arc(0, top - r * 0.1, r * 0.13, 1.15 * PI, 1.85 * PI)
      c.stroke()
    } else {
      c.arc(0, top - r * 0.36, r * 0.15, 0.15 * PI, 0.85 * PI)
      c.stroke()
    }
  }
  rr(c, -r * 0.98, top - r * 0.04, r * 1.96, r * 0.56, r * 0.2)
  c.fillStyle = '#4b465c'
  c.fill()
  c.stroke()
  txt(c, String(p.i + 1), 0, top + r * 0.26, r * 0.48, { col: '#fff' })
  c.restore()
}

export const fit = (cv, w, h) => {
  const d = Math.min(2, devicePixelRatio || 1),
    r = cv.getBoundingClientRect(),
    cw = Math.max(1, Math.round((Math.max(r.width, cv.offsetWidth) || w) * d))
  cv.width = cw
  cv.height = Math.max(1, Math.round((cw * h) / w))
  const c = cv.getContext('2d')
  c.scale(cw / w, cw / w)
  return c
}

export const size1 = (n, m) => Math.min(m, (1340 / n) * 0.455)

export const spread = (n, k, a = 130, b = 1470) => (n < 2 ? (a + b) / 2 : a + ((b - a) * (k + 0.5)) / n)

export const field = (c, col, f) => {
  c.save()
  rr(c, 20, 16, 1560, 868, 34)
  c.clip()
  c.fillStyle = col
  c.fillRect(0, 0, W, H)
  f()
  c.restore()
}

export const disc = (c, x, y, r, col, lw) => {
  c.beginPath()
  c.arc(x, y, Math.max(0, r), 0, TAU)
  c.fillStyle = col
  c.fill()
  if (lw) {
    c.lineWidth = lw
    c.strokeStyle = INK
    c.stroke()
  }
}

export const box = (c, x, y, w, h, r, col, lw) => {
  rr(c, x, y, w, h, r)
  c.fillStyle = col
  c.fill()
  if (lw) {
    c.lineWidth = lw
    c.strokeStyle = INK
    c.stroke()
  }
}

export const line = (c, a, b, x, y, w, col) => {
  c.lineWidth = w
  c.strokeStyle = col
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(a, b)
  c.lineTo(x, y)
  c.stroke()
  c.lineCap = 'butt'
}

export const cap = (c, s) => txt(c, s, 800, 58, 44, { st: '#fff' })

export const arrow = (c, x, y, a, col, o = 58, al = 1) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.globalAlpha = al
  c.fillStyle = col
  c.strokeStyle = INK
  c.lineWidth = 5
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(o + 34, 0)
  c.lineTo(o, -22)
  c.lineTo(o, 22)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
}

export const ring = (c, x, y, r, w, col = '#e8372f') => {
  c.lineWidth = 11
  c.strokeStyle = INK
  c.beginPath()
  c.arc(x, y, r, -PI / 2, -PI / 2 + TAU)
  c.stroke()
  c.lineWidth = 7
  c.strokeStyle = '#fff'
  c.stroke()
  c.strokeStyle = col
  c.beginPath()
  c.arc(x, y, r, -PI / 2, -PI / 2 + TAU * w)
  c.stroke()
}

export const star = (c, x, y, r, col = '#ffd21f') => {
  c.beginPath()
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU - PI / 2,
      q = k % 2 ? r * 0.48 : r
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q)
  }
  c.closePath()
  c.lineJoin = 'round'
  c.lineWidth = Math.max(2, r * 0.2)
  c.strokeStyle = INK
  c.stroke()
  c.fillStyle = col
  c.fill()
}
