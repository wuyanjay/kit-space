import { execSync, spawn } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const backendDir = path.resolve(__dirname, '../backend')
const BACKEND_PORT = 8848

try {
  execSync(`fuser -k ${BACKEND_PORT}/tcp 2>/dev/null || true`, { stdio: 'ignore' })
} catch {
  // Ignore if fuser is unavailable or no process was bound
}

function waitForPort(port, host = '127.0.0.1', timeoutMs = 20000) {
  const start = Date.now()
  return new Promise((resolve) => {
    function check() {
      const socket = net.createConnection({ port, host })
      socket.once('connect', () => {
        socket.destroy()
        resolve(true)
      })
      socket.once('error', () => {
        socket.destroy()
        if (Date.now() - start >= timeoutMs) {
          resolve(false)
          return
        }
        setTimeout(check, 150)
      })
    }
    check()
  })
}

const backendProc = spawn('npx', ['tsx', 'src/server.ts'], {
  cwd: backendDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    PORT: String(BACKEND_PORT),
  },
})

let frontendProc = null

waitForPort(BACKEND_PORT).then(() => {
  frontendProc = spawn('npx', ['vite', '--port=3000', '--host=0.0.0.0'], {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    env: process.env,
  })
})

function cleanup() {
  backendProc.kill('SIGTERM')
  if (frontendProc) {
    frontendProc.kill('SIGTERM')
  }
}

process.on('SIGINT', () => {
  cleanup()
  process.exit(0)
})

process.on('SIGTERM', () => {
  cleanup()
  process.exit(0)
})

