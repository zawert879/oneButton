import { type Middleware } from 'koa'

const OPAQUE_ORIGIN = 'null'
const API_PATH = /^\/api(\/|$)/i
const MEDIA_PATH = /^\/api\/files\//i

export const isPackPageOrigin = (origin: string | undefined): boolean => origin === OPAQUE_ORIGIN

export const refusePackPages: Middleware = async (ctx, next) => {
  if (isPackPageOrigin(ctx.get('Origin')) && API_PATH.test(ctx.path) && !MEDIA_PATH.test(ctx.path)) {
    ctx.status = 403
    ctx.body = { error: 'FORBIDDEN' }
    return
  }

  await next()
}
