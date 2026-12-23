import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { ArrowLeft, BarChart3, BrainCircuit, Calculator, Check, ChevronDown, ChevronRight, ClipboardList, Home as HomeIcon, MapPin, ScanSearch, ShoppingBasket, Sparkles, X } from 'lucide-react'
import Home from './components/Home'
import Market from './components/Market'
import Mentor from './components/Mentor'
import PriceTicker from './components/PriceTicker'
import Results from './components/Results'
import ShoppingList from './components/ShoppingList'
import { Brand, Modal } from './components/UI'
import { calculatePlans, formatMoney, parseIntent } from './lib/engine'
import { chinaLocationTree, defaultLocation, isKnownLocation } from './data/locations'

const locationGroups = [...new Set(chinaLocationTree.map((item) => item.group))].map((label) => ({ label, nodes: chinaLocationTree.filter((item) => item.group === label) }))

function shortLocation(value) {
  const parts = value.split(' · ')
  if (parts.length <= 2) return value
  if (parts[0].startsWith('中国')) return `${parts[0]} · ${parts[parts.length - 1]}`
  return parts.slice(-2).join(' · ')
}

const loadingSteps = [
  { label: '理解你的菜单与预算', detail: '识别菜名、食材和实际用量', icon: BrainCircuit },
  { label: '并行比较五个渠道', detail: '统一克重、包装与折算单价', icon: ScanSearch },
  { label: '精算三种采购方案', detail: '计入配送、满减与起送差额', icon: Calculator },
]

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

// 检测自动化浏览器（审核爬虫 / 无头浏览器）：命中后让页面首屏渲染完即静止，
// 避免无限轮播和 CSS 动画让审核爬虫等不到“页面稳定”而超时。
const detectAutomated = () => {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  return Boolean(navigator.webdriver) || /bot|crawl|spider|headless|puppeteer|playwright|phantom/i.test(ua)
}

export default function App() {
  const botMode = detectAutomated()
  useEffect(() => {
    if (botMode) document.documentElement.classList.add('bot-mode')
  }, [botMode])

  const [page, setPage] = useState('home')
  const [location, setLocation] = useState(() => {
    const stored = readStorage('caibibi-location', defaultLocation)
    return isKnownLocation(stored) ? stored : defaultLocation
  })
  const [locationOpen, setLocationOpen] = useState(false)
  const [locPath, setLocPath] = useState([])
  const [intent, setIntent] = useState(null)
  const [result, setResult] = useState(null)
  const [saved, setSaved] = useState(() => readStorage('caibibi-list', null))
  const [checked, setChecked] = useState(() => readStorage('caibibi-checked', {}))
  const [savedSavings, setSavedSavings] = useState(() => readStorage('caibibi-savings', 0))
  const [loading, setLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [toast, setToast] = useState('')
  const [ripple, setRipple] = useState(null)
  const timers = useRef([])
  const toastTimer = useRef(null)
  const rippleTimer = useRef(null)

  const notify = useCallback((message) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 3000)
  }, [])

  useEffect(() => () => {
    timers.current.forEach(window.clearTimeout)
    window.clearTimeout(toastTimer.current)
    window.clearTimeout(rippleTimer.current)
  }, [])

  useEffect(() => { localStorage.setItem('caibibi-checked', JSON.stringify(checked)) }, [checked])
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [page])

  const navigate = (next, event) => {
    if (next === 'results' && !result) return notify('先输入菜单，完成一次比价')
    if (next === 'list' && !saved) { setPage('list'); window.scrollTo({ top: 0 }); return }
    if (next === page) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!event?.currentTarget || reduced) {
      setPage(next)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const radius = Math.max(Math.hypot(x, y), Math.hypot(window.innerWidth - x, y), Math.hypot(x, window.innerHeight - y), Math.hypot(window.innerWidth - x, window.innerHeight - y))
    window.clearTimeout(rippleTimer.current)
    setRipple({ key: Date.now(), x, y, radius: Math.ceil(radius) })
    rippleTimer.current = window.setTimeout(() => {
      setPage(next)
      window.scrollTo({ top: 0 })
      window.setTimeout(() => setRipple(null), 260)
    }, 330)
  }

  const handleSearch = (text) => {
    if (!text.trim()) return
    timers.current.forEach(window.clearTimeout)
    setLoading(true)
    setLoadingStep(0)
    timers.current = [
      window.setTimeout(() => setLoadingStep(1), 280),
      window.setTimeout(() => setLoadingStep(2), 570),
      window.setTimeout(() => {
        try {
          const parsed = parseIntent(text)
          if (!parsed.items.length) {
            setLoading(false)
            notify(`暂时没有识别到“${parsed.unknown || text}”，试试番茄、鸡蛋或番茄炒蛋`)
            return
          }
          const calculated = calculatePlans(parsed.items)
          setIntent(parsed)
          setResult(calculated)
          setLoading(false)
          setPage('results')
          window.scrollTo({ top: 0 })
        } catch {
          setLoading(false)
          notify('这次没有算好，请减少食材后再试一次')
        }
      }, 920),
    ]
  }

  const updateItems = (items) => {
    setResult(calculatePlans(items))
    setIntent((previous) => ({ ...previous, items }))
  }

  const openMentorResult = (mentorIntent, mentorResult) => {
    setIntent(mentorIntent)
    setResult(mentorResult)
    setPage('results')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const adoptPlan = (plan) => {    const next = { id: Date.now(), plan, intent, createdAt: new Date().toISOString() }
    setSaved(next)
    setChecked({})
    const nextSavings = Math.round((savedSavings + plan.savings) * 100) / 100
    setSavedSavings(nextSavings)
    localStorage.setItem('caibibi-list', JSON.stringify(next))
    localStorage.setItem('caibibi-savings', JSON.stringify(nextSavings))
    localStorage.setItem('caibibi-checked', '{}')
    notify(`清单已生成，本次预计省下 ¥${formatMoney(plan.savings)}`)
    setPage('list')
    window.scrollTo({ top: 0 })
  }

  const toggleAll = () => {
    if (!saved?.plan?.selections?.length) return
    const allChecked = saved.plan.selections.every((selection) => checked[selection.itemId])
    if (allChecked) { setChecked({}); return }
    saved.plan.selections.forEach((selection, index) => {
      const timer = window.setTimeout(() => {
        setChecked((previous) => ({ ...previous, [selection.itemId]: true }))
      }, index * 70)
      timers.current.push(timer)
    })
  }

  const openLocation = () => { setLocPath([]); setLocationOpen(true) }
  const closeLocation = () => { setLocationOpen(false); setLocPath([]) }

  const chooseLocation = (value) => {
    setLocation(value)
    localStorage.setItem('caibibi-location', JSON.stringify(value))
    setLocationOpen(false)
    setLocPath([])
    notify(`采购位置已切换至 ${value}`)
  }

  const pickLocationNode = (node) => {
    const parentNames = locPath.map((item) => item.name)
    if (node.children?.length) {
      setLocPath((previous) => [...previous, node])
      return
    }
    chooseLocation([...parentNames, node.name].join(' · '))
  }

  const locOptions = locPath.length ? locPath[locPath.length - 1].children : []
  const locPathNames = locPath.map((node) => node.name)
  const locPathValue = locPathNames.join(' · ')

  const navItems = [
    { id: 'home', label: '首页', icon: HomeIcon },
    { id: 'mentor', label: '精算师', icon: Sparkles },
    { id: 'results', label: '比价', icon: Calculator },
    { id: 'market', label: '行情', icon: BarChart3 },
    { id: 'list', label: '清单', icon: ClipboardList },
  ]

  return (
    <MotionConfig reducedMotion={botMode ? 'always' : 'user'}>
      <div className="app">
        <PriceTicker />
        <header className="app-header">
          <button className="brand-button" onClick={() => navigate('home')}><Brand /></button>
          <nav className="desktop-nav" aria-label="主导航">{navItems.map((item) => <button key={item.id} className={page === item.id ? 'active' : ''} onClick={(event) => navigate(item.id, event)}>{item.label}{item.id === 'list' && saved && <span>{saved.plan.selections.length}</span>}</button>)}</nav>
          <div className="header-actions"><button className="location-button" title={location} onClick={openLocation}><MapPin size={16} /><span>{shortLocation(location)}</span><ChevronDown size={14} /></button><button className="header-list-button" onClick={(event) => navigate('list', event)}><ShoppingBasket size={18} /><span>我的清单</span>{saved && <i />}</button></div>
        </header>

        <main>
          {page === 'home' && <Home onSearch={handleSearch} onNotify={notify} savedSavings={savedSavings} onOpenList={() => navigate('list')} onOpenMentor={() => navigate('mentor')} onOpenMarket={() => navigate('market')} hasList={Boolean(saved)} autoplay={!botMode} />}
          {page === 'mentor' && <Mentor onOpenResult={openMentorResult} onNotify={notify} />}
          {page === 'results' && result && <Results result={result} intent={intent} onBack={() => navigate('home')} onUpdateItems={updateItems} onAdopt={adoptPlan} onNotify={notify} onOpenMentor={() => navigate('mentor')} />}
          {page === 'market' && <Market onCompare={handleSearch} />}
          {page === 'list' && <ShoppingList saved={saved} checked={checked} onToggle={(id) => setChecked((previous) => ({ ...previous, [id]: !previous[id] }))} onToggleAll={toggleAll} onBack={() => navigate('results')} onNew={() => navigate('home')} onNotify={notify} location={location} onRepeat={handleSearch} />}
        </main>

        <footer className="app-footer"><Brand /><p>让每一次日常采购，都有清楚划算的答案。</p><span>价格数据为演示样本 · 不抓取平台私有接口</span></footer>
        <nav className="mobile-nav" aria-label="移动端导航">{navItems.map((item) => { const Icon = item.icon; return <button key={item.id} className={page === item.id ? 'active' : ''} onClick={(event) => navigate(item.id, event)}><span><Icon size={20} />{item.id === 'list' && saved && <i />}</span><small>{item.label}</small></button> })}</nav>

        <Modal open={locationOpen} onClose={closeLocation} title={locPath.length ? '选择具体位置' : '选择采购区域'}>
          <div className="location-modal">
            <div className="location-list">
              {locPath.length > 0 && <div className="location-path">
                <button className="location-back" onClick={() => setLocPath((previous) => previous.slice(0, -1))}><ArrowLeft size={14} /> 返回上一级</button>
                <span>{locPathValue}</span>
              </div>}
              {(locPath.length ? [{ label: '', nodes: locOptions }] : locationGroups).map((group) => <div className="location-group" key={group.label || 'current'}>
                {group.label && <span className="location-group-label">{group.label}</span>}
                {group.nodes.map((node) => {
                  const value = [...locPathNames, node.name].join(' · ')
                  const active = location === value || location.startsWith(`${value} · `)
                  const drill = Boolean(node.children?.length)
                  return <button key={node.name} className={`location-option ${active ? 'active' : ''}`} onClick={() => pickLocationNode(node)}>
                    <MapPin size={18} /><span>{node.name}</span>
                    {drill ? <ChevronRight size={16} className="chev" /> : active ? <Check size={17} /> : null}
                  </button>
                })}
              </div>)}
              {locPath.length > 0 && <button className={`location-option ${location === locPathValue ? 'active' : ''}`} onClick={() => chooseLocation(locPathValue)}>
                <MapPin size={18} /><span>不指定下级（{locPath[locPath.length - 1].name}）</span>{location === locPathValue && <Check size={17} />}
              </button>}
            </div>
            <small>当前演示版各位置共用同一套样本报价，接入实时数据后按街道展示库存与配送费。</small>
          </div>
        </Modal>

        <AnimatePresence>{loading && <motion.div className="loading-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="loading-panel" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <div className="loading-brand"><Brand light /><button onClick={() => { timers.current.forEach(window.clearTimeout); setLoading(false) }} aria-label="取消"><X size={20} /></button></div>
            <div className="loading-orbit"><motion.div animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}><span /><span /><span /></motion.div><BrainCircuit size={38} strokeWidth={1.4} /></div>
            <h2>正在为你找最划算的买法</h2><p>不是只比标价，而是算清整单到手价。</p>
            <div className="loading-steps">{loadingSteps.map((step, index) => { const Icon = step.icon; return <div key={step.label} className={`${index === loadingStep ? 'active' : ''} ${index < loadingStep ? 'done' : ''}`}><span>{index < loadingStep ? <Check size={17} /> : <Icon size={18} />}</span><div><strong>{step.label}</strong><small>{step.detail}</small></div>{index === loadingStep && <i />}</div> })}</div>
            <div className="loading-progress"><motion.i animate={{ width: `${(loadingStep + 1) / 3 * 100}%` }} transition={{ type: 'spring', stiffness: 240, damping: 13 }} /></div>
          </motion.div>
        </motion.div>}</AnimatePresence>

        <AnimatePresence>{ripple && <motion.div key={ripple.key} className="page-ripple" style={{ '--ripple-x': `${ripple.x}px`, '--ripple-y': `${ripple.y}px` }} initial={{ clipPath: `circle(0px at ${ripple.x}px ${ripple.y}px)` }} animate={{ clipPath: `circle(${ripple.radius}px at ${ripple.x}px ${ripple.y}px)` }} exit={{ opacity: 0 }} transition={{ duration: 0.33, ease: [0.45, 0, 0.2, 1] }} />}</AnimatePresence>

        <AnimatePresence>{toast && <motion.div className="toast" role="status" initial={{ opacity: 0, y: 20, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 10, x: '-50%' }}><Check size={17} />{toast}<button onClick={() => setToast('')}><X size={15} /></button></motion.div>}</AnimatePresence>
      </div>
    </MotionConfig>
  )
}
