const { join } = require('node:path')
const { signFile } = require('./sign.cjs')

exports.default = async (ctx) => {
  if (ctx.electronPlatformName !== 'win32') return
  signFile(join(ctx.appOutDir, 'finevoice-changer.exe'))
}
