import { KeySearchPhase } from '../data'
import type { KeySearchState } from '../types'
import type { Roster } from './Roster'

const FOUND_MS = 2000
const DONE_MS = 3000
const NEXT_KEY = 'PageDown'

export type KeySearchListener = (isFinished: boolean) => void

export class KeySearch {
  private _phase = KeySearchPhase.Waiting
  private _index = 0
  private _ownerId: string | null = null
  private _code: string | null = null
  private _timer: NodeJS.Timeout | null = null
  private _isClosed = false

  constructor(
    private readonly _roster: Roster,
    private _playerIds: string[],
    private readonly _onChange: KeySearchListener,
  ) {}

  public get state(): KeySearchState {
    return {
      phase: this._phase,
      playerId: this._playerIds[this._index] ?? null,
      ownerId: this._ownerId,
      code: this._code,
      position: Math.min(this._index + 1, this._playerIds.length),
      total: this._playerIds.length,
    }
  }

  public press(code: string) {
    const player = this._roster.get(this._playerIds[this._index])
    const isListening = this._phase === KeySearchPhase.Waiting || this._phase === KeySearchPhase.Taken
    if (this._isClosed || !player || !isListening || !code || code === NEXT_KEY) {
      return
    }

    const waitingIds = this._playerIds.slice(this._index + 1)
    const owners = this._roster.players.filter(({ id, keyboardKey }) => id !== player.id && keyboardKey === code)
    const owner = owners.find(({ id }) => !waitingIds.includes(id))
    this._code = code
    this._ownerId = owner?.id ?? null
    if (owner) {
      this._phase = KeySearchPhase.Taken
      this._onChange(false)
      return
    }

    this._phase = KeySearchPhase.Found
    for (const item of owners) {
      item.setKeyboardKey('')
    }

    player.setKeyboardKey(code)
    this.wait(FOUND_MS)
    this._onChange(false)
  }

  public skip() {
    if (this._phase === KeySearchPhase.Done) {
      this.stop()
      return
    }

    this.goTo(this._index + 1)
  }

  public stop() {
    if (!this._isClosed) {
      this.close()
      this._onChange(true)
    }
  }

  public close() {
    this._isClosed = true
    this.stopTimer()
  }

  public onPlayersRemoved(ids: string[]) {
    const isCurrentRemoved = ids.includes(this._playerIds[this._index])
    const index = this._playerIds.slice(0, this._index).filter(id => !ids.includes(id)).length
    this._playerIds = this._playerIds.filter(id => !ids.includes(id))
    if (isCurrentRemoved || this._playerIds.length === 0) {
      this.goTo(index)
      return
    }

    this._index = index
    if (this._ownerId && ids.includes(this._ownerId)) {
      this._ownerId = null
      this._code = null
      this._phase = KeySearchPhase.Waiting
    }

    this._onChange(false)
  }

  private goTo(index: number) {
    if (this._isClosed) {
      return
    }

    this.stopTimer()
    this._index = index
    this._ownerId = null
    this._code = null
    if (index < this._playerIds.length) {
      this._phase = KeySearchPhase.Waiting
    } else if (this._playerIds.length > 1) {
      this._phase = KeySearchPhase.Done
      this.wait(DONE_MS)
    } else {
      this.stop()
      return
    }

    this._onChange(false)
  }

  private wait(delay: number) {
    this.stopTimer()
    this._timer = setTimeout(() => {
      this.skip()
    }, delay)
  }

  private stopTimer() {
    if (this._timer) {
      clearTimeout(this._timer)
      this._timer = null
    }
  }
}
