import { FC, ReactNode } from "react"
import { Modal } from "antd"
import { KeySearchPhase } from "@/data"
import { useKeySearchInput } from "@/hooks/useKeySearchInput"
import { useGameStore } from "@/store/game"
import type { KeySearchState, Player } from "@/types"
import { keyLabel } from "@/utils/keys"
import { KeySearchControls } from "./KeySearchControls"
import { searchedName, takenText, withoutKeyText } from "./keySearchText"

const Z_INDEX = 1100

const textOf = (search: KeySearchState, players: Player[]): { title: string, text: ReactNode } => {
  const { phase, playerId, code, isSecond } = search
  const name = isSecond ? `${searchedName(players, playerId)}: вторая кнопка` : searchedName(players, playerId)
  switch (phase) {
    case KeySearchPhase.Waiting:
      return { title: name, text: 'Ждём нажатия. Подойдёт кнопка на любом устройстве, где открыта игра.' }
    case KeySearchPhase.Taken:
      return { title: name, text: <><b>{keyLabel(code)}</b>. {takenText(search, players)}</> }
    case KeySearchPhase.Found:
      return { title: name, text: <>Кнопка определена: <b>{keyLabel(code)}</b></> }
    case KeySearchPhase.Done:
      return { title: 'Готово!', text: withoutKeyText(players) }
  }
}

const Content: FC<{ search: KeySearchState }> = ({ search }) => {
  const players = useGameStore(state => state.players)
  useKeySearchInput()
  const { phase, position, total } = search
  const { title, text } = textOf(search, players)

  return (
    <div className="grid gap-4 py-2 text-center" role="status" aria-live="polite">
      {total > 1 && phase !== KeySearchPhase.Done && <div className="text-sm font-bold text-gray-500">Кнопка {position} из {total}</div>}
      <div className="break-words text-3xl font-bold">{title}</div>
      <div className="min-h-[3rem] break-words text-base">{text}</div>
      <KeySearchControls search={search} />
    </div>
  )
}

export const KeySearchModal: FC = () => {
  const search = useGameStore(state => state.keySearch)

  return (
    <Modal open={!!search} title="Поиск кнопок" zIndex={Z_INDEX} closable={false} maskClosable={false} keyboard={false} footer={null} destroyOnClose>
      {search && <Content search={search} />}
    </Modal>
  )
}
