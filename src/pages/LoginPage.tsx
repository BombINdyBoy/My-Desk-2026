import React, { useState } from 'react'
import { useAuthStore, SocialProvider } from '../core/store/authStore'

const providers: Array<{
  id: SocialProvider
  name: string
  icon: React.ReactNode
  color: string
  hoverColor: string
  textColor: string
}> = [
  {
    id: 'google',
    name: 'เข้าสู่ระบบด้วย Google',
    color: 'bg-white',
    hoverColor: 'hover:bg-gray-100',
    textColor: 'text-gray-800',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
      </svg>
    )
  },
  {
    id: 'line',
    name: 'เข้าสู่ระบบด้วย LINE',
    color: 'bg-[#00B900]',
    hoverColor: 'hover:bg-[#00A000]',
    textColor: 'text-white',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63h2.386c.349 0 .63.285.63.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63.349 0 .631.285.631.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.281.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314"/>
      </svg>
    )
  },
  {
    id: 'facebook',
    name: 'เข้าสู่ระบบด้วย Facebook',
    color: 'bg-[#1877F2]',
    hoverColor: 'hover:bg-[#166FE5]',
    textColor: 'text-white',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
      </svg>
    )
  },
  {
    id: 'tiktok',
    name: 'เข้าสู่ระบบด้วย TikTok',
    color: 'bg-black',
    hoverColor: 'hover:bg-gray-900',
    textColor: 'text-white',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
      </svg>
    )
  }
]

export function LoginPage() {
  const { loginWithProvider, loginOffline, isLoading, error } = useAuthStore()
  const [hoveredProvider, setHoveredProvider] = useState<SocialProvider | null>(null)

  const handleLogin = async (provider: SocialProvider) => {
    await loginWithProvider(provider)
  }

  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo & Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl 
                          bg-gradient-to-br from-primary-500 to-secondary-500 
                          shadow-lg shadow-primary-500/25 mb-4">
            <span className="text-3xl font-bold text-white">M</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">MyDesk</h1>
          <p className="text-surface-400">Personal Productivity & Family Finance</p>
        </div>

        {/* Login Card */}
        <div className="bg-surface-800 rounded-2xl border border-surface-700 p-8 shadow-xl">
          <h2 className="text-xl font-semibold text-white text-center mb-2">ยินดีต้อนรับ</h2>
          <p className="text-surface-400 text-center text-sm mb-6">
            เข้าสู่ระบบเพื่อเริ่มใช้งาน MyDesk
          </p>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-danger/10 border border-danger/30 rounded-lg text-danger text-sm text-center">
              {error}
            </div>
          )}

          {/* Social Login Buttons */}
          <div className="space-y-3">
            {providers.map((provider) => (
              <button
                key={provider.id}
                onClick={() => handleLogin(provider.id)}
                disabled={isLoading}
                onMouseEnter={() => setHoveredProvider(provider.id)}
                onMouseLeave={() => setHoveredProvider(null)}
                className={`
                  w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl
                  font-medium transition-all duration-200 
                  ${provider.color} ${provider.hoverColor} ${provider.textColor}
                  ${isLoading ? 'opacity-50 cursor-not-allowed' : 'active:scale-[0.98]'}
                  shadow-sm hover:shadow-md
                `}
              >
                {provider.icon}
                <span>{provider.name}</span>
                {isLoading && hoveredProvider === provider.id && (
                  <svg className="animate-spin ml-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                  </svg>
                )}
              </button>
            ))}
          </div>

          {/* Divider */}
          <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-surface-700" />
            <span className="text-surface-500 text-xs">หรือ</span>
            <div className="flex-1 h-px bg-surface-700" />
          </div>

          {/* Offline Mode */}
          <button
            onClick={() => loginOffline()}
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl
                       bg-surface-700 hover:bg-surface-600 text-surface-300 hover:text-white
                       font-medium transition-all duration-200 active:scale-[0.98]"
          >
            <span>ใช้งานแบบออฟไลน์</span>
          </button>
        </div>

        {/* Footer */}
        <p className="text-center text-surface-500 text-xs mt-6">
          MyDesk v1.0.0 • Desktop Productivity App
        </p>
      </div>
    </div>
  )
}
