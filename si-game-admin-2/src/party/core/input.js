const noop = () => undefined

let handlers = { press: noop, release: noop }

export let now = 0

export const setNow = time => {
  now = time
}

export const bindInput = next => {
  handlers = next ?? { press: noop, release: noop }
}

export const press = (i, at = now) => handlers.press(i, at)

export const release = i => handlers.release(i)

export const tapFor = (p, seconds) => {
  press(p.i)
  p.up = seconds
}

export const tap = p => tapFor(p, 0.07)

export const hold = (p, isDown) => {
  if (isDown === p.down) return
  if (isDown) press(p.i)
  else release(p.i)
}
