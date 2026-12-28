export type HtmlRole = 'viewer' | 'player' | 'showman'

export type HtmlControl =
  | { action: 'play' | 'pause' | 'answer' | 'answer-end' }
  | { action: 'set-volume', volume: number }
  | { action: 'hello', name: string, role: HtmlRole, sum?: number }

export type HtmlEvent = 'hello' | 'completed' | 'answer-right' | 'answer-wrong'

const CONTROL_TYPE = 'si:media-control'
const EVENT_TYPE = 'si:media-event'
const EVENTS: readonly string[] = ['hello', 'completed', 'answer-right', 'answer-wrong'] satisfies HtmlEvent[]

export const postHtmlControl = (frame: HTMLIFrameElement | null, control: HtmlControl): void => {
  const message = control.action === 'set-volume' ? { ...control, value: control.volume } : control
  frame?.contentWindow?.postMessage({ type: CONTROL_TYPE, ...message }, '*')
}

export const htmlEventOf = (event: MessageEvent, frame: HTMLIFrameElement | null): HtmlEvent | null => {
  if (!frame?.contentWindow || event.source !== frame.contentWindow) {
    return null
  }
  const data = event.data as { type?: unknown, event?: unknown } | null
  if (typeof data !== 'object' || data?.type !== EVENT_TYPE || typeof data.event !== 'string') {
    return null
  }
  return EVENTS.includes(data.event) ? data.event as HtmlEvent : null
}

export const releaseFrameFocus = (frame: HTMLIFrameElement | null): void => {
  if (frame && document.activeElement === frame) {
    frame.blur()
    window.focus()
  }
}
