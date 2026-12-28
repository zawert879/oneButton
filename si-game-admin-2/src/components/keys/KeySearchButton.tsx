import { FC } from "react"
import { Button, type ButtonProps } from "antd"
import { AimOutlined } from "@ant-design/icons"
import { client } from "@/client"
import { useAction } from "@/components/party/useAction"
import { useGameStore } from "@/store/game"

const ONE_LABEL = "Найти кнопку: игрок нажмёт её сам"

type KeySearchButtonProps = Pick<ButtonProps, 'size' | 'block' | 'className'> & { playerId?: string }

export const KeySearchButton: FC<KeySearchButtonProps> = ({ playerId, ...props }) => {
  const hasPlayers = useGameStore(state => state.players.length > 0)
  const { pending, run } = useAction()
  const isOne = playerId !== undefined

  return (
    <Button
      {...props}
      icon={<AimOutlined />}
      disabled={!hasPlayers}
      loading={pending}
      aria-label={isOne ? ONE_LABEL : undefined}
      title={isOne ? ONE_LABEL : undefined}
      onClick={() => { void run(() => client.startKeySearch(playerId), 'Не удалось начать поиск кнопки') }}
    >
      {isOne ? null : 'Настроить кнопки'}
    </Button>
  )
}
