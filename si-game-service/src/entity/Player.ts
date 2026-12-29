import { v4 as uuid } from 'uuid'

export type SavedPlayer = {
  id: string;
  name: string;
  keyboardKey: string;
  secondKey: string;
  score: number;
  win: number;
  lose: number;
  partyScore: number;
}

export type PlayerChangeListener = (player: Player) => void

export class Player {
  public readonly id: string

  private _name: string
  private _keyboardKey: string
  private _secondKey: string
  private _winCount: number
  private _loseCount: number
  private _score: number
  private _partyScore: number

  constructor(private readonly _onChange: PlayerChangeListener = () => undefined, saved: Partial<SavedPlayer> = {}) {
    this.id = saved.id ?? uuid()
    this._name = saved.name ?? ''
    this._keyboardKey = saved.keyboardKey ?? ''
    this._secondKey = saved.secondKey ?? ''
    this._winCount = saved.win ?? 0
    this._loseCount = saved.lose ?? 0
    this._score = saved.score ?? 0
    this._partyScore = saved.partyScore ?? 0
  }

  public get name(): string {
    return this._name
  }

  public setName(value: string) {
    this._name = value
    this._onChange(this)
  }

  public setKeyboardKey(value: string) {
    this._keyboardKey = value
    this._onChange(this)
  }

  public setSecondKey(value: string) {
    this._secondKey = value
    this._onChange(this)
  }

  get winCount(): number {
    return this._winCount
  }

  get keyboardKey(): string {
    return this._keyboardKey
  }

  get secondKey(): string {
    return this._secondKey
  }

  get loseCount(): number {
    return this._loseCount
  }

  get score(): number {
    return this._score
  }

  get partyScore(): number {
    return this._partyScore
  }

  public toSaved(): SavedPlayer {
    return {
      id: this.id,
      name: this._name,
      keyboardKey: this._keyboardKey,
      secondKey: this._secondKey,
      score: this._score,
      win: this._winCount,
      lose: this._loseCount,
      partyScore: this._partyScore,
    }
  }

  public win(value: number) {
    this._winCount += 1
    this._score += value
    this._onChange(this)
  }

  public lose(value: number) {
    this._loseCount += 1
    this._score -= value
    this._onChange(this)
  }

  public setLose(value: number) {
    this._loseCount = value
    this._onChange(this)
  }

  public setWin(value: number) {
    this._winCount = value
    this._onChange(this)
  }

  public setScore(value: number) {
    this._score = value
    this._onChange(this)
  }

  public setPartyScore(value: number) {
    this._partyScore = value
    this._onChange(this)
  }

  public resetScore() {
    this._score = 0
    this._winCount = 0
    this._loseCount = 0
    this._onChange(this)
  }
}
