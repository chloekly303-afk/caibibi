import { useEffect, useId } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Apple, Beef, Carrot, Check, Fish, Milk, Star, Wheat, X } from 'lucide-react'

export function Brand({ compact = false, light = false }) {
  return (
    <div className={`brand ${light ? 'brand-light' : ''}`} aria-label="菜比比">
      <svg className="brand-mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect width="48" height="48" rx="15" fill="currentColor" />
        <path d="M13 21.5h22l-2.4 15H15.4l-2.4-15Z" fill="#D9F99D" />
        <path d="M18 21.5C16.8 12.2 27.8 7.8 33 10.4c-.7 7.2-5.8 11.1-15 11.1Z" fill="white" />
        <path d="M19.5 26.5v5M24 26.5v5M28.5 26.5v5" stroke="#123D31" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
      {!compact && <><span className="brand-name">菜比比</span><span className="brand-beta">比价</span></>}
    </div>
  )
}

const iconMap = { 蔬菜: Carrot, 肉蛋: Beef, 水产: Fish, 水果: Apple, 豆乳: Milk, 粮油: Wheat }

export function ItemIcon({ category, size = 20 }) {
  const Icon = iconMap[category] || Carrot
  return <span className={`item-icon item-${category}`}><Icon size={size} strokeWidth={1.8} /></span>
}

export function ChannelBadge({ channel, small = false }) {
  return <span className={`channel-badge ${small ? 'channel-small' : ''}`} style={{ '--channel': channel.color }}>{channel.short}</span>
}

export function Stars({ value = 5 }) {
  return <span className="stars" aria-label={`${value.toFixed(1)} 星`}>
    {Array.from({ length: 5 }, (_, index) => <Star key={index} size={12} fill={index < Math.round(value) ? 'currentColor' : 'none'} />)}
  </span>
}

export function StockDot({ stock, freshness }) {
  const level = stock === '仅剩少量' ? 'low' : freshness >= 4.65 ? 'fresh' : 'ok'
  const label = level === 'low' ? '仅剩少量' : level === 'fresh' ? '新鲜现货' : '库存充足'
  return <span className={`stock-dot ${level}`}><i />{label}</span>
}

export function TrendChart({ values, height = 100, dark = false, labels = false, idPrefix = 'trend' }) {
  const rawId = useId()
  const id = `${idPrefix}-${rawId.replace(/:/g, '')}`
  const width = 320
  const top = 12
  const bottom = labels ? 28 : 12
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const points = values.map((value, index) => ({
    x: index * (width / (values.length - 1)),
    y: top + (max - value) / range * (height - top - bottom),
    value,
  }))
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
  const area = `${line} L ${width} ${height - bottom} L 0 ${height - bottom} Z`
  const days = ['6天前', '5天前', '4天前', '3天前', '前天', '昨天', '今天']
  return (
    <svg className={`trend-chart ${dark ? 'trend-dark' : ''}`} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="近七日价格趋势">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity=".28" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <motion.path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }} vectorEffect="non-scaling-stroke" />
      {points.map((point, index) => index === points.length - 1 && <circle key={index} cx={point.x - 1} cy={point.y} r="4" fill="currentColor" stroke="var(--surface, #fff)" strokeWidth="2" vectorEffect="non-scaling-stroke" />)}
      {labels && points.map((point, index) => <text key={days[index]} x={point.x} y={height - 6} textAnchor={index === 0 ? 'start' : index === 6 ? 'end' : 'middle'} className="chart-label">{index % 2 === 0 || index === 6 ? days[index].replace('天前', '') : ''}</text>)}
    </svg>
  )
}

export function Modal({ open, onClose, title, children, className = '' }) {
  useEffect(() => {
    if (!open) return undefined
    const close = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', close)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', close)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  return <AnimatePresence>
    {open && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <motion.section className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={title} initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.98 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
        <header className="modal-header"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="关闭"><X size={20} /></button></header>
        {children}
      </motion.section>
    </motion.div>}
  </AnimatePresence>
}

export function CheckMark({ checked }) {
  return <span className={`checkmark ${checked ? 'checked' : ''}`}>{checked && <Check size={14} strokeWidth={3} />}</span>
}
