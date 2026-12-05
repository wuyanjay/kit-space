import app, { dbReady } from './app'
import { env } from './config'
import { logger } from './utils/logger'

const server = app.listen(env.port, '0.0.0.0', () => {
  logger.info(`Server running on http://0.0.0.0:${env.port}`)
})

dbReady.catch((error) => {
  logger.error('Failed to initialize database', { error })
  server.close(() => {
    process.exit(1)
  })
})
