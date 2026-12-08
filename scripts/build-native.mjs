import { execSync } from 'node:child_process'
import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(import.meta.dirname, '..', 'native')
execSync('cargo build --release', { cwd: dir, stdio: 'inherit' })

const lib = { win32: 'finevoice_native.dll', darwin: 'libfinevoice_native.dylib' }[process.platform]
if (!lib) throw new Error(`Unsupported platform: ${process.platform}`)

mkdirSync(join(dir, 'dist'), { recursive: true })
copyFileSync(join(dir, 'target', 'release', lib), join(dir, 'dist', 'finevoice_native.node'))
console.log('Native module built: native/dist/finevoice_native.node')
