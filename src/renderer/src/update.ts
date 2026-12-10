const SITE = 'https://finevoice.ai'

export type SiteNotice = Awaited<ReturnType<Window['api']['clientNotice']>> & object
export type AppUpdate = Awaited<ReturnType<Window['api']['clientLatestUpdate']>> & object

export const newer = (a: string, b: string): boolean => {
  const pa = a.split('.').map((x) => parseInt(x, 10) || 0)
  const pb = b.split('.').map((x) => parseInt(x, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d) return d > 0
  }
  return false
}

// 仅放行 http(s) 与站内相对路径
export const openLink = (url: string): void => {
  if (!url) return
  const full = url.startsWith('/') ? SITE + url : url
  if (/^https?:\/\//i.test(full)) window.open(full)
}
