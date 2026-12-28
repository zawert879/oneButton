import { FC } from "react"
import { Button } from "antd"
import { MinusOutlined, PlusOutlined } from "@ant-design/icons"

type StepperProps = {
  label: string
  value: number
  min?: number
  max: number
  onChange: (value: number) => void
}

export const Stepper: FC<StepperProps> = ({ label, value, min = 0, max, onChange }) => (
  <div role="group" aria-label={label} className="flex items-center gap-2">
    <span className="text-base font-bold">{label}</span>
    <Button aria-label={`${label}: меньше`} icon={<MinusOutlined />} disabled={value <= min} onClick={() => onChange(value - 1)} />
    <span className="min-w-8 text-center text-lg font-bold tabular-nums">{value}</span>
    <Button aria-label={`${label}: больше`} icon={<PlusOutlined />} disabled={value >= max} onClick={() => onChange(value + 1)} />
  </div>
)
