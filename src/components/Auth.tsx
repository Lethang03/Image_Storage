import { useMemo, useState } from 'react'
import {
  ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, LockKeyhole,
  Mail, ShieldCheck, Sparkles, UserRound
} from 'lucide-react'
import { supabase } from '../lib/supabase'

type Mode = 'login' | 'signup' | 'forgot' | 'recovery'
type Props = { onDemo: () => void; forceRecovery?: boolean }

function strength(password: string) {
  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/\d/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  return score
}

export default function Auth({ onDemo, forceRecovery = false }: Props) {
  const [mode, setMode] = useState<Mode>(forceRecovery ? 'recovery' : 'login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const passwordScore = useMemo(() => strength(password), [password])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setLoading(true)
    setMessage('')
    setErrorMessage('')

    try {
      if (mode === 'forgot') {
        const redirectTo = `${window.location.origin}/`
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
        if (error) throw error
        setMessage('Nếu email tồn tại, liên kết đặt lại mật khẩu đã được gửi.')
        return
      }

      if (mode === 'recovery') {
        if (password.length < 8) throw new Error('Mật khẩu mới cần ít nhất 8 ký tự.')
        if (password !== confirm) throw new Error('Hai mật khẩu chưa khớp.')
        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error
        setMessage('Đổi mật khẩu thành công. Bạn có thể tiếp tục sử dụng MemoryVault.')
        setTimeout(() => window.location.replace('/'), 800)
        return
      }

      if (mode === 'signup') {
        if (password.length < 8) throw new Error('Mật khẩu cần ít nhất 8 ký tự.')
        if (password !== confirm) throw new Error('Hai mật khẩu chưa khớp.')
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: fullName.trim() } },
        })
        if (error) throw error
        setMessage('Tạo tài khoản thành công. Hãy kiểm tra email nếu project bật xác nhận email.')
        return
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      if (!remember) sessionStorage.setItem('memoryvault-session-only', '1')
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không thể xử lý yêu cầu.')
    } finally {
      setLoading(false)
    }
  }

  async function googleLogin() {
    if (!supabase) return
    setErrorMessage('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setErrorMessage(error.message)
  }

  const title =
    mode === 'login' ? 'Chào mừng bạn trở lại.' :
    mode === 'signup' ? 'Tạo kho ký ức riêng.' :
    mode === 'forgot' ? 'Lấy lại tài khoản.' :
    'Đặt mật khẩu mới.'

  const subtitle =
    mode === 'login' ? 'Đăng nhập để tiếp tục đồng bộ ảnh, video và ký ức của bạn.' :
    mode === 'signup' ? 'Mỗi tài khoản có kho dữ liệu riêng, được bảo vệ bằng RLS.' :
    mode === 'forgot' ? 'Nhập email đã đăng ký. Chúng tôi sẽ gửi liên kết đặt lại mật khẩu.' :
    'Chọn mật khẩu mới đủ mạnh cho tài khoản của bạn.'

  return (
    <main className="auth-shell auth-v3">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />
      <div className="auth-grid">
        <section className="auth-showcase">
          <div className="brand auth-brand">
            <div className="brand-icon"><Sparkles size={22}/></div>
            <div><strong>MemoryVault</strong><span>AI</span></div>
          </div>

          <div className="auth-showcase-copy">
            <span className="eyebrow"><ShieldCheck size={14}/> PRIVATE MEMORY OS</span>
            <h1>Mọi ký ức của bạn.<br/><em>Riêng tư. Thông minh. Luôn ở đó.</em></h1>
            <p>Một nơi để lưu ảnh, video, tìm bằng AI, xem lại theo thời gian và đồng bộ giữa các thiết bị.</p>
          </div>

          <div className="auth-feature-pills">
            <span>🔐 Private Storage</span>
            <span>✨ AI Search</span>
            <span>📱 PWA + Mobile</span>
            <span>☁️ Auto Backup</span>
          </div>

          <div className="auth-preview-stack" aria-hidden="true">
            <div className="preview-card preview-a"><span>MEMORIES</span><b>2,486</b><small>ảnh & video</small></div>
            <div className="preview-card preview-b"><span>AI SEARCH</span><b>“biển 2026”</b><small>32 kết quả</small></div>
            <div className="preview-card preview-c"><span>BACKUP</span><b>✓</b><small>Đã đồng bộ</small></div>
          </div>
        </section>

        <section className="auth-card glass auth-card-v3">
          {(mode === 'forgot' || mode === 'recovery') && !forceRecovery && (
            <button className="auth-back" onClick={() => { setMode('login'); setMessage(''); setErrorMessage('') }}>
              <ArrowLeft size={16}/> Đăng nhập
            </button>
          )}

          <div className="auth-mobile-logo">
            <div className="brand-icon"><Sparkles size={20}/></div>
            <strong>MemoryVault <span>AI</span></strong>
          </div>

          <div className="auth-heading auth-heading-left">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>

          <form onSubmit={submit} className="auth-form">
            {mode === 'signup' && (
              <div>
                <label>Họ và tên</label>
                <div className="input-with-icon"><UserRound size={17}/><input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Tên hiển thị" required /></div>
              </div>
            )}

            {mode !== 'recovery' && (
              <div>
                <label>Email</label>
                <div className="input-with-icon"><Mail size={17}/><input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="you@example.com" autoComplete="email" required /></div>
              </div>
            )}

            {mode !== 'forgot' && (
              <div>
                <label>{mode === 'recovery' ? 'Mật khẩu mới' : 'Mật khẩu'}</label>
                <div className="input-with-icon">
                  <KeyRound size={17}/>
                  <input
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Ít nhất 8 ký tự"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    minLength={mode === 'login' ? 6 : 8}
                    required
                  />
                  <button type="button" className="password-eye" onClick={() => setShowPassword(x => !x)}>
                    {showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}
                  </button>
                </div>
                {(mode === 'signup' || mode === 'recovery') && (
                  <div className="password-strength">
                    {[0,1,2,3].map(i => <i key={i} className={passwordScore > i ? 'on' : ''}/>)}
                    <span>{['Rất yếu','Yếu','Ổn','Mạnh','Rất mạnh'][passwordScore]}</span>
                  </div>
                )}
              </div>
            )}

            {(mode === 'signup' || mode === 'recovery') && (
              <div>
                <label>Nhập lại mật khẩu</label>
                <div className="input-with-icon"><LockKeyhole size={17}/><input value={confirm} onChange={e => setConfirm(e.target.value)} type={showPassword ? 'text' : 'password'} placeholder="Nhập lại mật khẩu" required /></div>
              </div>
            )}

            {mode === 'login' && (
              <div className="auth-options">
                <label className="remember"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/><span>Ghi nhớ đăng nhập</span></label>
                <button type="button" className="inline-link" onClick={() => setMode('forgot')}>Quên mật khẩu?</button>
              </div>
            )}

            <button className="primary-btn full auth-submit" disabled={loading}>
              {loading ? <span className="mini-loader"/> : mode === 'login' ? <LockKeyhole size={17}/> : <CheckCircle2 size={17}/>}
              {loading ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập vào MemoryVault' : mode === 'signup' ? 'Tạo tài khoản' : mode === 'forgot' ? 'Gửi liên kết khôi phục' : 'Cập nhật mật khẩu'}
            </button>
          </form>

          {errorMessage && <div className="auth-alert error">{errorMessage}</div>}
          {message && <div className="auth-alert success">{message}</div>}

          {(mode === 'login' || mode === 'signup') && (
            <>
              <div className="or"><span/>hoặc<span/></div>
              <button className="google-btn" onClick={googleLogin}>
                <span className="google-g">G</span> Tiếp tục với Google
              </button>

              <p className="auth-switch">
                {mode === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}
                <button onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(''); setErrorMessage('') }}>
                  {mode === 'login' ? 'Tạo tài khoản' : 'Đăng nhập'}
                </button>
              </p>

              <button className="demo-btn subtle-demo" onClick={onDemo}>Khám phá bằng Demo Mode</button>
            </>
          )}

          <p className="privacy-note"><ShieldCheck size={12}/> Dữ liệu của mỗi tài khoản được cô lập bằng Row Level Security.</p>
        </section>
      </div>
    </main>
  )
}
