// Wraps the silent NSIS payload (dist/*-payload.exe) into the custom-UI installer.
import { execSync } from 'node:child_process'
import { copyFileSync, createReadStream, createWriteStream, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { signFile } from './sign.cjs'

const root = join(import.meta.dirname, '..')
const dist = join(root, 'dist')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const payload = join(dist, `${pkg.name}-${pkg.version}-payload.exe`)

const size = (d) =>
  readdirSync(d, { withFileTypes: true }).reduce(
    (n, e) => n + (e.isDirectory() ? size(join(d, e.name)) : statSync(join(d, e.name)).size),
    0
  )

execSync('cargo build --release', { cwd: join(root, 'installer'), stdio: 'inherit' })

const out = join(dist, `FineVoice-Changer-Setup-${pkg.version}.exe`)
copyFileSync(join(root, 'installer', 'target', 'release', 'finevoice-installer.exe'), out)

const meta = Buffer.from(
  JSON.stringify({
    name: 'FineVoice Changer',
    version: pkg.version,
    installedSize: size(join(dist, 'win-unpacked'))
  })
)
const trailer = Buffer.alloc(20)
trailer.writeUInt32LE(meta.length, 0)
trailer.writeBigUInt64LE(BigInt(statSync(payload).size), 4)
trailer.write('FVPAYLD1', 12, 'ascii')

const w = createWriteStream(out, { flags: 'a' })
await pipeline(createReadStream(payload), w, { end: false })
w.write(meta)
w.end(trailer)
await new Promise((r) => w.on('finish', r))
console.log(`Installer: ${out} (${Math.round(statSync(out).size / 1048576)} MB).`)
signFile(out)
