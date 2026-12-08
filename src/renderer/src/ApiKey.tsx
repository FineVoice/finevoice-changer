import { useState } from 'react'

export function ApiKeyModal(props: {
  hasKey: boolean
  onClose: () => void
  onSaved: (has: boolean) => void
}): React.JSX.Element {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  const save = async (key: string): Promise<void> => {
    const err = await window.api.apiKeySet(key)
    if (err) return setError(err)
    props.onSaved(!!key.trim())
  }

  return (
    <div className="scrim" onMouseDown={props.onClose}>
      <form
        className="sfx-modal"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          if (value.trim()) void save(value)
        }}
      >
        <button type="button" className="sfx-close" onClick={props.onClose}>
          ×
        </button>
        <h2>FineVoice API Key</h2>
        <p className="sfx-hint">
          用于 AI 生成音效。Key 仅加密保存在本机，不会上传到其他地方。
          {props.hasKey && '当前已配置 Key，重新填写将覆盖。'}
        </p>
        <input
          type="password"
          autoFocus
          autoComplete="off"
          placeholder="粘贴你的 API Key"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setError('')
          }}
        />
        {error && <p className="sfx-hint">{error}</p>}
        <button type="submit" className="sfx-submit" disabled={!value.trim()}>
          保存
        </button>
        {props.hasKey && (
          <button type="button" className="dev-more" onClick={() => void save('')}>
            清除已保存的 Key
          </button>
        )}
      </form>
    </div>
  )
}
