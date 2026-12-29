import { FC } from "react"
import { HeartFilled, StarFilled } from "@ant-design/icons"
import { CREW_LIVES, CREW_STARS } from "@/data"
import { gameById } from "@/party/catalog"
import type { PartyCrew } from "@/types"
import { PartyPreview } from "./PartyPreview"

type MarksProps = {
  icon: typeof StarFilled
  label: string
  value: number
  max: number
  color: string
}

const Marks: FC<MarksProps> = ({ icon: Icon, label, value, max, color }) => (
  <span role="img" aria-label={`${label}: ${value} из ${max}`} className="flex shrink-0 gap-1 text-xl">
    {Array.from({ length: max }, (_, index) => (
      <Icon key={index} style={{ color: index < value ? color : "#d9d5e4" }} />
    ))}
  </span>
)

export const CrewScores: FC<{ crew: PartyCrew }> = ({ crew }) => {
  const stars = crew.results.reduce((sum, row) => sum + row.stars, 0)

  return (
    <section aria-label="Успехи команды" className="fun-card">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="!mb-0">Команда</h2>
        <Marks icon={HeartFilled} label="Сердца" value={crew.lives} max={CREW_LIVES} color="#e8291c" />
      </div>
      <p className="m-0 mb-2 text-sm text-gray-600">
        {crew.results.length === 0 ? 'Пока ничего не сыграли. Игра без звёзд забирает сердце.' : `Звёзд ${stars} из ${crew.results.length * CREW_STARS}`}
      </p>
      <ol className="m-0 list-none p-0">
        {crew.results.map(({ game, stars: count, note }, index) => (
          <li key={index} className="flex items-center gap-3 border-b border-gray-200 py-2 last:border-b-0">
            <PartyPreview gameId={game} className="w-16 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-base font-bold">{gameById(game)?.name ?? game}</div>
              <div className="truncate text-xs text-gray-600">{note}</div>
            </div>
            <Marks icon={StarFilled} label="Звёзды" value={count} max={CREW_STARS} color="#f0ac00" />
          </li>
        ))}
      </ol>
    </section>
  )
}
