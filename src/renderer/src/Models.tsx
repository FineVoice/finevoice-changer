import { useCallback, useEffect, useState } from 'react'
import { t } from './i18n'

interface Item {
  id: string
  file: string
  size: number
  installed: boolean
  bytes: number
  downloading: boolean
}
interface Prog {
  received: number
  total: number
  verifying?: boolean
}

const NAMES: Record<string, [string, string]> = {
  'speaker-int8': ['说话人编码器 · INT8', '体积小、速度更快，推荐'],
  'speaker-fp32': ['说话人编码器 · FP32', '精度最高，体积大']
}
const SOURCE = 'https://huggingface.co/DennisFs/MeanVC2-speaker-onnx'

const mb = (n: number): string =>
  n >= 1e9 ? `${(n / 1e9).toFixed(2)} GB` : `${Math.round(n / 1e6)} MB`

export type VoiceMode = 'online' | 'local'
const MODE_KEY = 'fv-voice-mode'
export const getVoiceMode = (): VoiceMode =>
  localStorage.getItem(MODE_KEY) === 'local' ? 'local' : 'online'

export function Models({ say }: { say: (msg: string) => void }): React.JSX.Element {
  const [items, setItems] = useState<Item[]>([])
  const [prog, setProg] = useState<Record<string, Prog>>({})
  const [mode, setMode] = useState<VoiceMode>(getVoiceMode)
  const pickMode = (m: VoiceMode): void => {
    localStorage.setItem(MODE_KEY, m)
    setMode(m)
  }

  const [folder, setFolder] = useState('')
  const refresh = useCallback(async () => {
    setItems((await window.api.modelsList()) as Item[])
    setFolder(await window.api.modelsDir())
  }, [])

  const changeDir = async (reset: boolean): Promise<void> => {
    const r = await (reset ? window.api.modelsResetDir() : window.api.modelsChooseDir())
    if (r.error) say(t(r.error))
    await refresh()
  }

  useEffect(() => {
    void refresh()
    return window.api.onModelsProgress((p) => setProg((s) => ({ ...s, [p.id]: p })))
  }, [refresh])

  const start = async (id: string): Promise<void> => {
    setItems((l) => l.map((i) => (i.id === id ? { ...i, downloading: true } : i)))
    const r = await window.api.modelsDownload(id)
    setProg((s) => {
      const { [id]: _drop, ...rest } = s
      return rest
    })
    if (r.error) say(t(r.error))
    else say(t('下载完成'))
    await refresh()
  }

  const remove = async (id: string): Promise<void> => {
    await window.api.modelsDelete(id)
    await refresh()
  }

  return (
    <div className="settings">
      <section className="set-card">
        <h3>{t('创建声音的推理方式')}</h3>
        <p className="hint">
          {mode === 'online'
            ? t('上传录音到 FineVoice 服务生成，需要登录，无需下载模型。')
            : t('录音只在本机处理，不上传、无需登录，需要先下载下方的说话人编码器。')}
        </p>
        <div className="tabs">
          <button className={mode === 'online' ? 'active' : ''} onClick={() => pickMode('online')}>
            {t('线上接口')}
          </button>
          <button className={mode === 'local' ? 'active' : ''} onClick={() => pickMode('local')}>
            {t('本地模型')}
          </button>
        </div>
      </section>
      <section className="set-card">
        <h3>{t('MeanVC2 模型')}</h3>
        <p className="hint">
          {t(
            '说话人编码器用于把参考录音转换成声音文件（.spk）。模型保存在本机，下载后会自动校验。'
          )}
        </p>
        {items.map((i) => {
          const p = prog[i.id]
          const done = i.bytes
          const pct = p
            ? Math.min(100, (p.received / p.total) * 100)
            : i.installed
              ? 100
              : (done / i.size) * 100
          const [name, desc] = NAMES[i.id] ?? [i.file, '']
          return (
            <div key={i.id} className="model-row">
              <div className="model-info">
                <b>{t(name)}</b>
                <span className="hint">
                  {t(desc)} · {mb(i.size)}
                </span>
                {(i.downloading || (!i.installed && done > 0)) && (
                  <div className="cv-bar">
                    <i style={{ width: `${pct}%` }} />
                  </div>
                )}
                {i.downloading && p && (
                  <span className="hint">
                    {p.verifying ? t('正在校验…') : `${mb(p.received)} / ${mb(p.total)}`}
                  </span>
                )}
              </div>
              <div className="model-act">
                {i.installed ? (
                  <>
                    <span className="model-ok">{t('已安装')}</span>
                    <button onClick={() => void remove(i.id)}>{t('删除')}</button>
                  </>
                ) : i.downloading ? (
                  <button onClick={() => void window.api.modelsCancel(i.id)}>{t('取消')}</button>
                ) : (
                  <>
                    <button className="primary" onClick={() => void start(i.id)}>
                      {done > 0 ? t('继续下载') : t('下载')}
                    </button>
                    {done > 0 && <button onClick={() => void remove(i.id)}>{t('删除')}</button>}
                  </>
                )}
              </div>
            </div>
          )
        })}
        <p className="hint" style={{ wordBreak: 'break-all' }}>
          {t('模型保存位置')}：{folder}
        </p>
        <div className="model-foot">
          <button onClick={() => void changeDir(false)}>{t('更改位置')}</button>
          <button onClick={() => void changeDir(true)}>{t('恢复默认')}</button>
          <button onClick={() => void window.api.modelsReveal()}>{t('打开模型文件夹')}</button>
          <a href={SOURCE} target="_blank" rel="noreferrer">
            {t('模型来源')}
          </a>
        </div>
        <p className="hint">
          {t('许可：CC BY-SA 3.0（源自 Microsoft UniSpeech）。请仅使用你本人或已获授权的声音。')}
        </p>
      </section>
    </div>
  )
}
