import { FC } from "react"
import { PartyPhase } from "@/data"
import type { PartySeat, PartyState } from "@/types"

const isSeat = (seat: PartySeat | null): seat is PartySeat => seat !== null

export const PartyScores: FC<{ party: PartyState }> = ({ party }) => {
  const seats = party.seats.filter(isSeat).sort((a, b) => b.score - a.score)
  const nameOf = (id: string) => seats.find(seat => seat.id === id)?.name ?? ''
  const isResult = party.phase === PartyPhase.Result

  return (
    <section aria-label="Общий счёт" className="min-w-0 rounded-2xl bg-white p-3 shadow-md sm:p-5">
      <h2 className="m-0 mb-1 text-lg font-bold sm:text-xl">Общий счёт</h2>
      <ol className="m-0 list-none p-0">
        {seats.map(({ id, name, score }) => {
          const row = isResult ? party.results.find(item => item.playerId === id) : undefined
          const bet = party.bets.find(item => item.playerId === id)
          return (
            <li key={id} className="flex items-center gap-3 border-b border-gray-200 py-2 last:border-b-0">
              <span className="w-6 shrink-0 text-right font-bold tabular-nums text-gray-500">{seats.findIndex(seat => seat.score === score) + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-base font-bold">{name}</div>
                {bet && <div className="truncate text-xs text-gray-600">Ставка: {nameOf(bet.targetId)}{row && (row.bonus > 0 ? ', угадал' : ', мимо')}</div>}
              </div>
              {row && <span className="shrink-0 font-bold tabular-nums text-green-700">+{row.points + row.bonus}</span>}
              <span className="min-w-10 shrink-0 text-right text-lg font-bold tabular-nums">{score}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
