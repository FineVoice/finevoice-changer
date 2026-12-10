import { useEffect, useState } from 'react'
import { t } from './i18n'
import { openLink } from './update'

// 应用内下载并安装更新；不支持或失败时回退为打开下载页
export function UpdateButton({
  link,
  className,
  say
}: {
  link: string
  className: string
  say: (msg: string, ms?: number) => void
}): React.JSX.Element {
  const [state, setState] = useState<'idle' | 'busy' | 'ready'>('idle')
  const [pct, setPct] = useState(0)

  useEffect(() => window.api.onUpdaterProgress(setPct), [])

  const click = async (): Promise<void> => {
    if (state === 'busy') return
    if (state === 'ready') return void window.api.updaterInstall()
    setPct(0)
    setState('busy')
    if (await window.api.updaterDownload(link)) return setState('ready')
    setState('idle')
    say(t('自动更新失败，已打开下载页'), 3000)
    openLink(link)
  }

  return (
    <button className={className} disabled={state === 'busy'} onClick={() => void click()}>
      {state === 'busy'
        ? t('下载中 {p}%', { p: pct })
        : state === 'ready'
          ? t('重启并安装')
          : t('立即更新')}
    </button>
  )
}
