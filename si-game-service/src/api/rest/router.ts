import Router from 'koa-router'
import { healthInfo } from '../../appInfo'
import { getLanCandidates } from '../../startupBanner'
import uploadRouter from './upload/router'
import packsRouter from './packs/router'

export const router = new Router({ prefix: '/api' })

router.get('/health', ctx => {
  ctx.set('Cache-Control', 'no-store')
  ctx.body = healthInfo()
})
router.get('/addresses', ctx => {
  ctx.set('Cache-Control', 'no-store')
  ctx.body = getLanCandidates().map(({ address }) => address)
})
router.use('/upload', uploadRouter)
router.use('/packs', packsRouter)
