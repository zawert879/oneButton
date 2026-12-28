import { FC, useState } from "react"
import { Modal } from "antd"
import { CATEGORIES, GAMES } from "@/party/catalog"
import { PartyPreview } from "./PartyPreview"

type PartyCatalogProps = {
  open: boolean
  games: string[]
  current: string | null
  onChange: (games: string[]) => void
  onClose: () => void
}

const TABS = [{ id: '', name: 'Все' }, ...CATEGORIES]

export const PartyCatalog: FC<PartyCatalogProps> = ({ open, games, current, onChange, onClose }) => {
  const [category, setCategory] = useState('')

  const toggle = (id: string) => {
    onChange(games.includes(id) ? games.filter(item => item !== id) : [...games, id])
  }

  return (
    <Modal title="Выбор игр" open={open} onCancel={onClose} onOk={onClose} okText="Готово" cancelButtonProps={{ hidden: true }} width={960}>
      <div role="group" aria-label="Виды игр" className="mb-3 flex flex-wrap gap-2">
        {TABS.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={category === id}
            className={`cursor-pointer rounded-lg border-0 px-3 py-2 text-sm font-bold ${category === id ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-900"}`}
            onClick={() => setCategory(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 lg:grid-cols-4">
        {GAMES.filter(game => !category || game.cat === category).map(game => {
          const index = games.indexOf(game.id)
          const isChosen = index >= 0
          return (
            <li key={game.id}>
              <button
                type="button"
                aria-pressed={isChosen}
                disabled={game.id === current}
                className={`relative flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-xl border-4 border-solid bg-slate-100 p-0 text-left text-slate-900 disabled:cursor-default disabled:opacity-50 ${isChosen ? "border-red-600" : "border-transparent"}`}
                onClick={() => toggle(game.id)}
              >
                <PartyPreview gameId={game.id} className="w-full" />
                {isChosen && (
                  <span className="absolute left-1 top-1 min-w-7 rounded-lg bg-red-600 px-2 py-1 text-center text-sm font-bold text-white">{index + 1}</span>
                )}
                <span className="px-2 pt-2 text-base font-bold leading-tight">{game.name}</span>
                <span className="px-2 pb-2 pt-1 text-xs leading-snug text-slate-600">{game.key}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}
