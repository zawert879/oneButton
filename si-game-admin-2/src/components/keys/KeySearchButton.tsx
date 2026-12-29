import { FC } from "react"
import { Button, type ButtonProps } from "antd"
import { AimOutlined } from "@ant-design/icons"
import { client } from "@/client"
import { useAction } from "@/components/party/useAction"
import { useGameStore } from "@/store/game"

const ONE_LABEL = "Найти кнопку: игрок нажмёт её сам"
const SECOND_LABEL = "Найти вторую кнопку: игрок нажмёт её сам"

type KeySearchButtonProps = Pick<ButtonProps, 'size' | 'block' | 'className'> & { playerId?: string, isSecond?: boolean }

export const KeySearchButton: FC<KeySearchButtonProps> = ({ playerId, isSecond, ...props }) => {
  const hasPlayers = useGameStore(state => state.players.length > 0)
  const { pending, run } = useAction()
  const isOne = playerId !== undefined
  const label = isSecond ? SECOND_LABEL : ONE_LABEL

  return (
    <Button
      {...props}
      icon={<AimOutlined />}
      disabled={!hasPlayers}
      loading={pending}
      aria-label={isOne ? label : undefined}
      title={isOne ? label : undefined}
      onClick={() => { void run(() => client.startKeySearch(playerId, isSecond), 'Не удалось начать поиск кнопки') }}
    >
      {isOne ? null : 'Настроить кнопки'}
    </Button>
  )
}
