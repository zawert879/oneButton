export const rnd = (a, b) => a + Math.random() * (b - a)

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export const expo = m => -Math.log(1 - Math.random()) * m

export const num = (v, d = 2) => v.toFixed(d).replace('.', ',')

export const esc = s => s.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')

export const rank = (l, val, asc) => {
  const g = []
  for (const p of [...l].sort((a, b) => (asc ? val(a) - val(b) : val(b) - val(a)))) {
    const q = g.at(-1)
    q && Math.abs(val(q[0]) - val(p)) < 1e-9 ? q.push(p) : g.push([p])
  }
  return g
}

export const pick = a => a[Math.floor(Math.random() * a.length)]

export const mixed = a => [...a].sort(() => Math.random() - 0.5)

export const mn = v => (v < 0 ? '−' + -v : String(v))

export const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

export const pm = v => (v > 0 ? '+' + v : v < 0 ? '−' + -v : '0')

export const word = (n, a, b, c) => {
  const d = n % 100,
    e = n % 10
  return d > 10 && d < 20 ? c : e == 1 ? a : e > 1 && e < 5 ? b : c
}

export const saw = t => {
  t %= 2
  return t < 1 ? t : 2 - t
}

export const bell = k => (rnd(-1, 1) + rnd(-1, 1)) * k
