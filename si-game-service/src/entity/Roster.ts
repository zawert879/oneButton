import { Player, type SavedPlayer } from './Player'

export type RosterChange = {
  added: Player[];
  removed: string[];
  updated: Player[];
}

export type RosterListener = (change: RosterChange) => void

export class Roster {
  private readonly _players = new Map<string, Player>()
  private readonly _listeners = new Set<RosterListener>()

  constructor(saved: SavedPlayer[] = []) {
    for (const data of saved) {
      this.create(data)
    }
  }

  public get players(): Player[] {
    return [...this._players.values()]
  }

  public get(id: string): Player | undefined {
    return this._players.get(id)
  }

  public keyOwner(code: string): Player | undefined {
    return this.players.find(({ keyboardKey, secondKey }) => code !== '' && [keyboardKey, secondKey].includes(code))
  }

  public add(data: Partial<SavedPlayer> = {}): Player {
    const player = this.create(data)
    this.emit({ added: [player], removed: [], updated: [] })
    this.freeSecondKeys(player)
    return player
  }

  public remove(ids: string[]) {
    for (const id of ids) {
      this._players.delete(id)
    }

    this.emit({ added: [], removed: ids, updated: [] })
  }

  public subscribe(listener: RosterListener): () => void {
    this._listeners.add(listener)
    return () => {
      this._listeners.delete(listener)
    }
  }

  private create(data: Partial<SavedPlayer>): Player {
    const player = new Player(changed => {
      if (this._players.has(changed.id)) {
        this.emit({ added: [], removed: [], updated: [changed] })
        this.freeSecondKeys(changed)
      }
    }, data)
    this._players.set(player.id, player)
    return player
  }

  private freeSecondKeys({ keyboardKey }: Player) {
    for (const player of this.players) {
      if (keyboardKey && player.secondKey === keyboardKey) {
        player.setSecondKey('')
      }
    }
  }

  private emit(change: RosterChange) {
    for (const listener of this._listeners) {
      listener(change)
    }
  }
}
