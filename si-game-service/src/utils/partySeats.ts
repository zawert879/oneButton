const LETTERS = 'ABCDEFGHIJKL'

export const PARTY_SEATS = LETTERS.length

type SeatPlayer = {
  id: string;
  keyboardKey: string;
}

const seatCode = (index: number): string => `Key${LETTERS[index]}`

const letterSeat = (code: string): number => (/^Key[A-L]$/.test(code) ? LETTERS.indexOf(code[3]) : -1)

export const assignSeats = <T extends SeatPlayer>(players: T[], previousIds: Array<string | null>): Array<T | null> => {
  const seats = Array.from<T | null>({ length: PARTY_SEATS }).fill(null)
  const place = (player: T, index: number): boolean => {
    if (index < 0 || seats[index]) {
      return false
    }

    seats[index] = player
    return true
  }

  const rest = players
    .filter(player => !place(player, letterSeat(player.keyboardKey)))
    .filter(player => !place(player, previousIds.indexOf(player.id)))
  for (const player of rest) {
    place(player, seats.indexOf(null))
  }

  return seats
}

type Pair = {
  id: string;
  index: number;
}

export const addSecondSeats = <T extends SeatPlayer & { isSecond: boolean }>(
  seats: Array<T | null>,
  chosen: Pair[],
): Array<T | null> => {
  const result = [...seats]
  for (const { id, index } of chosen) {
    const owner = result.find(player => player?.id === id)
    if (owner && !result[index]) {
      result[index] = { ...owner, keyboardKey: '', isSecond: true }
    }
  }

  return result
}

export const secondSeatFor = (seats: Array<{ id: string } | null>, id: string): number => {
  const own = seats.findIndex(player => player?.id === id)
  const order = seats.map((_, step) => (own + step + 1) % seats.length)
  return order.find(index => !seats[index]) ?? -1
}

export const seatCodes = (seats: Array<SeatPlayer | null>): string[] => {
  const used = new Set<string>()
  return seats.map((player, index) => {
    const key = player?.keyboardKey
    const isOwn = key && !used.has(key) && [-1, index].includes(letterSeat(key))
    const code = isOwn ? key : seatCode(index)
    used.add(code)
    return code
  })
}
