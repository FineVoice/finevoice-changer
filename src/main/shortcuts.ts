import { app, globalShortcut, ipcMain } from 'electron'

// 返回注册失败（被其他程序占用）的快捷键
export function registerShortcuts(): void {
  ipcMain.handle('shortcuts:set', (e, items: { accel: string; id: string }[]): string[] => {
    globalShortcut.unregisterAll()
    const failed: string[] = []
    for (const { accel, id } of items) {
      const ok = globalShortcut.register(accel, () => {
        if (!e.sender.isDestroyed()) e.sender.send('shortcuts:slot', id)
      })
      if (!ok) failed.push(accel)
    }
    return failed
  })
  app.on('will-quit', () => globalShortcut.unregisterAll())
}
