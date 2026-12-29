import { FC, useCallback, useRef, useState } from "react"
import { Button } from "antd"
import { AppstoreOutlined, ArrowDownOutlined, ArrowUpOutlined, CloseOutlined, ReloadOutlined, SwapOutlined } from "@ant-design/icons"
import { client } from "@/client"
import { CREW_FINALE, PartyMode } from "@/data"
import { CATEGORIES, CREW_CATEGORIES, GAMES, TOGETHER, gameById, randomGames, togetherGames, withFinale } from "@/party/catalog"
import type { PartyState } from "@/types"
import { notifyError } from "@/utils/notify"
import { PartyCatalog } from "./PartyCatalog"
import { PartyPreview } from "./PartyPreview"
import { playersFrom } from "./playersFrom"
import { Stepper } from "./Stepper"

const categoryName = (id: string | undefined) => [...CATEGORIES, ...CREW_CATEGORIES].find(category => category.id === id)?.name

const swap = (games: string[], from: number, to: number): string[] => {
  const next = [...games]
  next[from] = games[to]
  next[to] = games[from]
  return next
}

const shorten = (games: string[], count: number): string[] => {
  const next = [...games]
  const last = next.at(-1)
  return last && count > 0 && last === CREW_FINALE ? [...next.slice(0, count - 1), last] : next.slice(0, count)
}

const randomOrder = (games: string[]): string[] => {
  const next = [...games]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

export const PartyQueue: FC<{ party: PartyState, title: string, min: number }> = ({ party, title, min }) => {
  const [draft, setDraft] = useState<string[] | null>(null)
  const [isCatalogOpen, setIsCatalogOpen] = useState(false)
  const draftSeq = useRef(0)
  const games = draft ?? party.queue
  const isCrew = party.mode === PartyMode.Crew
  const catalog = isCrew ? TOGETHER : GAMES
  const players = party.seats.filter(seat => seat && !seat.isSecond).length
  const passed = party.current ? [...party.played, party.current] : party.played

  const save = useCallback(async (next: string[]) => {
    const seq = ++draftSeq.current
    setDraft(next)
    try {
      await client.setPartyGames(next)
    } catch (error) {
      notifyError(error, 'Не удалось изменить список игр')
    } finally {
      if (seq === draftSeq.current) {
        setDraft(null)
      }
    }
  }, [])

  const pickRandom = (count: number, except: string[]) => (isCrew ? togetherGames(count, Math.max(2, players), except) : randomGames(count, except))

  const pickFresh = (count: number, except: string[]): string[] => {
    const fresh = pickRandom(count, [...except, ...passed])
    return fresh.length < count
      ? [...fresh, ...pickRandom(count - fresh.length, [...except, ...fresh, ...(party.current ? [party.current] : [])])]
      : fresh
  }

  const resize = (count: number) => {
    void save(count < games.length ? shorten(games, count) : withFinale([...games, ...pickFresh(count - games.length, games)]))
  }

  return (
    <section aria-label={title} className="fun-card">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="!mb-0">{title}</h2>
        <Stepper label="Сколько игр" value={games.length} min={min} max={catalog.length - (party.current ? 1 : 0)} onChange={resize} />
      </div>
      <div className="fun-tools">
        <Button className="!px-1" icon={<AppstoreOutlined />} onClick={() => setIsCatalogOpen(true)}>Выбрать</Button>
        <Button className="!px-1" icon={<SwapOutlined />} disabled={games.length < 2} onClick={() => { void save(withFinale(randomOrder(games))) }}>Перемешать</Button>
        <Button className="!px-1" icon={<ReloadOutlined />} disabled={games.length === 0} onClick={() => { void save(isCrew && games.includes(CREW_FINALE) ? withFinale([...pickFresh(games.length - 1, [CREW_FINALE]), CREW_FINALE]) : pickFresh(games.length, [])) }}>Случайные</Button>
      </div>
      {games.length === 0 && <div className="py-6 text-center text-gray-500">Больше игр нет</div>}
      <ol className="m-0 list-none p-0">
        {games.map((id, index) => {
          const game = gameById(id)
          const isShort = isCrew && players < (game?.min ?? 0)
          return (
            <li key={id} className="flex items-center gap-2 border-b border-gray-200 py-2 last:border-b-0">
              <span className="w-6 shrink-0 text-right font-bold tabular-nums text-gray-500">{passed.length + index + 1}</span>
              <PartyPreview gameId={id} className="w-16 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-base font-bold">{game?.name ?? id}</div>
                <div className={`truncate text-xs ${isShort ? "font-bold text-red-700" : "text-gray-500"}`}>
                  {isShort ? `${playersFrom(game?.min ?? 0)}, заменим другой` : categoryName(game?.cat)}
                </div>
              </div>
              <Button aria-label={`${game?.name ?? id}: раньше`} icon={<ArrowUpOutlined />} disabled={index === 0} onClick={() => { void save(swap(games, index, index - 1)) }} />
              <Button aria-label={`${game?.name ?? id}: позже`} icon={<ArrowDownOutlined />} disabled={index === games.length - 1} onClick={() => { void save(swap(games, index, index + 1)) }} />
              <Button danger aria-label={`${game?.name ?? id}: убрать`} icon={<CloseOutlined />} disabled={games.length <= min} onClick={() => { void save(games.filter(item => item !== id)) }} />
            </li>
          )
        })}
      </ol>
      <PartyCatalog
        open={isCatalogOpen}
        games={games}
        current={party.current}
        catalog={catalog}
        categories={isCrew ? CREW_CATEGORIES : CATEGORIES}
        players={players}
        onChange={next => { void save(next) }}
        onClose={() => setIsCatalogOpen(false)}
      />
    </section>
  )
}
