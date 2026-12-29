import { KeySearchPhase } from '../data'
import type { KeySearchState } from '../types'
import type { Roster } from './Roster'

const FOUND_MS = 2000
const DONE_MS = 3000

export const NEXT_KEY = 'PageDown'

export type KeySearchTarget = {
  playerId: string;
  isSecond: boolean;
}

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
    private _targets: KeySearchTarget[],
    private readonly _hasSeconds: boolean,
    private readonly _onChange: KeySearchListener,
  ) {}

  public get state(): KeySearchState {
    return {
      phase: this._phase,
      playerId: this._targets[this._index]?.playerId ?? null,
      isSecond: this._targets[this._index]?.isSecond ?? false,
      ownerId: this._ownerId,
      code: this._code,
      position: Math.min(this._index + 1, this._targets.length),
      total: this._targets.length,
    }
  }

  public press(code: string) {
    const target = this._targets[this._index]
    const player = target && this._roster.get(target.playerId)
    const isListening = this._phase === KeySearchPhase.Waiting || this._phase === KeySearchPhase.Taken
    if (this._isClosed || !player || !isListening || !code || code === NEXT_KEY) {
      return
    }

    const isSame = (a: KeySearchTarget, b: KeySearchTarget) => a.playerId === b.playerId && a.isSecond === b.isSecond
    const waiting = this._targets.slice(this._index + 1)
    const owners = this.ownersOf(code).filter(item => !isSame(item, target))
    const owner = owners.find(item => !waiting.some(next => isSame(item, next)))
    this._code = code
    this._ownerId = owner?.playerId ?? null
    if (owner) {
      this._phase = KeySearchPhase.Taken
      this._onChange(false)
      return
    }

    this._phase = KeySearchPhase.Found
    for (const item of owners) {
      this.assign(item, '')
    }

    this.assign(target, code)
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
    const isLeft = ({ playerId }: KeySearchTarget) => !ids.includes(playerId)
    const current = this._targets[this._index]
    const index = this._targets.slice(0, this._index).filter(isLeft).length
    this._targets = this._targets.filter(isLeft)
    if ((current && !isLeft(current)) || this._targets.length === 0) {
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

  private ownersOf(code: string): KeySearchTarget[] {
    return this._roster.players.flatMap(({ id, keyboardKey, secondKey }) => [
      ...(keyboardKey === code ? [{ playerId: id, isSecond: false }] : []),
      ...(this._hasSeconds && secondKey === code ? [{ playerId: id, isSecond: true }] : []),
    ])
  }

  private assign({ playerId, isSecond }: KeySearchTarget, code: string) {
    const player = this._roster.get(playerId)
    if (isSecond) {
      player?.setSecondKey(code)
    } else {
      player?.setKeyboardKey(code)
    }
  }

  private goTo(index: number) {
    if (this._isClosed) {
      return
    }

    this.stopTimer()
    this._index = index
    this._ownerId = null
    this._code = null
    if (index < this._targets.length) {
      this._phase = KeySearchPhase.Waiting
    } else if (this._targets.length > 1) {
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
