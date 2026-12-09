import { app, BrowserWindow, ipcMain, safeStorage, shell } from 'electron'
import { createHash, randomBytes } from 'crypto'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'fs'
import { createServer, Server } from 'http'
import { AddressInfo } from 'net'
import { join } from 'path'
import icon from '../../resources/icon.png?asset'

import { OAUTH_CLIENT_ID as CLIENT_ID, OAUTH_SITE as SITE } from './config'
const TIMEOUT_MS = 5 * 60_000

export interface AuthUser {
  uid: string
  name: string
  email: string
  avatar: string
}
interface Session {
  accessToken: string
  agentToken: string
  user: AuthUser
}

const file = (): string => join(app.getPath('userData'), 'auth.bin')
let cached: Session | null | undefined
let cancel: (() => void) | null = null

function load(): Session | null {
  if (cached !== undefined) return cached
  try {
    cached =
      existsSync(file()) && safeStorage.isEncryptionAvailable()
        ? (JSON.parse(safeStorage.decryptString(readFileSync(file()))) as Session)
        : null
  } catch {
    cached = null
  }
  return cached
}

export const getToken = (): string | null => load()?.agentToken || load()?.accessToken || null

export function clearAuth(): void {
  cached = null
  if (existsSync(file())) unlinkSync(file())
}

// 本地令牌已先清除，撤销失败只提示、不阻塞退出
async function revoke(token: string): Promise<string | null> {
  try {
    const resp = await fetch(`${SITE}/oauth/revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        token,
        token_type_hint: 'access_token',
        client_id: CLIENT_ID
      }),
      signal: AbortSignal.timeout(10_000)
    })
    return resp.ok ? null : `令牌撤销失败（${resp.status}）`
  } catch {
    return '令牌撤销失败：网络异常'
  }
}

const b64 = (b: Buffer): string => b.toString('base64url')
const str = (v: unknown): string => (typeof v === 'string' ? v : '')

const page = (ok: boolean): string => {
  const color = ok ? '#2ee6a6' : '#ff6b6b'
  const icon = ok ? 'M5 13l4 4L19 7' : 'M6 6l12 12M18 6L6 18'
  const title = ok ? 'You\u2019re signed in' : 'Sign-in cancelled'
  const text = ok
    ? 'Authorization successful. You can close this tab and return to FineVoice Changer.'
    : 'Authorization was not completed. You can close this tab and try again from the app.'
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FineVoice Changer</title><link rel="icon" href="/icon.png"><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 0,#12261f,#0b0d10 60%);color:#e8edf2;font-family:-apple-system,'Segoe UI',Roboto,sans-serif}.card{width:min(420px,90vw);padding:40px 32px;text-align:center;background:#14171c;border:1px solid #232830;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.5)}.brand{font-size:13px;font-weight:700;letter-spacing:.18em;color:#9aa4af;margin-bottom:28px}.ic{width:64px;height:64px;margin:0 auto 20px;border-radius:50%;border:2px solid ${color};display:flex;align-items:center;justify-content:center}h1{font-size:22px;margin:0 0 10px}p{margin:0;font-size:14px;line-height:1.6;color:#9aa4af}</style><body><div class="card"><div class="brand"><img src="/icon.png" alt="" width="56" height="56"></div><div class="ic"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${icon}"/></svg></div><h1>${title}</h1><p>${text}</p></div><script>setTimeout(function(){window.close()},800)</script></body></html>`
}

type Result = { user?: AuthUser; error?: string }

function login(): Promise<Result> {
  cancel?.()
  const verifier = b64(randomBytes(32))
  const challenge = b64(createHash('sha256').update(verifier).digest())
  const state = b64(randomBytes(32))

  return new Promise<Result>((resolve) => {
    let server: Server | null = null
    let redirectUri = ''
    let done = false
    const finish = (r: Result): void => {
      if (done) return
      done = true
      clearTimeout(timer)
      server?.close()
      if (cancel === abort) cancel = null
      resolve(r)
    }
    const abort = (): void => finish({ error: '已取消登录' })
    cancel = abort
    const timer = setTimeout(() => finish({ error: '登录超时，请重试' }), TIMEOUT_MS)

    server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1')
      if (req.method === 'GET' && url.pathname === '/icon.png') {
        res.writeHead(200, { 'Content-Type': 'image/png' }).end(readFileSync(icon))
        return
      }
      if (req.method !== 'GET' || url.pathname !== '/callback') {
        res.writeHead(404).end()
        return
      }
      if (url.searchParams.get('state') !== state) {
        res.writeHead(400).end('Invalid state')
        return
      }
      const code = url.searchParams.get('code')
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(page(!!code))
      if (!code) return finish({ error: '已取消登录' })
      void exchange(code).then(finish)
    })

    async function exchange(code: string): Promise<Result> {
      try {
        const resp = await fetch(`${SITE}/oauth/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            code_verifier: verifier,
            redirect_uri: redirectUri,
            client_id: CLIENT_ID
          }),
          signal: AbortSignal.timeout(30_000)
        })
        const body = (await resp.json().catch(() => null)) as Record<string, unknown> | null
        const u = body?.user as Record<string, unknown> | undefined
        if (!resp.ok || !body || !str(body.access_token) || !u) {
          return { error: resp.status === 400 ? '授权已失效，请重新登录' : `登录失败（${resp.status}）` }
        }
        const user: AuthUser = {
          uid: String(u.uid ?? ''),
          name: str(u.name),
          email: str(u.email),
          avatar: str(u.avatar)
        }
        if (!safeStorage.isEncryptionAvailable()) return { error: '当前系统不支持安全存储，无法保存登录状态' }
        const session: Session = {
          accessToken: str(body.access_token),
          agentToken: str(body.agent_token),
          user
        }
        writeFileSync(file(), safeStorage.encryptString(JSON.stringify(session)))
        cached = session
        return { user }
      } catch {
        return { error: '网络异常，请检查网络后重试' }
      }
    }

    server.on('error', () => finish({ error: '无法启动本地登录服务' }))
    server.listen(0, '127.0.0.1', () => {
      redirectUri = `http://127.0.0.1:${(server!.address() as AddressInfo).port}/callback`
      const u = new URL(`${SITE}/oauth/authorize`)
      u.search = new URLSearchParams({
        client_id: CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: 'code',
        code_challenge: challenge,
        code_challenge_method: 'S256',
        state
      }).toString()
      void shell.openExternal(u.toString())
    })
  }).then((r) => {
    if (r.user) BrowserWindow.getAllWindows()[0]?.focus()
    return r
  })
}

export function registerAuth(): void {
  ipcMain.handle('auth:status', () => load()?.user ?? null)
  ipcMain.handle('auth:login', () => login())
  ipcMain.handle('auth:cancel', () => cancel?.())
  ipcMain.handle('auth:logout', async (): Promise<{ error?: string }> => {
    const token = load()?.accessToken
    clearAuth()
    const error = token ? await revoke(token) : null
    return error ? { error } : {}
  })
}
