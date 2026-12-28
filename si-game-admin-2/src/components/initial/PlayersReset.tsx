import { FC, useCallback, useState } from "react";
import { Button, Popconfirm } from "antd";
import { client } from "@/client";
import { notifyError } from "@/utils/notify";
import type { Player } from "@/types";

type Action = 'scores' | 'players'

const hasScore = ({ score, win, lose }: Player): boolean => score !== 0 || win !== 0 || lose !== 0

export const PlayersReset: FC<{ players: Player[], className?: string }> = ({ players, className }) => {
  const [pending, setPending] = useState<Action | null>(null)

  const run = useCallback(async (action: Action, request: () => Promise<void>, errorTitle: string) => {
    setPending(action)
    try {
      await request()
    } catch (error) {
      notifyError(error, errorTitle)
    } finally {
      setPending(null)
    }
  }, [])

  const resetScores = useCallback(() => {
    void run('scores', () => client.resetScores(), 'Не удалось обнулить счёт')
  }, [run])

  const resetPlayers = useCallback(() => {
    void run('players', () => client.resetPlayers(), 'Не удалось сбросить игроков')
  }, [run])

  const isScoreEmpty = !players.some(hasScore)

  return (
    <div className={`flex flex-wrap gap-2 ${className ?? ""}`}>
      <Popconfirm
        title="Обнулить счёт?"
        description="Очки и число ответов станут нулями у всех"
        okText="Обнулить"
        cancelText="Отмена"
        disabled={isScoreEmpty}
        onConfirm={resetScores}
      >
        <Button className="flex-1" disabled={isScoreEmpty} loading={pending === 'scores'}>Обнулить счёт</Button>
      </Popconfirm>
      <Popconfirm
        title="Сбросить игроков?"
        description="Имена, кнопки и очки удалятся у всех"
        okText="Сбросить"
        cancelText="Отмена"
        okButtonProps={{ danger: true }}
        disabled={players.length === 0}
        onConfirm={resetPlayers}
      >
        <Button danger className="flex-1" disabled={players.length === 0} loading={pending === 'players'}>Сбросить игроков</Button>
      </Popconfirm>
    </div>
  )
}
