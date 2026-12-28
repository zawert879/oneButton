import { FC, PropsWithChildren } from "react"
import { ConfigProvider } from "antd"
import funTheme from "@/theme/funTheme"

export const FunPage: FC<PropsWithChildren<{ className?: string }>> = ({ className, children }) => (
  <ConfigProvider theme={funTheme}>
    <div className={`fun ${className ?? ""}`}>{children}</div>
  </ConfigProvider>
)
