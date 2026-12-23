import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, ChevronRight, RefreshCw, Send, Sparkles, TrendingDown, Wallet } from 'lucide-react'
import { buildMentorPlan, DIET_OPTIONS, mergeAnswer, nextStep, PANTRY_OPTIONS, questionFor, slotValue, STEPS } from '../lib/mentor'
import { formatMoney } from '../lib/engine'

const greeting = () => {
  const hour = new Date().getHours()
  const word = hour < 6 ? '凌晨好' : hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好'
  return `${word}，我是菜比比精算师。不用急着想菜名——点个场景，或告诉我几个人吃几天，我把整单到手价算给你。`
}

const scenarios = [
  { key: 'tonight', label: '今晚吃啥', hint: '两人一顿，按家常菜配', slots: { goal: '帮我搭配', people: 2, days: 1, budget: 0, diet: '无忌口', pantry: [] }, ack: '今晚两个人的量，我来配。' },
  { key: 'week', label: '一周采购', hint: '两人一周，一次买齐', slots: { goal: '一周食材', people: 2, days: 7, budget: 0, diet: '无忌口', pantry: [] }, ack: '两个人一周的量，按整单来算。' },
  { key: 'pantry', label: '冰箱剩啥做啥', hint: '先勾存货，再补差额', slots: { goal: '帮我搭配', people: 2, days: 1, budget: 0, diet: '无忌口' }, ack: '先看看冰箱里有什么。' },
  { key: 'match', label: '帮我搭配', hint: '两人三天，预算 100 元', slots: { goal: '帮我搭配', people: 2, days: 3, budget: 100, diet: '无忌口', pantry: [] }, ack: '两个人三天的家常搭配，预算 100 元。' },
]

export default function Mentor({ onOpenResult, onNotify }) {
  const [messages, setMessages] = useState([{ id: 1, role: 'ai', text: greeting() }])
  const [slots, setSlots] = useState({})
  const [step, setStep] = useState('goal')
  const [typing, setTyping] = useState(false)
  const [input, setInput] = useState('')
  const [pickedPantry, setPickedPantry] = useState([])
  const [plan, setPlan] = useState(null)
  const [ripple, setRipple] = useState(null)
  const idRef = useRef(2)
  const timers = useRef([])
  const scrollRef = useRef(null)

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])
  useEffect(() => {
    const node = scrollRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages, typing, plan])

  const push = (role, text) => setMessages((previous) => [...previous, { id: idRef.current++, role, text }])
  const later = (callback, delay) => {
    const timer = window.setTimeout(callback, delay)
    timers.current.push(timer)
  }

  const ask = (nextSlots, acknowledgement) => {
    const next = nextStep(nextSlots)
    if (!next) {
      setTyping(true)
      later(() => {
        setTyping(false)
        try {
          const output = buildMentorPlan(nextSlots)
          setPlan(output)
          const total = output.result.plans.smart.total
          const over = nextSlots.budget > 0 && total > nextSlots.budget
          push('ai', `方案算好了：${output.result.plans.smart.storeCount} 家店组合，到手 ¥${formatMoney(total)}。${over ? `比预算高 ¥${formatMoney(total - nextSlots.budget)}，我在方案页标了可替换项。` : '已经按你的条件做了最优取舍。'}`)
        } catch {
          setTyping(false)
          onNotify('这次没有算出来，换个菜名再试一次')
        }
      }, 1200)
      return
    }
    setTyping(true)
    later(() => {
      setTyping(false)
      setStep(next)
      const question = questionFor(next, nextSlots)
      push('ai', `${acknowledgement || '记下了。'}\n${question.q}`)
    }, 620)
  }

  const answer = (raw) => {
    const text = raw.trim()
    if (!text || typing || plan) return
    push('me', text)
    setInput('')
    const next = mergeAnswer(step, text, slots, pickedPantry)
    setSlots(next)
    const acknowledgement = (() => {
      if (step === 'goal') return `「${next.goal}」，收到。`
      if (step === 'scope') return `${next.people} 人、${next.days} 天，我按这个量来估。`
      if (step === 'budget') return next.budget ? `预算 ¥${next.budget}，我会优先保证蛋白质和蔬菜。` : '预算不限，那就按最划算的组合来。'
      if (step === 'diet') return `${next.diet}，已经记进口味条件。`
      return next.pantry?.length ? `冰箱里的${next.pantry.map((item) => item.label).join('、')}，我会直接扣掉。` : '冰箱没有存货，那我按整单来配。'
    })()
    ask(next, acknowledgement)
  }

  const submit = (event) => {
    event.preventDefault()
    answer(input)
  }

  const togglePantry = (name) => {
    const option = PANTRY_OPTIONS.find((item) => item.name === name)
    if (!option) return
    setPickedPantry((previous) => previous.some((item) => item.id === option.id) ? previous.filter((item) => item.id !== option.id) : [...previous, option])
  }

  const reset = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    setMessages([{ id: Date.now(), role: 'ai', text: greeting() }])
    setSlots({})
    setStep('goal')
    setInput('')
    setPickedPantry([])
    setPlan(null)
    setTyping(false)
    idRef.current += 1
  }

  const startScenario = (scenario) => {
    if (typing || plan) return
    push('me', scenario.label)
    const next = { ...scenario.slots }
    setSlots(next)
    setPickedPantry([])
    ask(next, scenario.ack)
  }

  const question = questionFor(step, slots)
  const filled = STEPS.filter((entry) => slotValue(entry.id, slots)).length
  const chips = step === 'pantry' ? [...question.chips, '都没有'] : question.chips

  const tips = []
  if (slots.goal) tips.push(slots.goal === '帮我搭配' ? '目标已记录：由我按人数与天数搭配菜单。' : `已识别「${slots.goal}」，可以直接拆成标准食材。`)
  if (slots.people && slots.days) tips.push(`按 ${slots.people} 人 × ${slots.days} 天估算，用量不会拍脑袋。`)
  if (slots.budget !== undefined) tips.push(slots.budget ? `预算 ¥${slots.budget}，优先保证蛋白质与蔬菜。` : '预算不限，直接按性价比评分推荐。')
  if (slots.pantry) tips.push(slots.pantry.length ? `库存抵扣 ${slots.pantry.length} 项，不重复购买。` : '无库存抵扣，按整单采购。')

  return (
    <div className="mentor-page page-shell">
      <section className="mentor-hero">
        <div>
          <span className="section-kicker">GROCERY PLANNER</span>
          <h1>报个菜名，<br /><em>3 秒出最省方案。</em></h1>
          <p>菜比比精算师会追问人数、天数、预算、忌口与冰箱库存，再把整单到手价算清楚。</p>
        </div>
        <div className="mentor-hero-stats">
          <div><span>需求维度</span><strong>5<small>项</small></strong><p>人数、天数、预算、偏好、库存</p></div>
          <div><span>同屏报价</span><strong>200<small>条</small></strong><p>5 个渠道，统一单位后再比较</p></div>
        </div>
      </section>

      <div className="mentor-layout">
        <section className="mentor-chat">
          <header className="mentor-chat-head">
            <div className="mentor-identity">
              <span className="mentor-avatar"><Sparkles size={19} /></span>
              <div><strong>菜比比精算师</strong><small>已选 {filled}/5 项条件</small></div>
            </div>
            <div className="mentor-progress" aria-label="需求采集进度">
              {STEPS.map((entry) => <span key={entry.id} className={slotValue(entry.id, slots) ? 'done' : step === entry.id ? 'active' : ''} />)}
            </div>
          </header>

          <div className="chat-body" ref={scrollRef} aria-live="polite">
            {!plan && messages.length === 1 && !typing && <div className="mentor-start">
              <p>赶时间？点一个场景，直接出方案。</p>
              <div>{scenarios.map((scenario) => <button key={scenario.key} onClick={() => startScenario(scenario)}><strong>{scenario.label}</strong><small>{scenario.hint}</small></button>)}</div>
            </div>}
            {messages.map((message) => (
              <motion.div key={message.id} className={`chat-row ${message.role}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                {message.role === 'ai' && <span className="chat-mini-avatar"><Sparkles size={13} /></span>}
                <div className="chat-bubble">{message.text}</div>
              </motion.div>
            ))}

            {typing && <div className="chat-row ai"><span className="chat-mini-avatar"><Sparkles size={13} /></span><div className="chat-bubble typing"><i /><i /><i /></div></div>}

            <AnimatePresence>
              {plan && <motion.div className="chat-plan" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
                <div className="chat-plan-head"><Sparkles size={15} /><span>采购方案</span><em>{plan.intent.people} 人 · {plan.intent.days} 天</em></div>
                <div className="chat-plan-total"><span>推荐组合到手价</span><strong>¥{formatMoney(plan.result.plans.smart.total)}</strong><small>{plan.result.plans.smart.storeCount} 家店 · 省 ¥{formatMoney(plan.result.plans.smart.savings)}</small></div>
                <div className="chat-plan-grid">
                  <div><span>商品</span><strong>¥{formatMoney(plan.result.plans.smart.goods)}</strong></div>
                  <div><span>配送</span><strong>{plan.result.plans.smart.delivery ? `¥${formatMoney(plan.result.plans.smart.delivery)}` : '免'}</strong></div>
                  <div><span>优惠</span><strong>−¥{formatMoney(plan.result.plans.smart.discount)}</strong></div>
                  <div><span>食材</span><strong>{plan.intent.items.length} 种</strong></div>
                </div>
                <ul>{plan.notes.slice(0, 4).map((note) => <li key={note}><Check size={13} />{note}</li>)}</ul>
                <button className="chat-plan-cta" onClick={() => onOpenResult(plan.intent, plan.result)}>查看五渠道完整比价 <ArrowRight size={16} /></button>
                <button className="chat-plan-reset" onClick={reset}><RefreshCw size={14} /> 换个条件再问</button>
              </motion.div>}
            </AnimatePresence>
          </div>

          {!plan && <div className="mentor-composer">
            {step === 'diet' ? <div className="diet-switches">
              {DIET_OPTIONS.map((option, index) => <button key={option} type="button" role="switch" aria-checked={slots.diet === option} className={`diet-switch ${ripple && ripple.option !== option ? 'ripple' : ''}`} style={ripple ? { animationDelay: `${Math.abs(index - ripple.index) * 45}ms` } : undefined} onClick={() => { setRipple({ option, index }); later(() => setRipple(null), 560); answer(option) }} disabled={typing}>
                <span>{option}</span><span className="switch-track"><i /></span>
              </button>)}
            </div> : <div className="mentor-chips">
              {chips.map((chip) => {
                const isPantry = step === 'pantry' && chip !== '都没有'
                const active = isPantry && pickedPantry.some((item) => item.name === chip)
                return <button key={chip} className={active ? 'active' : ''} onClick={() => isPantry ? togglePantry(chip) : answer(chip)} disabled={typing}>
                  {active && <Check size={12} />}{chip}
                </button>
              })}
              {step === 'pantry' && pickedPantry.length > 0 && <button className="chip-confirm" onClick={() => answer(pickedPantry.map((item) => item.name).join('、'))} disabled={typing}>选好了 <ChevronRight size={13} /></button>}
            </div>}
            <form className="mentor-input" onSubmit={submit}>
              <input value={input} onChange={(event) => setInput(event.target.value)} placeholder={question.hint} disabled={typing} aria-label="回答精算师的问题" />
              <button type="submit" disabled={typing || !input.trim()} aria-label="发送"><Send size={17} /></button>
            </form>
          </div>}
        </section>

        <aside className="mentor-aside">
          <div className="mentor-slots">
            <header><span>正在确认</span><small>{filled}/5</small></header>
            {STEPS.map((entry) => {
              const value = slotValue(entry.id, slots)
              return <div key={entry.id} className={value ? 'done' : step === entry.id ? 'active' : ''}>
                <span className="slot-dot">{value ? <Check size={11} /> : <span />}</span>
                <section><small>{entry.label}</small><strong>{value || (step === entry.id ? '正在询问…' : '待确认')}</strong></section>
              </div>
            })}
          </div>

          <div className="mentor-judgement">
            <header><Sparkles size={14} /> 精算备注</header>
            {tips.length ? <ul>{tips.map((tip) => <li key={tip}><i />{tip}</li>)}</ul> : <p>信息越完整，方案越准。先告诉我你想吃什么。</p>}
          </div>

          <div className="mentor-principle"><Wallet size={15} /><p><strong>理解交给我，金额交给规则。</strong>每一个数字都能回到规则逐项复算。</p></div>
          <div className="mentor-trend"><TrendingDown size={15} /><p>今日 200 条报价已更新，西红柿社区菜场最低 ¥4.4 / 500g。</p></div>
        </aside>
      </div>
    </div>
  )
}
