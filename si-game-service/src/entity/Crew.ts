import { CREW_FINALE, CREW_GAMES, CREW_LIVES } from '../data'
import type { PartyCrew, PartyTeamResult } from '../types'
import { shuffled } from '../utils/shuffled'

const EVENING_LENGTH = 6

export class Crew {
  private _lives = CREW_LIVES
  private _results: PartyCrew['results'] = []
  private _deck: string[] = []

  public get state(): PartyCrew {
    return { lives: this._lives, results: this._results }
  }

  public get isLost(): boolean {
    return this._lives === 0
  }

  public shuffle() {
    this._deck = shuffled(CREW_GAMES.map(game => game.id).filter(id => id !== CREW_FINALE))
  }

  public start() {
    this._lives = CREW_LIVES
    this._results = []
  }

  public addResult(game: string, { stars, note }: PartyTeamResult) {
    this._results = [...this._results, { game, stars, note }]
    if (stars === 0) {
      this._lives = Math.max(0, this._lives - 1)
    }
  }

  public deal(players: number): string[] {
    return [...this._deck.filter(id => this.suits(id, players)).slice(0, EVENING_LENGTH - 1), CREW_FINALE]
  }

  public fit(queue: string[], players: number, used: string[]): string[] {
    const spare = this._deck.filter(id => this.suits(id, players) && !used.includes(id) && !queue.includes(id))
    return queue.flatMap(id => (this.isEnough(id, players) ? [id] : spare.splice(0, 1)))
  }

  private isEnough(id: string, players: number): boolean {
    const game = CREW_GAMES.find(item => item.id === id)
    return game !== undefined && players >= game.min
  }

  private suits(id: string, players: number): boolean {
    const game = CREW_GAMES.find(item => item.id === id)
    return game !== undefined && players >= game.min && players <= game.max
  }
}
