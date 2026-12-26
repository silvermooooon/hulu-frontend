import { Avatar } from '../agent/avatar'
import { Dialog, Icon } from '../ui'
import './preferences.css'
import { AppearanceOptions } from '../glass/appearance'

type PreferencesProps = {
  close: () => void
  logout: () => void
  enterToSend: boolean
  setEnterToSend: (value: boolean) => void
}

export function Preferences({ close, logout, enterToSend, setEnterToSend }: PreferencesProps) {
  return (
    <Dialog title="设置" className="preferences" close={close}>
      <div className="pref-account">
        <span className="pref-portrait" aria-hidden="true">我</span>
        <div>演示账户<small>个人工作区</small></div>
        <button onClick={logout}><Icon name="logout" size={16} />退出登录</button>
      </div>
      <AppearanceOptions/>
      <fieldset className="pref-keys">
        <legend>发送消息</legend>
        <label>
          <input type="radio" name="send-key" checked={enterToSend} onChange={() => setEnterToSend(true)} />
          <span>按 Enter 发送<small>按 Shift + Enter 换行</small></span>
        </label>
        <label>
          <input type="radio" name="send-key" checked={!enterToSend} onChange={() => setEnterToSend(false)} />
          <span>按 ⌘ + Enter 或 Ctrl + Enter 发送<small>按 Enter 换行</small></span>
        </label>
      </fieldset>
    </Dialog>
  )
}

export function Login({ login }: { login: () => void }) {
  return (
    <main className="hulu-login">
      <Avatar status="idle" size={96} />
      <h1>欢迎使用 Hulu</h1>
      <button onClick={login}>使用演示账户登录</button>
    </main>
  )
}
