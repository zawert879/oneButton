import { FC, useEffect, useRef } from "react"
import { drawPreview } from "@/party/catalog"

export const PartyPreview: FC<{ gameId: string, className?: string }> = ({ gameId, className }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (canvasRef.current) {
      drawPreview(canvasRef.current, gameId)
    }
  }, [gameId])

  return <canvas ref={canvasRef} aria-hidden className={`block aspect-video ${className ?? ""}`} />
}
