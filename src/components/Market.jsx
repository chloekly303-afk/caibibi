import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, Bell, BellRing, Flame, Lightbulb, Search, SlidersHorizontal, Trash2, TrendingDown } from 'lucide-react'
import { CHANNELS, INGREDIENTS, cookModeOf, getChannel, getDeals, getOffers, getTrend, shelfLifeOf } from '../data/catalog'
import { formatMoney } from '../lib/engine'
import { ChannelBadge, ItemIcon, StockDot, TrendChart } from './UI'

const categories = ['全部', '蔬菜', '肉蛋', '水产', '水果', '豆乳', '粮油']
const cookModes = ['全部', '需开火', '免开火']

export default function Market({ onCompare }) {
  const deals = useMemo(() => getDeals(), [])
  const [category, setCategory] = useState('全部')
  const [cook, setCook] = useState('全部')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(deals[0].item.id)
  const [targetPrice, setTargetPrice] = useState('')
  const [dragging, setDragging] = useState(false)
  const [ghost, setGhost] = useState(null)
  const trackRef = useRef(null)
  const [alerts, setAlerts] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('caibibi-alerts'))
      return Array.isArray(saved) ? saved : []
    } catch { return [] }
  })
  const selected = deals.find((deal) => deal.item.id === selectedId) || deals[0]
  const trend = getTrend(selected.item.id)
  const offers = [...getOffers(selected.item.id)].sort((a, b) => a.unitPrice - b.unitPrice)
  const average = offers.reduce((sum, offer) => sum + offer.unitPrice, 0) / offers.length
  const filtered = deals.filter((deal) => (category === '全部' || deal.item.category === category) && (cook === '全部' || cookModeOf(deal.item) === cook) && (!query || [deal.item.name, ...deal.item.aliases].some((name) => name.includes(query))))
  const suggested = Number((offers[0].unitPrice * 0.95).toFixed(2))
  const sliderMin = Math.max(0.5, Math.floor(offers[0].unitPrice * 0.5 * 10) / 10)
  const sliderMax = Math.ceil(offers[0].unitPrice * 1.6 * 10) / 10
  const sliderValue = Math.min(sliderMax, Math.max(sliderMin, Number(targetPrice) || suggested))
  const sliderPct = sliderMax > sliderMin ? (sliderValue - sliderMin) / (sliderMax - sliderMin) * 100 : 0
  const unitLabel = selected.item.unit === 'g' ? '500g' : selected.item.pieceUnit
  const weekChange = Math.round((trend[trend.length - 1] - trend[0]) / trend[0] * 1000) / 10
  const advice = weekChange > 2
    ? `近 7 天涨了 ${weekChange}%，建议先少买一点，等价格回落再囤。`
    : weekChange < -2
      ? `近 7 天降了 ${Math.abs(weekChange)}%，正是补货的时候，可以按一周的量买。`
      : '近 7 天基本平稳，按平时用量买就行，不用刻意囤。'
  const seasonal = useMemo(() => {
    const ids = ['potato', 'carrot', 'wintermelon', 'rice', 'onion']
    return deals.filter((deal) => ids.includes(deal.item.id)).sort((a, b) => b.drop - a.drop).slice(0, 3)
  }, [deals])

  useEffect(() => {
    localStorage.setItem('caibibi-alerts', JSON.stringify(alerts))
  }, [alerts])

  const addAlert = () => {
    const target = Number(targetPrice) || suggested
    if (!(target > 0)) return
    setAlerts((list) => [{ id: selected.item.id, target: Number(target.toFixed(2)) }, ...list.filter((entry) => entry.id !== selected.item.id)].slice(0, 6))
    setTargetPrice('')
  }

  const updateFromPointer = (event) => {
    const track = trackRef.current
    if (!track) return
    const rect = track.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    setTargetPrice(String(Math.round((sliderMin + ratio * (sliderMax - sliderMin)) * 10) / 10))
  }

  const releaseSlider = () => {
    setDragging(false)
    setTargetPrice((current) => {
      const value = Number(current) || suggested
      return String(Math.min(sliderMax, Math.max(sliderMin, Math.round(value * 2) / 2)))
    })
  }

  const nudgeSlider = (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    const step = event.key === 'ArrowRight' ? 0.5 : -0.5
    setTargetPrice(String(Math.min(sliderMax, Math.max(sliderMin, Math.round((sliderValue + step) * 2) / 2))))
  }

  const removeAlert = (row, event) => {
    const chip = event.currentTarget.closest('.alert-chip')
    if (chip) {
      const rect = chip.getBoundingClientRect()
      setGhost({ key: Date.now(), name: row.name, rect, tx: window.innerWidth - 74, ty: window.innerHeight - 128 })
      window.setTimeout(() => setGhost(null), 760)
    }
    setAlerts((list) => list.filter((entry) => entry.id !== row.id))
  }

  const alertRows = alerts.map((alert) => {
    const deal = deals.find((entry) => entry.item.id === alert.id)
    if (!deal) return null
    const gap = Number((deal.lowestOffer.unitPrice - alert.target).toFixed(2))
    return { ...alert, name: deal.item.name, current: deal.lowestOffer.unitPrice, triggered: gap <= 0, gap, unit: deal.item.unit === 'g' ? '500g' : deal.item.pieceUnit }
  }).filter(Boolean)
  const triggeredCount = alertRows.filter((row) => row.triggered).length

  return (
    <div className="market-page page-shell">
      <header className="page-heading"><div><span className="section-kicker">MARKET PULSE · 价格观察</span><h1>看懂行情，再决定<br />今天买什么。</h1></div><div className="market-meta"><span><i /> 示例行情已更新</span><strong>{INGREDIENTS.length}<small>种食材</small></strong><strong>{CHANNELS.length}<small>个渠道</small></strong><strong>7<small>天趋势</small></strong></div></header>

      <section className="market-spotlight">
        <div className="spotlight-chart">
          <div className="spotlight-title"><div><ItemIcon category={selected.item.category} size={26} /><span><h2>{selected.item.name}</h2><p>{selected.item.category} · 五渠道平均价 · 建议 {shelfLifeOf(selected.item)} 天内吃完</p></span></div><span className={`market-change ${selected.dayChange >= 0 ? 'positive' : 'negative'}`}>{selected.dayChange >= 0 ? <ArrowUpRight size={17} /> : <ArrowDownRight size={17} />}{Math.abs(selected.dayChange)}% <small>较昨日</small></span></div>
          <div className="spotlight-price"><span>¥</span><strong>{formatMoney(average)}</strong><small>/ {selected.item.unit === 'g' ? '500g' : selected.item.pieceUnit}</small></div>
          <TrendChart values={trend} height={210} labels idPrefix="market-main" />
          <div className="chart-insight"><TrendingDown size={17} /><span>今日最低 <strong>¥{formatMoney(offers[0].unitPrice)}</strong>，{getChannel(offers[0].channelId).name} 低于五家均价 {Math.round((average - offers[0].unitPrice) / average * 100)}%</span><button onClick={() => onCompare(selected.item.name)}>加入比价 <ArrowUpRight size={16} /></button></div>
          <div className="market-advice"><Lightbulb size={15} /><span>{advice}</span><button onClick={() => onCompare(selected.item.name)}>去比价</button></div>
        </div>
        <div className="spotlight-offers"><div className="spotlight-offers-head"><span>五渠道报价</span><small>统一折算单价 · 点平台名可跳转</small></div>{offers.map((offer, index) => { const channel = getChannel(offer.channelId); return <div className="market-offer" key={offer.id}><span className="offer-position">0{index + 1}</span><ChannelBadge channel={channel} small /><span className="market-channel-name"><strong>{channel.home ? <a className="channel-link" href={channel.home} target="_blank" rel="noreferrer" title={`打开${channel.name}首页，实际价格以平台为准`}>{channel.name}<ArrowUpRight size={11} /></a> : channel.name}</strong><small>{offer.spec} · <span className="eta-tag">{channel.eta}</span> · <StockDot stock={offer.stock} freshness={offer.freshness} /></small></span><span className="market-offer-price"><strong>¥{formatMoney(offer.unitPrice)}</strong><small>{offer.price} / 份</small></span></div> })}</div>
      </section>

      <section className="seasonal-panel">
        <div className="seasonal-head"><h3>本月划算食材</h3><p>{new Date().getMonth() + 1} 月正当时 · 耐放好囤，价格也在低位</p></div>
        <div className="seasonal-grid">
          {seasonal.map((deal) => <button className="seasonal-item" key={deal.item.id} onClick={() => onCompare(deal.item.name)}>
            <span>{deal.item.name}<em>耐放 {shelfLifeOf(deal.item)} 天</em></span>
            <strong>¥{formatMoney(deal.lowestOffer.unitPrice)}<small>/ {deal.item.unit === 'g' ? '500g' : deal.item.pieceUnit}</small></strong>
            <span className="seasonal-tag">比五家均价低 {deal.drop}%</span>
          </button>)}
        </div>
      </section>

      <section className="alert-panel">
        <div className="alert-head">
          <div><span className="section-kicker">PRICE ALERT · 心理价提醒</span><h2>降到心理价，再叫你。</h2><p>不用每天反复刷行情，设一个愿意下手的价格就好。</p></div>
          <div className="alert-form">
            <label><span>当前选中：{selected.item.name}</span><div><small>¥</small><input type="number" min="0" step="0.1" value={targetPrice} onChange={(event) => setTargetPrice(event.target.value)} placeholder={`如 ${suggested}`} /><em>元 / {unitLabel}</em></div>
              <div className="price-slider">
                <div ref={trackRef} className="price-slider-track" role="slider" tabIndex={0} aria-label="心理价滑杆" aria-valuemin={sliderMin} aria-valuemax={sliderMax} aria-valuenow={sliderValue} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setDragging(true); updateFromPointer(event) }} onPointerMove={(event) => { if (dragging) updateFromPointer(event) }} onPointerUp={releaseSlider} onPointerCancel={releaseSlider} onKeyDown={nudgeSlider}>
                  <motion.span className="price-slider-fill" animate={{ width: `${sliderPct}%` }} transition={dragging ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 12 }} />
                  <motion.span className="price-slider-thumb" animate={{ left: `${sliderPct}%` }} transition={dragging ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 12 }} />
                </div>
                <div className="price-slider-scale"><span>¥{formatMoney(sliderMin)}</span><span>目标 ¥{formatMoney(sliderValue)}</span><span>¥{formatMoney(sliderMax)}</span></div>
              </div>
            </label>
            <button className="primary-action" onClick={addAlert}><Bell size={16} /> 开启提醒</button>
          </div>
        </div>
        <div className="alert-list">
          {alertRows.length === 0 && <p className="alert-empty"><Bell size={15} /> 还没有提醒。选中上方食材，设一个你愿意下手的价格。</p>}
          {alertRows.map((row) => <div className={`alert-chip ${row.triggered ? 'on' : ''}`} key={row.id}>
            {row.triggered ? <BellRing size={16} /> : <Bell size={16} />}
            <span><strong>{row.name}</strong><small>目标 ¥{formatMoney(row.target)} / {row.unit} · 现价 ¥{formatMoney(row.current)}</small></span>
            <em>{row.triggered ? '已到心理价' : `等降到 ¥${formatMoney(row.target)} 再买`}</em>
            <button aria-label={`删除${row.name}的提醒`} onClick={(event) => removeAlert(row, event)}><Trash2 size={14} /></button>
          </div>)}
        </div>
        {alertRows.length > 0 && <p className="alert-foot">共 {alertRows.length} 条提醒，{triggeredCount} 条已到价 · 按当前样本报价自动检测，实际下单前请再确认。</p>}
      </section>

      <section className="market-browser">
        <div className="market-tools"><div className="category-tabs">{categories.map((item) => <motion.button layout whileTap={{ scale: .94 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }} className={category === item ? 'active' : ''} key={item} onClick={() => setCategory(item)}>{item}</motion.button>)}</div><label className="market-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索食材" /></label></div>
        <div className="cook-row">
          <span><Flame size={14} /> 开火方式</span>
          {cookModes.map((mode) => <motion.button layout whileTap={{ scale: .94 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }} className={cook === mode ? 'active' : ''} key={mode} onClick={() => setCook(mode)}>{mode}</motion.button>)}
          <small>{cook === '免开火' ? '即食或凉拌，适合没厨房、加班或宿舍场景；社区菜场的卤味凉菜也算。' : cook === '需开火' ? '需要灶具或电磁炉，买之前先确认厨房可用。' : '按做不做饭筛选，新手可以先看免开火。'}</small>
        </div>
        <div className="market-table-head"><span>食材</span><span>近 7 日走势</span><span>渠道最低价</span><span>日变化</span><span /></div>
        <div className="market-rows">{filtered.map((deal) => <button className={`market-row ${selectedId === deal.item.id ? 'active' : ''}`} key={deal.item.id} onClick={() => { setSelectedId(deal.item.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
          <span className="market-item-name"><ItemIcon category={deal.item.category} /><span><strong>{deal.item.name}</strong><small>{deal.item.category} · {cookModeOf(deal.item)} · 保鲜 {shelfLifeOf(deal.item)} 天</small></span></span>
          <span className="market-mini-chart"><TrendChart values={deal.trend} height={45} idPrefix={`row-${deal.item.id}`} /></span>
          <span className="market-low-price"><strong>¥{formatMoney(deal.lowestOffer.unitPrice)}</strong><small>/ {deal.item.unit === 'g' ? '500g' : deal.item.pieceUnit}</small></span>
          <span className={`row-change ${deal.dayChange >= 0 ? 'up' : 'down'}`}>{deal.dayChange >= 0 ? '↑' : '↓'} {Math.abs(deal.dayChange)}%</span>
          <ArrowUpRight size={17} />
        </button>)}</div>
        {!filtered.length && <div className="empty-filter"><SlidersHorizontal size={26} /><strong>没有找到相关食材</strong><p>换个名称或分类试试。</p></div>}
      </section>
      <p className="data-disclaimer">行情来自本地示例数据集，用于演示单位归一、趋势判断和渠道比较，不作为实际交易报价。</p>

      {ghost && <AnimatePresence>
        <motion.div key={`trash-${ghost.key}`} className="trash-target" initial={{ scale: .6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .8, opacity: 0 }}><Trash2 size={19} /></motion.div>
      </AnimatePresence>}
      {ghost && <motion.div key={`ghost-${ghost.key}`} className="deleting-ghost" style={{ left: ghost.rect.left, top: ghost.rect.top, width: ghost.rect.width, height: ghost.rect.height }} initial={{ x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }} animate={{ x: [0, (ghost.tx - ghost.rect.left) * 0.5 + 70, ghost.tx - ghost.rect.left], y: [0, -58, ghost.ty - ghost.rect.top], scale: [1, 0.9, 0.16], rotate: [0, -12, 26], opacity: [1, 1, 0] }} transition={{ duration: 0.66, times: [0, 0.55, 1], ease: 'easeInOut' }}>{ghost.name}</motion.div>}
    </div>
  )
}
