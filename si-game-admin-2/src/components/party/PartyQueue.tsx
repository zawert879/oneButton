import { FC, useCallback, useRef, useState } from "react"
import { Button } from "antd"
import { AppstoreOutlined, ArrowDownOutlined, ArrowUpOutlined, CloseOutlined, ReloadOutlined, SwapOutlined } from "@ant-design/icons"
import { client } from "@/client"
import { CATEGORIES, GAMES, gameById, randomGames } from "@/party/catalog"
import type { PartyState } from "@/types"
import { notifyError } from "@/utils/notify"
import { PartyCatalog } from "./PartyCatalog"
import { PartyPreview } from "./PartyPreview"
import { Stepper } from "./Stepper"

const categoryName = (id: string | undefined) => CATEGORIES.find(category => category.id === id)?.name

const swap = (games: string[], from: number, to: number): string[] => {
  const next = [...games]
  next[from] = games[to]
  next[to] = games[from]
  return next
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

  const pickFresh = (count: number, except: string[]): string[] => {
    const fresh = randomGames(count, [...except, ...passed])
    return fresh.length < count
      ? [...fresh, ...randomGames(count - fresh.length, [...except, ...fresh, ...(party.current ? [party.current] : [])])]
      : fresh
  }

  const resize = (count: number) => {
    void save(count < games.length ? games.slice(0, count) : [...games, ...pickFresh(count - games.length, games)])
  }

  return (
    <section aria-label={title} className="min-w-0 rounded-2xl bg-white p-3 shadow-md sm:p-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-lg font-bold sm:text-xl">{title}</h2>
        <Stepper label="Сколько игр" value={games.length} min={min} max={GAMES.length - (party.current ? 1 : 0)} onChange={resize} />
      </div>
      <div className="mb-2 grid grid-cols-3 gap-2">
        <Button className="!px-1" icon={<AppstoreOutlined />} onClick={() => setIsCatalogOpen(true)}>Выбрать</Button>
        <Button className="!px-1" icon={<SwapOutlined />} disabled={games.length < 2} onClick={() => { void save(randomOrder(games)) }}>Перемешать</Button>
        <Button className="!px-1" icon={<ReloadOutlined />} disabled={games.length === 0} onClick={() => { void save(pickFresh(games.length, [])) }}>Случайные</Button>
      </div>
      {games.length === 0 && <div className="py-6 text-center text-gray-500">Больше игр нет</div>}
      <ol className="m-0 list-none p-0">
        {games.map((id, index) => {
          const game = gameById(id)
          return (
            <li key={id} className="flex items-center gap-2 border-b border-gray-200 py-2 last:border-b-0">
              <span className="w-6 shrink-0 text-right font-bold tabular-nums text-gray-500">{passed.length + index + 1}</span>
              <PartyPreview gameId={id} className="w-16 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-base font-bold">{game?.name ?? id}</div>
                <div className="truncate text-xs text-gray-500">{categoryName(game?.cat)}</div>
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
        onChange={next => { void save(next) }}
        onClose={() => setIsCatalogOpen(false)}
      />
    </section>
  )
}
