import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, CalendarDays, Check, Clock3, Mic, Sparkles, Users, Wallet } from 'lucide-react'
import { CHANNELS, INGREDIENTS, getChannel, getDeals } from '../data/catalog'
import { formatMoney } from '../lib/engine'
import { ItemIcon, TrendChart } from './UI'

const localImages = import.meta.glob('../assets/hero/*.jpg', { eager: true, query: '?url', import: 'default' })
const image = (name) => localImages[`../assets/hero/${name}.jpg`]

const heroImages = {
  tonight: image('hero-tonight'),
  basket: image('hero-basket'),
  market: image('hero-market'),
  braised: image('hero-braised'),
  plans: image('hero-plans'),
  mentor: image('hero-mentor'),
}
const cardImages = {
  tonight: image('card-tonight'),
  basket: image('card-basket'),
  market: image('card-market'),
  braised: image('card-braised'),
  plans: image('card-plans'),
  mentor: image('card-mentor'),
}
const quickPrompts = ['番茄炒蛋', '红烧肉', '两个人三天 100 元', '一周食材', '冰箱剩啥']

export default function Home({ onSearch, onNotify, savedSavings = 0, onOpenList, hasList, onOpenMentor, onOpenMarket, autoplay = true }) {
  const [mode, setMode] = useState('intent')
  const [query, setQuery] = useState('')
  const [listening, setListening] = useState(false)
  const [people, setPeople] = useState(2)
  const [days, setDays] = useState(3)
  const [budget, setBudget] = useState(100)
  const [slide, setSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  const [cycle, setCycle] = useState(0)
  const deals = getDeals().slice(0, 5)
  const tomatoPrice = formatMoney(getDeals().find((deal) => deal.item.id === 'tomato')?.lowestOffer.unitPrice || 4.5)

  const slides = [
    { key: 'tonight', image: heroImages.tonight, alt: '晨光下的西红柿与鸡蛋', kicker: 'TONIGHT · 番茄炒蛋', tag: '番茄炒蛋', priceLabel: '西红柿 · 500g', price: tomatoPrice, priceMeta: '今日渠道低价', chip: '近 7 日低位', stat: '200', unit: '条', statLabel: '今日已比较', copy: '渠道报价，不让包装规格迷惑你', action: () => onSearch('番茄炒蛋') },
    { key: 'basket', image: heroImages.basket, alt: '按周搭配的蔬菜与肉类', kicker: 'WEEKLY BASKET · 一周菜篮', tag: '一周菜篮', priceLabel: '两人三天 · 整单', price: '84.10', priceMeta: '比单店最低再省 10.9', chip: '预算内还余 15.9', stat: '11', unit: '种', statLabel: '一单买齐', copy: '两家店组合，预算内配好每一餐', action: () => onSearch('两个人三天 100 元') },
    { key: 'market', image: heroImages.market, alt: '清晨的社区菜场', kicker: 'PRICE RADAR · 行情雷达', tag: '行情雷达', priceLabel: '食用油 · 5L', price: '12.20', priceMeta: '近 7 日均价', chip: '周环比 ↓ 6.2%', stat: '7', unit: '天', statLabel: '走势窗口', copy: '价格有起伏，挑对时机再下单', action: () => onOpenMarket?.() },
    { key: 'braised', image: heroImages.braised, alt: '一碗红烧肉', kicker: 'TRUTH · 到手价', tag: '红烧肉', priceLabel: '红烧肉 · 整单', price: '39.20', priceMeta: '含配送与满减后', chip: '整单到手价', stat: '5', unit: '渠道', statLabel: '同屏比价', copy: '不看标价，只看加完配送后的整单', action: () => onSearch('红烧肉') },
    { key: 'plans', image: heroImages.plans, alt: '购物袋与小票', kicker: 'PLAN · 三种打法', tag: '三方案', priceLabel: '单店 vs 拆店', price: '10.90', priceMeta: '分店组合再省', chip: '多一份配送', stat: '3', unit: '套', statLabel: '方案并排', copy: '单店、拆店组合、综合推荐，一起算给你看', action: () => onSearch('两个人三天 100 元') },
    { key: 'mentor', image: heroImages.mentor, alt: '手写采购清单与手机', kicker: 'PLANNER · 五问出方案', tag: '精算师', priceLabel: '五问之后 · 整单', price: '81.60', priceMeta: '冰箱库存已抵扣', chip: '最多只问 5 个', stat: '5', unit: '问', statLabel: '缺一项问一项', copy: '说不清需求，就让它先问你', action: () => onOpenMentor?.() },
  ]

  const cardSlides = [
    { key: 'tonight', image: cardImages.tonight, tag: 'TONIGHT · 20 分钟', title: '会买菜，', em: '更会算。', line: '一句话拆食材、比渠道、算优惠。你只管想吃什么，划算交给我。', cta: '查看番茄炒蛋方案', fresh: '今日报价已更新', action: () => onSearch('番茄炒蛋') },
    { key: 'basket', image: cardImages.basket, tag: 'WEEKLY · 预算内', title: '一周的菜，', em: '一次算清。', line: '人数、天数、预算说清楚，两家店组合买齐，比单店最低再省 10.9 元。', cta: '查看预算配餐方案', fresh: '预算方案已更新', action: () => onSearch('两个人三天 100 元') },
    { key: 'market', image: cardImages.market, tag: 'RADAR · 近 7 日', title: '买得早，', em: '不如买得巧。', line: '近 7 日走势摊开看，价格回落再出手，设个心理价替你盯。', cta: '去看今日行情', fresh: '行情已更新', action: () => onOpenMarket?.() },
    { key: 'braised', image: cardImages.braised, tag: 'TRUTH · 到手价', title: '贵不贵，', em: '看整单。', line: '配送费、起送差额、满减全算进去，红烧肉整单到手 39.2 元。', cta: '看看这笔真账', fresh: '整单已重算', action: () => onSearch('红烧肉') },
    { key: 'plans', image: cardImages.plans, tag: 'PLAN · 三种打法', title: '单店快，', em: '拆店省。', line: '单店、分店组合、综合推荐并排算，按你的预算和耐心选。', cta: '对比三套方案', fresh: '三套方案已生成', action: () => onSearch('两个人三天 100 元') },
    { key: 'mentor', image: cardImages.mentor, tag: 'PLANNER · 五问', title: '说不清？', em: '它先问。', line: '人数、天数、预算、忌口、冰箱库存，缺一项问一项，最多五问。', cta: '让精算师先问我', fresh: '方案已更新', action: () => onOpenMentor?.() },
  ]

  useEffect(() => {
    if (paused || !autoplay) return undefined
    const timer = setInterval(() => setSlide((current) => (current + 1) % 6), 9000)
    return () => clearInterval(timer)
  }, [paused, cycle, autoplay])

  const pickSlide = (index) => {
    setSlide(index)
    setCycle((value) => value + 1)
  }

  const submit = (event) => {
    event?.preventDefault()
    if (!query.trim()) return onNotify('先告诉我想买什么，或输入一道菜名')
    onSearch(query)
  }

  const submitBudget = (event) => {
    event.preventDefault()
    onSearch(`${people}个人${days}天${budget}元预算配餐`)
  }

  const startVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return onNotify('当前浏览器暂不支持语音输入，可直接键入菜名')
    const recognition = new SpeechRecognition()
    recognition.lang = 'zh-CN'
    recognition.interimResults = false
    recognition.onstart = () => setListening(true)
    recognition.onend = () => setListening(false)
    recognition.onerror = () => { setListening(false); onNotify('没有听清，请再试一次') }
    recognition.onresult = (event) => setQuery(event.results[0][0].transcript)
    recognition.start()
  }

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="hero-copy">
          <motion.div className="hero-eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <span><Sparkles size={14} /> GROCERY PRICE ASSISTANT</span>
            <span className="data-fresh" key={slide}><i /> {cardSlides[slide].fresh}</span>
          </motion.div>
          <div className="copy-card-stage">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={slide} className="copy-card" role="link" tabIndex={0} onClick={cardSlides[slide].action} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); cardSlides[slide].action() } }} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.4, ease: 'easeOut' }} aria-label={`查看${cardSlides[slide].title}${cardSlides[slide].em}对应内容`}>
                <div className="copy-card-media"><img src={cardSlides[slide].image} alt={`${cardSlides[slide].tag} 配图`} loading={slide === 0 ? 'eager' : 'lazy'} /></div>
                <div className="copy-card-body">
                  <span className="copy-card-tag">{cardSlides[slide].tag}</span>
                  <h1 className="copy-card-title">{cardSlides[slide].title}<br /><em>{cardSlides[slide].em}</em></h1>
                  <p>{cardSlides[slide].line}</p>
                  <span className="copy-card-cta">{cardSlides[slide].cta} <ArrowUpRight size={14} /></span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="copy-progress" role="tablist" aria-label="首页文案轮播">
            {cardSlides.map((item, index) => <button key={item.em} className={index === slide ? 'active' : ''} onClick={() => pickSlide(index)} role="tab" aria-selected={index === slide} aria-label={`查看第 ${index + 1} 条：${item.title}${item.em}`}><i /></button>)}
          </div>

          <motion.div className="intent-workspace" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>
            <div className="mode-tabs" role="tablist" aria-label="比价模式">
              <button className={mode === 'intent' ? 'active' : ''} onClick={() => setMode('intent')} role="tab">想买什么</button>
              <button className={mode === 'budget' ? 'active' : ''} onClick={() => setMode('budget')} role="tab">预算配餐</button>
            </div>
            {mode === 'intent' ? <form onSubmit={submit} className="intent-form">
              <label htmlFor="grocery-intent">今天想吃什么？</label>
              <textarea id="grocery-intent" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="试试“番茄炒蛋，再买 500g 鸡胸肉”" rows={2} onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit() }
              }} />
              <div className="intent-actions">
                <button type="button" className={`voice-button ${listening ? 'listening' : ''}`} onClick={startVoice} aria-label="语音输入"><Mic size={19} /><span>{listening ? '正在聆听…' : '语音输入'}</span></button>
                <button className="primary-action" type="submit">帮我算一算 <ArrowUpRight size={19} /></button>
              </div>
            </form> : <form className="budget-form" onSubmit={submitBudget}>
              <div className="budget-field"><span><Users size={17} /> 用餐人数</span><div className="stepper"><button type="button" onClick={() => setPeople(Math.max(1, people - 1))}>−</button><strong>{people} 人</strong><button type="button" onClick={() => setPeople(Math.min(8, people + 1))}>＋</button></div></div>
              <div className="budget-field"><span><CalendarDays size={17} /> 计划天数</span><div className="day-options">{[1, 3, 7].map((value) => <button type="button" key={value} className={days === value ? 'active' : ''} onClick={() => setDays(value)}>{value} 天</button>)}</div></div>
              <div className="budget-field budget-money"><span><Wallet size={17} /> 总预算</span><label><small>¥</small><input type="number" min="20" max="2000" value={budget} onChange={(event) => setBudget(Math.max(20, Number(event.target.value)))} /></label></div>
              <button className="primary-action" type="submit">生成营养采购方案 <ArrowUpRight size={19} /></button>
            </form>}
          </motion.div>

          {mode === 'intent' && <div className="quick-prompts"><span>快速试试</span>{quickPrompts.map((prompt) => <button key={prompt} onClick={() => prompt === '冰箱剩啥' ? onOpenMentor?.() : onSearch(prompt)}>{prompt}<ArrowRight size={13} /></button>)}</div>}
          <div className="trust-row"><span><Check size={14} /> {INGREDIENTS.length} 种日常食材</span><span><Check size={14} /> {CHANNELS.length} 渠道同屏比价</span><span><Check size={14} /> 到手价精确计算</span></div>
          <button className="mentor-entry" onClick={onOpenMentor}>
            <span className="mentor-entry-mark"><Sparkles size={17} /></span>
            <span className="mentor-entry-copy"><strong>不想打字？点一下，直接出整单方案</strong><small>今晚吃啥、一周采购、冰箱剩啥，常见场景一键出比价清单</small></span>
            <span className="mentor-entry-arrow"><ArrowUpRight size={16} /></span>
          </button>
        </div>

        <motion.div className="hero-visual" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7 }} onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
          <div className="hero-visual-clip">
            {slides.map((item, index) => <img key={item.key} className={`hero-slide ${index === slide ? 'active' : ''}`} src={item.image} alt={item.alt} loading={index === 0 ? 'eager' : 'lazy'} />)}
            <div className="visual-frame" aria-hidden="true" />
            <button className="hero-slide-hit" onClick={slides[slide].action} aria-label={`查看${slides[slide].tag}`}><span>点击查看 <ArrowUpRight size={13} /></span></button>
            <div className="visual-topline"><span>{slides[slide].kicker}</span><span className="visual-index">{String(slide + 1).padStart(2, '0')} / 06 · 中国香港</span></div>
            <div className="visual-bottom">
              <div><span>{slides[slide].statLabel}</span><strong>{slides[slide].stat}<small>{slides[slide].unit}</small></strong><p>{slides[slide].copy}</p></div>
              <button onClick={() => document.getElementById('daily-deals')?.scrollIntoView({ behavior: 'smooth' })} aria-label="查看今日低价"><ArrowRight size={22} /></button>
            </div>
          </div>
          <motion.div className="hero-price-note" key={slide} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <span>{slides[slide].priceLabel}</span><strong>¥{slides[slide].price}</strong><small>{slides[slide].priceMeta}</small><em className="price-chip">{slides[slide].chip}</em>
          </motion.div>
        </motion.div>
      </section>


      <section className="deals-section" id="daily-deals">
        <div className="section-heading"><div><span className="section-kicker">PRICE RADAR · 今日低价雷达</span><h2>现在买，正划算</h2></div><p>综合渠道差价与近 7 日走势，<br />挑出现在值得买的 5 样。</p></div>
        <div className="deal-grid">
          {deals.map((deal, index) => <motion.button className="deal-card" key={deal.item.id} onClick={() => onSearch(deal.item.name)} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.05 }}>
            <div className="deal-top"><span className="deal-rank">0{index + 1}</span><ItemIcon category={deal.item.category} /><span className={`change ${deal.dayChange >= 0 ? 'up' : 'down'}`}>{deal.dayChange >= 0 ? '↑' : '↓'} {Math.abs(deal.dayChange)}%</span></div>
            <div className="deal-name"><strong>{deal.item.name}</strong><span>{deal.item.category}</span></div>
            <div className="deal-price"><span>¥</span><strong>{formatMoney(deal.lowestOffer.unitPrice)}</strong><small>/ {deal.item.unit === 'g' ? '500g' : deal.item.pieceUnit}</small></div>
            <TrendChart values={deal.trend} height={54} idPrefix={`deal-${deal.item.id}`} />
            <div className="deal-bottom"><span>{getChannel(deal.lowestOffer.channelId).name}</span><span>比均价低 {deal.drop}% <ArrowUpRight size={14} /></span></div>
          </motion.button>)}
        </div>
        <p className="data-disclaimer">演示价格为本地示例数据，规格与费用规则随渠道配置；正式环境可扩展开放平台或用户录入。</p>
      </section>

      <section className="calculation-story">
        <div className="story-title"><span className="section-kicker">BEYOND THE PRICE TAG</span><h2>便宜，不该只是<br />标价看起来便宜。</h2></div>
        <div className="story-points">
          <div><span>01</span><section><h3>规格先归一</h3><p>300g、500g、一把还是一袋，都换算成同单位再比较。</p></section></div>
          <div><span>02</span><section><h3>费用算到底</h3><p>配送费、起送门槛、满减与凑单差额，全部进入最终账单。</p></section></div>
          <div><span>03</span><section><h3>方案有取舍</h3><p>单店省事、分店省钱、综合更平衡，每种选择都有清楚理由。</p></section></div>
        </div>
      </section>

      {hasList && <button className="resume-list" onClick={onOpenList}><span><Clock3 size={18} /> 继续上次的购物清单</span><strong>已累计省下 ¥{formatMoney(savedSavings)} <ArrowRight size={17} /></strong></button>}
    </div>
  )
}
