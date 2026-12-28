const LETTERS = 'ABCDEFGHIJKL'

export const SLOTS = LETTERS.length

export const slotCode = i => `Key${LETTERS[i]}`

const letterSlot = code => (/^Key[A-L]$/.test(code) ? LETTERS.indexOf(code[3]) : -1)

export const assignSlots = (players, previousIds) => {
  const slots = Array(SLOTS).fill(null)
  const place = (player, i) => {
    if (i < 0 || slots[i]) return false
    slots[i] = player
    return true
  }
  players
    .filter(player => !place(player, letterSlot(player.keyboardKey)))
    .filter(player => !place(player, previousIds.indexOf(player.id)))
    .forEach(player => place(player, slots.indexOf(null)))
  return slots
}

export const slotCodes = slots => {
  const used = new Set()
  return slots.map((player, i) => {
    const key = player?.keyboardKey
    const isOwn = key && !used.has(key) && [-1, i].includes(letterSlot(key))
    const code = isOwn ? key : slotCode(i)
    used.add(code)
    return code
  })
}
