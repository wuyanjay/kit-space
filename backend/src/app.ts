import fs from 'fs'
import path from 'path'
import Koa from 'koa'
import cors from '@koa/cors'
import { koaBody } from 'koa-body'
import helmet from 'koa-helmet'
import logger from 'koa-logger'
import serve from 'koa-static'
import { env, isProduction } from './config'
import { connectDB } from './config/database'
import { connectRedis } from './config/redis'
import { errorHandler } from './middlewares/errorHandler'
import router from './routes'

const app = new Koa()

export const dbReady = Promise.all([connectDB(), connectRedis()])

app.use(errorHandler)
app.use(helmet({ crossOriginResourcePolicy: false, contentSecurityPolicy: false }))
app.use(
  cors({
    origin: (ctx: Koa.Context) => ctx.get('Origin') || env.corsOrigin,
    credentials: true,
  })
)
app.use(logger())
app.use(
  koaBody({
    multipart: false,
    jsonStrict: false,
  })
)
app.use(async (ctx, next) => {
  if (ctx.path.startsWith('/uploads')) {
    ctx.path = ctx.path.replace(/^\/uploads/, '') || '/'
  }
  await next()
})
app.use(serve(env.uploadDir))
app.use(async (_ctx, next) => {
  await dbReady
  await next()
})
app.use(router.routes())
app.use(router.allowedMethods())

const frontendDist = path.resolve(process.cwd(), '../dist')
const rootDist = path.resolve(process.cwd(), './dist')
const staticDistDir = fs.existsSync( path.join(frontendDist, 'index.html') )
  ? frontendDist
  : fs.existsSync( path.join(rootDist, 'index.html') )
    ? rootDist
    : null

if (staticDistDir) {
  app.use(serve(staticDistDir))
  app.use(async (ctx, next) => {
    if (
      ctx.method === 'GET' &&
      !ctx.path.startsWith('/api') &&
      !ctx.path.startsWith('/uploads') &&
      ctx.accepts('html')
    ) {
      ctx.type = 'html'
      ctx.body = fs.createReadStream(path.join(staticDistDir, 'index.html'))
      return
    }
    await next()
  })
}

if (!isProduction()) {
  app.proxy = true
}

export default app
