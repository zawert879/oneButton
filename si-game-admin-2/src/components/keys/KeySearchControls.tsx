import { FC } from "react"
import { Button } from "antd"
import { client } from "@/client"
import { useAction } from "@/components/party/useAction"
import { KeySearchPhase } from "@/data"
import type { KeySearchState } from "@/types"

export const KeySearchControls: FC<{ search: KeySearchState }> = ({ search }) => {
  const { pending, run } = useAction()
  const isDone = search.phase === KeySearchPhase.Done

  return (
    <div className="flex flex-wrap justify-center gap-3">
      {!isDone && search.total > 1 && (
        <Button size="large" disabled={pending} onClick={() => { void run(() => client.skipKeySearch(), 'Не удалось пропустить игрока') }}>
          {search.phase === KeySearchPhase.Found ? 'Дальше' : 'Пропустить'}
        </Button>
      )}
      <Button size="large" disabled={pending} onClick={() => { void run(() => client.stopKeySearch(), 'Не удалось остановить поиск') }}>
        {isDone ? 'Закрыть' : 'Остановить'}
      </Button>
    </div>
  )
}
