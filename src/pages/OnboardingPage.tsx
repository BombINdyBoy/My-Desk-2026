// OnboardingPage.tsx - หน้าเริ่มต้นใช้งาน
// ออกแบบง่ายๆ สำหรับผู้ใช้ทั่วไป

import React, { useState } from 'react'
import { 
  Wallet, Calendar, Bot, Users, 
  ChevronRight, Check, Star, Smartphone
} from 'lucide-react'
import { useUIStore } from '../core/store/uiStore'
import { useAuthStore } from '../core/store/authStore'

// ========== Steps ==========
const STEPS = [
  {
    id: 'welcome',
    title: 'ยินดีต้อนรับ!',
    subtitle: 'MyDesk - เลขาการเงินส่วนตัว',
    description: 'แอพจัดการการเงินง่ายๆ สำหรับทุกคนในครอบครัว',
    icon: '💰',
    color: '#10b981',
  },
  {
    id: 'family',
    title: 'ใช้ร่วมกันในครอบครัว',
    subtitle: 'ทุกคนเห็นข้อมูลเดียวกัน',
    description: 'บันทึกรายการผ่านแอพ หรือ LINE Bot ข้อมูลเชื่อมต่อกัน',
    icon: '👨‍👩‍👧‍👦',
    color: '#3b82f6',
  },
  {
    id: 'easy',
    title: 'ง่ายแค่ 3 ขั้นตอน',
    subtitle: 'พิมพ์เสร็จก็เสร็จ',
    description: '1. กดปุ่ม "+"\n2. พิมพ์รายการ\n3. กดบันทึก',
    icon: '⚡',
    color: '#f59e0b',
  },
  {
    id: 'ready',
    title: 'พร้อมใช้งาน!',
    subtitle: 'เริ่มบันทึกรายการแรก',
    description: 'ลองพิมพ์ "ซื้อกาแฟ 65" ดูสิ!',
    icon: '🚀',
    color: '#8b5cf6',
  },
]

// ========== Main Component ==========
export function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(0)
  const { setActivePage } = useUIStore()
  const { user } = useAuthStore()

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      // เสร็จสิ้น onboarding → ไปหน้าหลัก
      // Mark onboarding as completed
      localStorage.setItem('mydesk-onboarding-completed', 'true')
      setActivePage('home')
    }
  }

  const handleSkip = () => {
    // Mark onboarding as completed
    localStorage.setItem('mydesk-onboarding-completed', 'true')
    setActivePage('home')
  }

  const step = STEPS[currentStep]

  return (
    <div className="h-full flex flex-col bg-surface-900">
      {/* Header */}
      <div className="p-4 flex items-center justify-between">
        <div className="text-sm text-surface-400">
          {currentStep + 1} / {STEPS.length}
        </div>
        <button
          onClick={handleSkip}
          className="text-sm text-surface-400 hover:text-white"
        >
          ข้าม →
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6">
        {/* Icon */}
        <div 
          className="w-24 h-24 rounded-3xl flex items-center justify-center mb-6 text-5xl"
          style={{ backgroundColor: step.color + '20' }}
        >
          {step.icon}
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-white text-center mb-2">
          {step.title}
        </h1>

        {/* Subtitle */}
        <p className="text-lg text-surface-300 text-center mb-4">
          {step.subtitle}
        </p>

        {/* Description */}
        <div className="text-sm text-surface-400 text-center whitespace-pre-line max-w-sm">
          {step.description}
        </div>

        {/* Special content for step 3 (ready) */}
        {step.id === 'ready' && (
          <div className="mt-6 p-4 bg-surface-800 rounded-2xl border border-surface-700 w-full max-w-sm">
            <p className="text-xs text-surface-400 mb-2 text-center">ลองพิมพ์:</p>
            <div className="bg-surface-700 rounded-xl p-3 text-center">
              <p className="text-white font-medium">"ซื้อกาแฟ 65"</p>
            </div>
            <p className="text-xs text-surface-500 mt-2 text-center">
              💡 ระบบจะแปลงให้อัตโนมัติ
            </p>
          </div>
        )}
      </div>

      {/* Progress Dots */}
      <div className="flex justify-center gap-2 mb-6">
        {STEPS.map((_, i) => (
          <div
            key={i}
            className={`w-2 h-2 rounded-full transition-all ${
              i === currentStep 
                ? 'w-6 bg-primary-500' 
                : i < currentStep 
                  ? 'bg-primary-500/50' 
                  : 'bg-surface-600'
            }`}
          />
        ))}
      </div>

      {/* Button */}
      <div className="p-6">
        <button
          onClick={handleNext}
          className="w-full py-4 bg-primary-600 hover:bg-primary-700 text-white rounded-2xl font-medium transition-colors flex items-center justify-center gap-2"
        >
          {currentStep < STEPS.length - 1 ? (
            <>
              ถัดไป
              <ChevronRight size={18} />
            </>
          ) : (
            <>
              เริ่มใช้งาน!
              🚀
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export default OnboardingPage
