const hash = (text, seed) => {
  let value = 2166136261 ^ seed
  for (const char of text) value = Math.imul(value ^ char.codePointAt(0), 16777619)
  return (value ^ (value >>> 13)) >>> 0
}

export const membersOf = slots => {
  const members = new Map()
  for (const p of slots) {
    const member = members.get(p.id) ?? { id: p.id, name: p.name, bot: p.bot, p, slots: [] }
    if (!p.second) member.p = p
    member.slots.push(p)
    members.set(p.id, member)
  }
  return [...members.values()].map(member => ({
    ...member,
    slots: member.slots.sort((a, b) => a.second - b.second),
  }))
}

const splitUnit = units => {
  const last = test => units.findLastIndex(unit => unit.keys.length > 1 && test(unit))
  const main = last(unit => !unit.role.extra)
  const at = main >= 0 ? main : last(() => true)
  if (at < 0) return false
  const { role, keys } = units[at]
  units.splice(at, 1, ...keys.map(key => ({ role, keys: [key], who: [] })))
  return true
}

const turned = (items, shift) => items.map((_, k) => items[(k + shift) % items.length])

export const assign = (roles, members, seed, shift = 0) => {
  const units = roles.map(role => ({ role, keys: role.keys.map((_, key) => key), who: [] }))
  const order = turned(
    [...members].sort((a, b) => a.bot - b.bot || hash(a.id, seed) - hash(b.id, seed)),
    shift,
  )
  const both = order.filter(member => member.slots.length > 1)
  const single = order.filter(member => member.slots.length < 2)
  const lack = () =>
    units.length < members.length || units.filter(unit => unit.keys.length < 2).length < single.length
  while (lack() && splitUnit(units));

  const give = (unit, member) => {
    if (unit && member) unit.who.push(member)
  }
  const free = size => units.filter(unit => unit.who.length === 0 && unit.keys.length === size)
  free(2).forEach(unit => give(unit, both.shift()))
  free(1).forEach(unit => give(unit, single.shift()))
  const alone = both.splice(0)
  free(1).forEach(unit => give(unit, alone.shift()))
  const spare = units
    .filter(unit => unit.keys.length === 1)
    .flatMap(unit => unit.who.filter(member => member.slots.length > 1))
  free(1).forEach(unit => give(unit, spare.shift()))
  ;[...alone, ...single].forEach((member, k) => give(units[k % units.length], member))

  const binds = new Map()
  for (const member of members) {
    const own = units.filter(unit => unit.who.includes(member))
    const keys = own.flatMap(({ role, keys: list }) => list.map(key => ({ role, key })))
    member.slots.forEach((p, k) => binds.set(p, keys[Math.min(k, keys.length - 1)]))
  }
  return { units, binds }
}

export const assignInOrder = (roles, members) => {
  const slots = members.flatMap(member => member.slots).sort((a, b) => a.i - b.i)
  return { binds: new Map(slots.map((p, k) => [p, { role: roles[k % roles.length], key: 0 }])) }
}

export const labelOf = ({ binds }, p) => {
  const bind = binds.get(p)
  return bind ? bind.role.keys[bind.key] : ''
}

export const rolesOf = ({ binds }, member) => {
  const names = member.slots.map(p => binds.get(p)?.role.name).filter(Boolean)
  return [...new Set(names)].join(' и ')
}
