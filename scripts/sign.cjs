// 鐢?Windows SDK 鐨?signtool 鍜屾彃鐫€鐨?USB Key 閲岀殑璇佷功绛惧悕锛沞lectron-builder 涓?make-installer 鍏辩敤
const { execFileSync } = require('node:child_process')
const { existsSync, readdirSync } = require('node:fs')
const { join } = require('node:path')

const SHA1 = process.env.SIGN_SHA1 || '6D912BE815A5CF3D98C6380384204A71F5E599EC'
const TIMESTAMP = process.env.SIGN_TIMESTAMP || 'http://timestamp.digicert.com'

function signtool() {
  if (process.env.SIGNTOOL) return process.env.SIGNTOOL
  const bin = 'C:\\Program Files (x86)\\Windows Kits\\10\\bin'
  const found = readdirSync(bin)
    .sort()
    .reverse()
    .map((v) => join(bin, v, 'x64', 'signtool.exe'))
    .find(existsSync)
  if (!found) throw new Error('signtool.exe not found, set SIGNTOOL')
  return found
}

function signFile(file) {
  const args = ['sign', '/fd', 'SHA256', '/sha1', SHA1, '/tr', TIMESTAMP, '/td', 'SHA256', file]
  for (let i = 1; ; i++) {
    try {
      return execFileSync(signtool(), args, { stdio: 'inherit' })
    } catch (e) {
      if (i >= 3) throw e
    }
  }
}

exports.signFile = signFile
// 主程序要在 asar 完整性写入之后再签，否则资源改动会破坏签名后的 exe
exports.default = async (config) => {
  if (/[\\/]win-unpacked[\\/]/.test(config.path)) return
  signFile(config.path)
}


