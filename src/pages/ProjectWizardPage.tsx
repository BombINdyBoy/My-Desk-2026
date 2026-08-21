import React, { useState } from 'react'
import { 
  ChevronRight, ChevronLeft, Check, Sparkles, 
  Users, Code, Layout, Clock, FileText, Rocket,
  Plus, Trash2, ArrowRight, Target, AlertTriangle,
  Lightbulb, TrendingUp, Eye, MessageCircle
} from 'lucide-react'
import { useProjectStore } from '../core/store/projectStore'
import { useUIStore } from '../core/store/uiStore'

// Wizard Steps — redesigned for non-technical clients
const WIZARD_STEPS = [
  {
    id: 'problem',
    title: 'ปัญหา',
    icon: <AlertTriangle size={20} />,
    description: 'ปัญหาที่ต้องการแก้ไข',
  },
  {
    id: 'users',
    title: 'ผู้ใช้งาน',
    icon: <Users size={20} />,
    description: 'ใครคือผู้ใช้หลัก',
  },
  {
    id: 'data',
    title: 'ข้อมูล',
    icon: <FileText size={20} />,
    description: 'ข้อมูลที่ต้องจัดการ',
  },
  {
    id: 'features',
    title: 'ฟีเจอร์',
    icon: <Layout size={20} />,
    description: 'สิ่งที่ต้องการให้ทำได้',
  },
  {
    id: 'success',
    title: 'ความสำเร็จ',
    icon: <Target size={20} />,
    description: 'จะรู้ได้ไงว่าสำเร็จ',
  },
  {
    id: 'constraints',
    title: 'ข้อจำกัด',
    icon: <Clock size={20} />,
    description: 'เวลา งบประมาณ สิ่งที่ไม่ต้องทำ',
  },
  {
    id: 'summary',
    title: 'สรุปผล',
    icon: <Check size={20} />,
    description: 'ตรวจสอบและสร้างโปรเจกต์',
  },
]

// Pain point options (non-technical language)
const PAIN_OPTIONS = [
  { id: 'forget', label: 'ลืมนัด/งาน', icon: '⏰', desc: 'จำไม่ได้ว่าต้องทำอะไรตอนไหน' },
  { id: 'scatter', label: 'ข้อมูลกระจัดกระจาย', icon: '📱', desc: 'จดที่โน่น บันทึกที่นี่ หาไม่เจอ' },
  { id: 'no-progress', label: 'ไม่เห็นความคืบหน้า', icon: '📊', desc: 'ทำไปเรื่อย ไม่รู้ถึงไหนแล้ว' },
  { id: 'conflict', label: 'ตารางทับซ้อน', icon: '🔄', desc: 'นัดซ้อนกัน จัดลำดับไม่ถูก' },
  { id: 'money', label: 'จัดการเงินไม่ดี', icon: '💰', desc: 'ไม่รู้เงินหายไปไหน ไม่มีเงินออม' },
  { id: 'team', label: 'สื่อสารกันไม่ดี', icon: '👥', desc: 'ไม่รู้ว่าใครทำอะไรอยู่' },
  { id: 'other', label: 'อื่นๆ', icon: '💡', desc: 'ปัญหาอื่นที่ไม่ได้ระบุ' },
]

// User type options
const USER_TYPE_OPTIONS = [
  { id: 'personal', label: 'ใช้คนเดียว', icon: '👤', desc: 'แค่ผม/ดิฉัน' },
  { id: 'couple', label: 'คู่รัก', icon: '💑', desc: 'ผมกับแฟน/สามี-ภรรยา' },
  { id: 'family', label: 'ครอบครัว', icon: '👨‍👩‍👧‍👦', desc: 'พ่อแม่ลูก' },
  { id: 'small-team', label: 'ทีมเล็ก', icon: '👥', desc: '2-5 คน' },
  { id: 'big-team', label: 'ทีมใหญ่', icon: '🏢', desc: '6+ คน' },
]

// Data type options
const DATA_OPTIONS = [
  { id: 'calendar', label: 'ปฏิทิน/นัดหมาย', icon: '📅', desc: 'วัน เวลา สถานที่' },
  { id: 'tasks', label: 'งาน/ checklist', icon: '✅', desc: 'สิ่งที่ต้องทำ ทำเสร็จแล้วหรือยัง' },
  { id: 'finance', label: 'รายรับ-รายจ่าย', icon: '💰', desc: 'เงินเข้า เงินออก เงินออม' },
  { id: 'goals', label: 'เป้าหมาย', icon: '🎯', desc: 'สิ่งที่อยากทำให้สำเร็จ' },
  { id: 'notes', label: 'บันทึก/ความคิด', icon: '📝', desc: 'ไอเดีย สิ่งที่คิด ข้อมูล' },
  { id: 'people', label: 'ข้อมูลคน', icon: '👤', desc: 'ชื่อ เบอร์ ที่อยู่ ผู้ติดต่อ' },
  { id: 'files', label: 'รูป/เอกสาร', icon: '📁', desc: 'ไฟล์แนบ รูปภาพ เอกสาร' },
]

// Feature preset suggestions
const FEATURE_PRESETS = {
  calendar: [
    'ดูปฏิทินรวม的所有วัน',
    'สร้างนัดหมายใหม่',
    'เตือนก่อนถึงนัด 30 นาที',
    'เลือกวันเริ่มต้นสัปดาห์',
    'ดูแบบเดือน/สัปดาห์/วัน',
  ],
  tasks: [
    'สร้างงานใหม่',
    'ติ๊กถูกเมื่อทำเสร็จ',
    'จัดลำดับความสำคัญ',
    'กำหนดวันส่งมอบ',
    'ดูงานค้างจากหลายแหล่ง',
  ],
  finance: [
    'บันทึกรายรับ',
    'บันทึกรายจ่าย',
    'ดูสรุปรายเดือน',
    'ตั้งงบประมาณ',
    'เปรียบเทียบเดือนต่อเดือน',
  ],
  goals: [
    'ตั้งเป้าหมายพร้อมจำนวน',
    'ติดตามความคืบหน้า (%กราฟ)',
    'เปรียบเทียบของสองคน',
    'แข่งขันการออม',
    'ดูประวัติความสำเร็จ',
  ],
}

// Success criteria options
const SUCCESS_OPTIONS = [
  { id: 'daily-use', label: 'ใช้ทุกวัน', icon: '📱', desc: 'เปิดใช้เป็นนิสัย ไม่ต้องบังคับ' },
  { id: 'no-forget', label: 'ไม่ลืมอีก', icon: '🧠', desc: 'เตือนทันเวลา ไม่มีนัดหลุด' },
  { id: 'save-money', label: 'มีเงินออม', icon: '💰', desc: 'เห็นเงินออมเพิ่มขึ้นทุกเดือน' },
  { id: 'team-sync', label: 'ทีม sync', icon: '🤝', desc: 'ทุกคนรู้ว่าใครทำอะไร' },
  { id: 'visible-progress', label: 'เห็นความคืบหน้า', icon: '📊', desc: 'รู้ว่าไปถึงไหนแล้ว' },
  { id: 'stress-free', label: 'ไม่เครียด', icon: '😌', desc: 'จัดการชีวิตได้ ไม่กดดัน' },
]

// Reference app options
const REFERENCE_OPTIONS = [
  { id: 'google-calendar', label: 'Google Calendar', icon: '📅' },
  { id: 'todoist', label: 'Todoist', icon: '✅' },
  { id: 'trello', label: 'Trello', icon: '📋' },
  { id: 'notion', label: 'Notion', icon: '📝' },
  { id: 'strawberry', label: 'Strawberry (สตรอว์เบอร์รี่)', icon: '🍓' },
  { id: 'wallet-app', label: 'แอป wallet ต่างๆ', icon: '💳' },
  { id: 'none', label: 'ไม่เคยใช้', icon: '🆕' },
]

export function ProjectWizardPage() {
  const { setActivePage } = useUIStore()
  const { 
    currentProject, currentStep, wizardAnswers,
    createProject, setWizardStep, setWizardAnswer, completeWizard,
  } = useProjectStore()
  
  const [projectName, setProjectName] = useState('')
  const [projectDesc, setProjectDesc] = useState('')
  const [customFeature, setCustomFeature] = useState('')
  const [customPain, setCustomPain] = useState('')
  const [customSuccess, setCustomSuccess] = useState('')
  
  const getAnswer = (stepId: string, qId: string) =>
    wizardAnswers.find(a => a.stepId === stepId && a.questionId === qId)?.value

  const handleNext = () => {
    if (currentStep === 0 && projectName) {
      createProject(projectName, projectDesc)
    }
    if (currentStep === WIZARD_STEPS.length - 2) {
      completeWizard()
    }
    if (currentStep < WIZARD_STEPS.length - 1) {
      setWizardStep(currentStep + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 0) setWizardStep(currentStep - 1)
  }

  const handleFinish = () => setActivePage('kanban')

  const toggleMultiSelect = (stepId: string, qId: string, value: string) => {
    const current = getAnswer(stepId, qId) as string[] || []
    const updated = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value]
    setWizardAnswer({ stepId, questionId: qId, value: updated })
  }

  const selectedData = (getAnswer('data', 'types') as string[]) || []
  const suggestedFeatures = selectedData.flatMap(d => (FEATURE_PRESETS as Record<string, string[]>)[d] || [])

  const renderStepContent = () => {
    const step = WIZARD_STEPS[currentStep]
    
    switch (step.id) {
      case 'problem':
        return (
          <div className="space-y-6">
            {/* Project name */}
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                ตั้งชื่อโปรเจกต์ (ชื่อสั้นๆ จำง่าย)
              </label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="เช่น MyDesk, จัดการเงินครอบครัว..."
                className="w-full bg-surface-700 border border-surface-600 rounded-lg px-4 py-3 
                           text-white placeholder-surface-500 focus:outline-none focus:ring-2 
                           focus:ring-primary-500"
              />
            </div>

            {/* Pain points */}
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                🤔 ตอนนี้มีปัญหาอะไรที่ทำให้ไม่สบายใจ?
              </label>
              <p className="text-xs text-surface-500 mb-3">เลือกได้หลายข้อ</p>
              <div className="grid grid-cols-2 gap-3">
                {PAIN_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => toggleMultiSelect('problem', 'pains', opt.id)}
                    className={`p-3 rounded-xl border transition-all text-left ${
                      (getAnswer('problem', 'pains') as string[] || []).includes(opt.id)
                        ? 'bg-primary-600/20 border-primary-500 ring-2 ring-primary-500/50'
                        : 'bg-surface-700 border-surface-600 hover:border-surface-500'
                    }`}
                  >
                    <span className="text-xl">{opt.icon}</span>
                    <div className="text-sm font-medium text-white mt-1">{opt.label}</div>
                    <div className="text-xs text-surface-400 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
              
              {/* Custom pain input */}
              {(getAnswer('problem', 'pains') as string[] || []).includes('other') && (
                <div className="mt-3">
                  <input
                    type="text"
                    value={customPain}
                    onChange={(e) => setCustomPain(e.target.value)}
                    onBlur={() => {
                      if (customPain.trim()) {
                        setWizardAnswer({ stepId: 'problem', questionId: 'customPain', value: customPain })
                      }
                    }}
                    placeholder="บอกปัญหาที่เจอ..."
                    className="w-full bg-surface-700 border border-surface-600 rounded-lg px-4 py-2 
                               text-white placeholder-surface-500 focus:outline-none focus:ring-2 
                               focus:ring-primary-500"
                  />
                </div>
              )}
            </div>

            {/* Ideal outcome */}
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                💭 ถ้ามีเครื่องมือวิเศษ 1 อย่าง อยากได้อะไร?
              </label>
              <textarea
                value={(getAnswer('problem', 'ideal') as string) || ''}
                onChange={(e) => setWizardAnswer({ 
                  stepId: 'problem', questionId: 'ideal', value: e.target.value 
                })}
                placeholder="ไม่ต้อง technical แค่บอกว่าอยากให้มันทำอะไรได้..."
                className="w-full bg-surface-700 border border-surface-600 rounded-lg px-4 py-3 
                           text-white placeholder-surface-500 focus:outline-none focus:ring-2 
                           focus:ring-primary-500 resize-none h-24"
              />
            </div>
          </div>
        )
        
      case 'users':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                👥 มีกี่คนที่ต้องใช้ด้วยกัน?
              </label>
              <div className="grid grid-cols-2 gap-3">
                {USER_TYPE_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setWizardAnswer({ stepId: 'users', questionId: 'type', value: opt.id })}
                    className={`p-4 rounded-xl border transition-all text-left ${
                      getAnswer('users', 'type') === opt.id
                        ? 'bg-primary-600/20 border-primary-500 ring-2 ring-primary-500/50'
                        : 'bg-surface-700 border-surface-600 hover:border-surface-500'
                    }`}
                  >
                    <span className="text-2xl">{opt.icon}</span>
                    <div className="text-sm font-medium text-white mt-2">{opt.label}</div>
                    <div className="text-xs text-surface-400 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                🎭 แต่ละคนทำอะไรต่างกันไหม?
              </label>
              <textarea
                value={(getAnswer('users', 'roles') as string) || ''}
                onChange={(e) => setWizardAnswer({ 
                  stepId: 'users', questionId: 'roles', value: e.target.value 
                })}
                placeholder='เช่น "ผมจัดการเงิน แฟนดูปฏิทิน" หรือ "ไม่ต่างกัน ใช้เหมือนกัน"...'
                className="w-full bg-surface-700 border border-surface-600 rounded-lg px-4 py-3 
                           text-white placeholder-surface-500 focus:outline-none focus:ring-2 
                           focus:ring-primary-500 resize-none h-20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                🔗 มีคนนอกกลุ่มที่ต้องเห็นข้อมูลไหม?
              </label>
              <div className="flex gap-3">
                {[
                  { id: 'no', label: 'ไม่มี', desc: 'เฉพาะคนในกลุ่ม' },
                  { id: 'view', label: 'ดูได้', desc: 'ให้คนอื่นดูได้แต่แก้ไม่ได้' },
                  { id: 'edit', label: 'แก้ได้', desc: 'ให้คนอื่นแก้ไขได้ด้วย' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setWizardAnswer({ stepId: 'users', questionId: 'sharing', value: opt.id })}
                    className={`flex-1 p-3 rounded-xl border transition-all text-center ${
                      getAnswer('users', 'sharing') === opt.id
                        ? 'bg-primary-600/20 border-primary-500'
                        : 'bg-surface-700 border-surface-600 hover:border-surface-500'
                    }`}
                  >
                    <div className="text-sm font-medium text-white">{opt.label}</div>
                    <div className="text-xs text-surface-400 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )
        
      case 'data':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                📦 ข้อมูลหลักๆ มีอะไรบ้าง?
              </label>
              <p className="text-xs text-surface-500 mb-3">เลือกได้หลายข้อ — ยิ่งเลือกเยอะ ยิ่งครบ</p>
              <div className="grid grid-cols-2 gap-3">
                {DATA_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => toggleMultiSelect('data', 'types', opt.id)}
                    className={`p-3 rounded-xl border transition-all text-left ${
                      (getAnswer('data', 'types') as string[] || []).includes(opt.id)
                        ? 'bg-primary-600/20 border-primary-500 ring-2 ring-primary-500/50'
                        : 'bg-surface-700 border-surface-600 hover:border-surface-500'
                    }`}
                  >
                    <span className="text-xl">{opt.icon}</span>
                    <div className="text-sm font-medium text-white mt-1">{opt.label}</div>
                    <div className="text-xs text-surface-400 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Suggested features based on data selection */}
            {suggestedFeatures.length > 0 && (
              <div className="bg-primary-600/10 border border-primary-500/30 rounded-xl p-4">
                <div className="flex items-center gap-2 text-primary-400 text-sm font-medium mb-3">
                  <Lightbulb size={16} />
                  แนะนำฟีเจอร์จากข้อมูลที่เลือก
                </div>
                <div className="space-y-1.5">
                  {suggestedFeatures.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-surface-300">
                      <Check size={14} className="text-primary-400 flex-shrink-0" />
                      {f}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                📊 ต้องดูรายงาน/สถิติอะไรบ้าง?
              </label>
              <textarea
                value={(getAnswer('data', 'reports') as string) || ''}
                onChange={(e) => setWizardAnswer({ 
                  stepId: 'data', questionId: 'reports', value: e.target.value 
                })}
                placeholder='เช่น "อยากเห็นกราฟเงินออม" หรือ "ดูว่าเดือนไหนใช้เยอะ"...'
                className="w-full bg-surface-700 border border-surface-600 rounded-lg px-4 py-3 
                           text-white placeholder-surface-500 focus:outline-none focus:ring-2 
                           focus:ring-primary-500 resize-none h-20"
              />
            </div>
          </div>
        )
        
      case 'features':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                ✨ เพิ่มฟีเจอร์ที่ต้องการ
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customFeature}
                  onChange={(e) => setCustomFeature(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && customFeature.trim()) {
                      const features = (getAnswer('features', 'list') as string[]) || []
                      setWizardAnswer({
                        stepId: 'features', questionId: 'list', 
                        value: [...features, customFeature.trim()]
                      })
                      setCustomFeature('')
                    }
                  }}
                  placeholder="พิมพ์ชื่อฟีเจอร์ แล้วกด Enter..."
                  className="flex-1 bg-surface-700 border border-surface-600 rounded-lg px-4 py-2 
                             text-white placeholder-surface-500 focus:outline-none focus:ring-2 
                             focus:ring-primary-500"
                />
                <button
                  onClick={() => {
                    if (customFeature.trim()) {
                      const features = (getAnswer('features', 'list') as string[]) || []
                      setWizardAnswer({
                        stepId: 'features', questionId: 'list', 
                        value: [...features, customFeature.trim()]
                      })
                      setCustomFeature('')
                    }
                  }}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg 
                             transition-colors flex items-center gap-2"
                >
                  <Plus size={16} /> เพิ่ม
                </button>
              </div>
            </div>

            {/* Quick add from suggested features */}
            {suggestedFeatures.length > 0 && (
              <div>
                <label className="block text-xs text-surface-500 mb-2">กดเพิ่มจากรายการแนะนำ:</label>
                <div className="flex flex-wrap gap-2">
                  {suggestedFeatures.filter(f => !(getAnswer('features', 'list') as string[] || []).includes(f)).slice(0, 6).map((f, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        const features = (getAnswer('features', 'list') as string[]) || []
                        setWizardAnswer({ stepId: 'features', questionId: 'list', value: [...features, f] })
                      }}
                      className="px-3 py-1 bg-surface-700 hover:bg-primary-600/20 text-surface-300 
                                 hover:text-primary-400 rounded-full text-xs transition-colors border 
                                 border-surface-600 hover:border-primary-500/50"
                    >
                      + {f}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Feature list */}
            <div className="space-y-2">
              {((getAnswer('features', 'list') as string[]) || []).map((feature, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2.5 bg-surface-700 rounded-lg">
                  <span className="text-surface-500 text-sm w-6 text-center">{idx + 1}.</span>
                  <span className="flex-1 text-white text-sm">{feature}</span>
                  <button
                    onClick={() => {
                      const features = (getAnswer('features', 'list') as string[]) || []
                      setWizardAnswer({
                        stepId: 'features', questionId: 'list', 
                        value: features.filter((_, i) => i !== idx)
                      })
                    }}
                    className="p-1 text-surface-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {((getAnswer('features', 'list') as string[]) || []).length === 0 && (
                <p className="text-center text-surface-500 text-sm py-4">
                  ยังไม่มีฟีเจอร์ — พิมพ์ชื่อฟีเจอร์แล้วกด Enter หรือกดจากรายการแนะนำด้านบน
                </p>
              )}
            </div>
          </div>
        )
        
      case 'success':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                🏆 จะรู้ได้ไงว่าสำเร็จ?
              </label>
              <p className="text-xs text-surface-500 mb-3">เลือกได้หลายข้อ</p>
              <div className="grid grid-cols-2 gap-3">
                {SUCCESS_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => toggleMultiSelect('success', 'criteria', opt.id)}
                    className={`p-3 rounded-xl border transition-all text-left ${
                      (getAnswer('success', 'criteria') as string[] || []).includes(opt.id)
                        ? 'bg-primary-600/20 border-primary-500 ring-2 ring-primary-500/50'
                        : 'bg-surface-700 border-surface-600 hover:border-surface-500'
                    }`}
                  >
                    <span className="text-xl">{opt.icon}</span>
                    <div className="text-sm font-medium text-white mt-1">{opt.label}</div>
                    <div className="text-xs text-surface-400 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                📱 เคยใช้แอปอะไรที่คล้ายๆ กันไหม?
              </label>
              <p className="text-xs text-surface-500 mb-3">ช่วยให้เข้าใจสิ่งที่อยากได้มากขึ้น</p>
              <div className="flex flex-wrap gap-2">
                {REFERENCE_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => toggleMultiSelect('success', 'references', opt.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all ${
                      (getAnswer('success', 'references') as string[] || []).includes(opt.id)
                        ? 'bg-primary-600/20 border-primary-500'
                        : 'bg-surface-700 border-surface-600 hover:border-surface-500'
                    }`}
                  >
                    <span>{opt.icon}</span>
                    <span className="text-sm text-white">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                🎯 อะไรคือสิ่งสำคัญที่สุด?
              </label>
              <div className="flex gap-3">
                {[
                  { id: 'must-have', label: 'ต้องมี', desc: 'ขาดไม่ได้ ไม่งั้นไม่ใช้', color: 'text-rose-400' },
                  { id: 'nice-to-have', label: 'ดีถ้ามี', desc: 'มีก็ดี ไม่มีก็ได้', color: 'text-amber-400' },
                  { id: 'future', label: 'ค่อยว่ากัน', desc: 'ทีหลังค่อยเพิ่ม', color: 'text-emerald-400' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setWizardAnswer({ stepId: 'success', questionId: 'priority', value: opt.id })}
                    className={`flex-1 p-3 rounded-xl border transition-all text-center ${
                      getAnswer('success', 'priority') === opt.id
                        ? 'bg-primary-600/20 border-primary-500'
                        : 'bg-surface-700 border-surface-600 hover:border-surface-500'
                    }`}
                  >
                    <div className={`font-medium text-sm ${opt.color}`}>{opt.label}</div>
                    <div className="text-xs text-surface-400 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )
        
      case 'constraints':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                ⏰ ต้องการใช้เมื่อไหร่?
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: '1w', label: '1 สัปดาห์', desc: 'เร็วที่สุด' },
                  { id: '1m', label: '1 เดือน', desc: 'สมดุล' },
                  { id: '3m', label: '3 เดือน', desc: 'ไม่รีบ' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setWizardAnswer({ stepId: 'constraints', questionId: 'deadline', value: opt.id })}
                    className={`p-3 rounded-xl border transition-all text-center ${
                      getAnswer('constraints', 'deadline') === opt.id
                        ? 'bg-primary-600/20 border-primary-500'
                        : 'bg-surface-700 border-surface-600 hover:border-surface-500'
                    }`}
                  >
                    <div className="text-lg font-bold text-white">{opt.label}</div>
                    <div className="text-xs text-surface-400">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                💰 มีงบประมาณไหม?
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'free', label: 'ฟรี', desc: 'ใช้ของฟรี' },
                  { id: 'low', label: 'ไม่เกิน 1,000', desc: 'ลงทุนน้อย' },
                  { id: 'flex', label: 'ตามควร', desc: 'ยืดหยุ่นได้' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setWizardAnswer({ stepId: 'constraints', questionId: 'budget', value: opt.id })}
                    className={`p-3 rounded-xl border transition-all text-center ${
                      getAnswer('constraints', 'budget') === opt.id
                        ? 'bg-primary-600/20 border-primary-500'
                        : 'bg-surface-700 border-surface-600 hover:border-surface-500'
                    }`}
                  >
                    <div className="text-sm font-bold text-white">{opt.label}</div>
                    <div className="text-xs text-surface-400">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">
                ❌ มีอะไรที่ <span className="text-rose-400">ไม่ต้องทำ</span> ไหม?
              </label>
              <p className="text-xs text-surface-500 mb-2">ระบุสิ่งที่ไม่ต้องการ เพื่อไม่ให้ project บวม</p>
              <textarea
                value={(getAnswer('constraints', 'exclusions') as string) || ''}
                onChange={(e) => setWizardAnswer({ 
                  stepId: 'constraints', questionId: 'exclusions', value: e.target.value 
                })}
                placeholder='เช่น "ไม่ต้อง chat ในแอป" หรือ "ไม่ต้อง sync กับธนาคาร"...'
                className="w-full bg-surface-700 border border-surface-600 rounded-lg px-4 py-3 
                           text-white placeholder-surface-500 focus:outline-none focus:ring-2 
                           focus:ring-primary-500 resize-none h-24"
              />
            </div>
          </div>
        )
        
      case 'summary':
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="text-4xl mb-3">✅</div>
              <h3 className="text-lg font-semibold text-white">สรุปโปรเจกต์</h3>
              <p className="text-sm text-surface-400">ตรวจสอบข้อมูลก่อนสร้าง</p>
            </div>
            
            <div className="bg-surface-700/50 rounded-xl p-4 space-y-4">
              {/* Project name */}
              <div>
                <span className="text-xs text-surface-500">ชื่อโปรเจกต์</span>
                <p className="text-white font-medium">{currentProject?.name || projectName}</p>
              </div>
              
              {/* Problem */}
              <div>
                <span className="text-xs text-surface-500">ปัญหาที่ต้องแก้</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {((getAnswer('problem', 'pains') as string[]) || []).map(p => {
                    const opt = PAIN_OPTIONS.find(o => o.id === p)
                    return (
                      <span key={p} className="px-2 py-0.5 bg-rose-500/15 text-rose-400 rounded-lg text-xs">
                        {opt?.icon} {opt?.label || p}
                      </span>
                    )
                  })}
                </div>
              </div>

              {/* Users */}
              <div>
                <span className="text-xs text-surface-500">ผู้ใช้งาน</span>
                <p className="text-white text-sm">
                  {USER_TYPE_OPTIONS.find(u => u.id === getAnswer('users', 'type'))?.label || '-'}
                </p>
              </div>
              
              {/* Data */}
              <div>
                <span className="text-xs text-surface-500">ข้อมูลที่จัดการ</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {((getAnswer('data', 'types') as string[]) || []).map(d => {
                    const opt = DATA_OPTIONS.find(o => o.id === d)
                    return (
                      <span key={d} className="px-2 py-0.5 bg-blue-500/15 text-blue-400 rounded-lg text-xs">
                        {opt?.icon} {opt?.label || d}
                      </span>
                    )
                  })}
                </div>
              </div>

              {/* Features */}
              <div>
                <span className="text-xs text-surface-500">ฟีเจอร์ ({((getAnswer('features', 'list') as string[]) || []).length})</span>
                <div className="mt-1 space-y-1">
                  {((getAnswer('features', 'list') as string[]) || []).map((f, i) => (
                    <div key={i} className="text-sm text-surface-300">• {f}</div>
                  ))}
                </div>
              </div>

              {/* Success criteria */}
              <div>
                <span className="text-xs text-surface-500">ความสำเร็จ</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {((getAnswer('success', 'criteria') as string[]) || []).map(s => {
                    const opt = SUCCESS_OPTIONS.find(o => o.id === s)
                    return (
                      <span key={s} className="px-2 py-0.5 bg-emerald-500/15 text-emerald-400 rounded-lg text-xs">
                        {opt?.icon} {opt?.label || s}
                      </span>
                    )
                  })}
                </div>
              </div>

              {/* Constraints */}
              <div>
                <span className="text-xs text-surface-500">ข้อจำกัด</span>
                <div className="flex flex-wrap gap-2 mt-1 text-sm text-surface-300">
                  {getAnswer('constraints', 'deadline') && (
                    <span>⏰ {['1w', '1m', '3m'].findIndex(d => d === getAnswer('constraints', 'deadline')) === 0 ? '1 สัปดาห์' : getAnswer('constraints', 'deadline') === '1m' ? '1 เดือน' : '3 เดือน'}</span>
                  )}
                  {getAnswer('constraints', 'budget') && (
                    <span>💰 {getAnswer('constraints', 'budget') === 'free' ? 'ฟรี' : getAnswer('constraints', 'budget') === 'low' ? '≤1,000' : 'ตามควร'}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-primary-600/10 border border-primary-500/30 rounded-xl p-4">
              <div className="flex items-center gap-2 text-primary-400 text-sm font-medium mb-2">
                <Sparkles size={16} />
                ระบบจะสร้างให้:
              </div>
              <ul className="text-sm text-surface-300 space-y-1">
                <li>✅ Kanban Board สำหรับจัดการงาน</li>
                <li>✅ เอกสาร Requirements (ภาษาไทย)</li>
                <li>✅ แผนผัง Architecture</li>
                <li>✅ Development Roadmap</li>
                <li>✅ AI Prompt สำหรับสั่งงาน AI Agent</li>
              </ul>
            </div>
          </div>
        )
        
      default:
        return null
    }
  }
  
  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Project Wizard</h1>
          <p className="text-surface-400 text-sm">สร้างแผนงานและเอกสารอัตโนมัติ</p>
        </div>
      </div>
      
      {/* Progress Steps */}
      <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
        {WIZARD_STEPS.map((step, idx) => (
          <React.Fragment key={step.id}>
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-lg whitespace-nowrap transition-all ${
                idx === currentStep
                  ? 'bg-primary-600 text-white'
                  : idx < currentStep
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-surface-700 text-surface-500'
              }`}
            >
              {idx < currentStep ? <Check size={14} /> : step.icon}
              <span className="text-xs font-medium">{step.title}</span>
            </div>
            {idx < WIZARD_STEPS.length - 1 && (
              <ChevronRight size={14} className="text-surface-600 flex-shrink-0" />
            )}
          </React.Fragment>
        ))}
      </div>
      
      {/* Step Content */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-2xl mx-auto">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              {WIZARD_STEPS[currentStep].icon}
              {WIZARD_STEPS[currentStep].title}
            </h2>
            <p className="text-surface-400 text-sm mt-1">
              {WIZARD_STEPS[currentStep].description}
            </p>
          </div>
          {renderStepContent()}
        </div>
      </div>
      
      {/* Navigation */}
      <div className="flex items-center justify-between pt-4 border-t border-surface-700">
        <button
          onClick={handleBack}
          disabled={currentStep === 0}
          className="flex items-center gap-2 px-4 py-2 rounded-lg transition-colors
                     text-surface-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={18} /> ย้อนกลับ
        </button>
        <div className="text-sm text-surface-500">
          {currentStep + 1} / {WIZARD_STEPS.length}
        </div>
        {currentStep === WIZARD_STEPS.length - 1 ? (
          <button
            onClick={handleFinish}
            className="flex items-center gap-2 px-6 py-2 bg-emerald-600 hover:bg-emerald-700 
                       text-white rounded-lg transition-colors font-medium"
          >
            เสร็จสิ้น <ArrowRight size={18} />
          </button>
        ) : (
          <button
            onClick={handleNext}
            disabled={currentStep === 0 && !projectName}
            className="flex items-center gap-2 px-6 py-2 bg-primary-600 hover:bg-primary-700 
                       text-white rounded-lg transition-colors font-medium
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ถัดไป <ChevronRight size={18} />
          </button>
        )}
      </div>
    </div>
  )
}
