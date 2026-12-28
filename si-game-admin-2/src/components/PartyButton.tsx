import { FC } from "react"
import { Button, type ButtonProps } from "antd"
import Router from "next/router"
import { NO_BUZZER_ATTRIBUTE } from "@/hooks/useKeyPress"

const noBuzzer = { [NO_BUZZER_ATTRIBUTE]: "" }

export const PartyButton: FC<Pick<ButtonProps, 'block' | 'className'>> = props => (
  <Button {...noBuzzer} {...props} size="large" onClick={() => { void Router.push('/party') }}>
    Одна кнопка: игры на компанию
  </Button>
)
