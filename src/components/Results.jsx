import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown, CircleHelp, Clock3, Info, Leaf, Minus, PackageCheck, Plus, Scale, ShieldCheck, Sparkles, Store, Trash2, Truck, Users, X } from 'lucide-react'
import { RECIPES, getChannel, getItem, getOffers } from '../data/catalog'
import { formatAmount, formatMoney } from '../lib/engine'
import { ChannelBadge, ItemIcon, Modal, StockDot } from './UI'
import AIBrief from './AIBrief'

const planIcons = { smart: Sparkles, single: Store, split: Scale }

const speakMoney = (value) => {
  const yuan = Math.floor(value)
  const jiao = Math.round((value - yuan) * 10)
  return jiao ? `${yuan} 块 ${jiao}` : `${yuan} 块`
}

function GroupBuy({ plan }) {
  const [houses, setHouses] = useState(1)
  const shared = Number((plan.delivery + plan.makeup).toFixed(2))
  return <section className="group-buy">
    <div className="group-buy-head">
      <div><span><Users size={15} /> 邻里拼单</span><p>{shared > 0 ? `配送 ¥${formatMoney(plan.delivery)}${plan.makeup > 0 ? ` + 起送差额 ¥${formatMoney(plan.makeup)}` : ''}，一个人承担有点亏，可以叫上邻居一起分摊。` : '这一单没有配送和起送差额，独买也很划算。'}</p></div>
      <div className="group-stepper"><span>拼单户数</span><button onClick={() => setHouses(Math.max(1, houses - 1))} aria-label="减少一户">−</button><strong>{houses} 户</strong><button onClick={() => setHouses(Math.min(4, houses + 1))} aria-label="增加一户">＋</button></div>
    </div>
    <div className="group-buy-stats">
      <div><span>整单到手</span><strong>¥{formatMoney(plan.total)}</strong></div>
      <div><span>{houses > 1 ? '每户约' : '独买'}</span><strong>¥{formatMoney(plan.total / houses)}</strong></div>
      <div><span>共同成本</span><strong>{shared > 0 ? `¥${formatMoney(shared)} · 每户 ¥${formatMoney(shared / houses)}` : '无'}</strong></div>
    </div>
    <p className="group-buy-note">商品按各自实际拿的算，这里只把配送与凑单成本按户均分，作为拼单前的参考。</p>
  </section>
}

export default function Results({ result, intent, onBack, onUpdateItems, onAdopt, onNotify, onOpenMentor }) {
  const [selectedKey, setSelectedKey] = useState('smart')
  const [expanded, setExpanded] = useState(result.items[0]?.id || '')
  const [editing, setEditing] = useState(null)
  const [amount, setAmount] = useState(1)
  const [ghost, setGhost] = useState(null)
  const plan = result.plans[selectedKey]

  useEffect(() => {
    setSelectedKey('smart')
    setExpanded(result.items[0]?.id || '')
  }, [result])

  const valueScore = useMemo(() => Math.min(99, Math.round((plan.score + Number.EPSILON) * 10) / 10), [plan])
  const percentile = valueScore >= 92 ? 10 : valueScore >= 87 ? 15 : valueScore >= 80 ? 25 : 35
  const recipe = intent.recipeName ? RECIPES.find((entry) => entry.name === intent.recipeName) : null
  const editItem = editing ? getItem(editing) : null

  const openEditor = (entry) => {
    setEditing(entry.id)
    setAmount(entry.amount)
  }

  const saveAmount = () => {
    onUpdateItems(result.items.map((item) => item.id === editing ? { id: item.id, amount: Math.max(1, Number(amount)) } : { id: item.id, amount: item.amount }))
    setEditing(null)
    onNotify('用量已更新，所有方案已重新精算')
  }

  const removeItem = (id = editing, event) => {
    if (result.items.length === 1) return onNotify('至少保留一种食材，才能生成采购方案')
    if (event) {
      const chip = event.currentTarget.closest('.ingredient-chip')
      if (chip) {
        const rect = chip.getBoundingClientRect()
        setGhost({ key: Date.now(), name: getItem(id).name, rect, tx: window.innerWidth - 74, ty: window.innerHeight - 128 })
        window.setTimeout(() => setGhost(null), 760)
      }
    }
    onUpdateItems(result.items.filter((item) => item.id !== id).map((item) => ({ id: item.id, amount: item.amount })))
    setEditing(null)
  }

  return (
    <div className="results-page page-shell">
      <div className="result-topbar"><button className="text-button" onClick={onBack}><ArrowLeft size={17} /> 重新输入</button><span><ShieldCheck size={15} /> 金额由比价引擎精确计算</span></div>

      <section className="ingredient-strip">
        <div className="ingredient-label"><span>{intent.recipeName || '本次采购'}</span><small>点击食材可调整用量</small></div>
        <div className="ingredient-chips">
          {result.items.map((entry) => <div className="ingredient-chip" key={entry.id}>
            <button onClick={() => openEditor(entry)}>{entry.name}<span>{formatAmount(entry, entry.amount)}</span></button>
            <button aria-label={`删除${entry.name}`} onClick={(event) => removeItem(entry.id, event)}><X size={13} /></button>
          </div>)}
        </div>
      </section>

      <section className="result-hero">
        <div className="result-hero-main">
          <div className="result-eyebrow"><Sparkles size={15} /> {plan.name} · {plan.storeCount} 家采购</div>
          <p>全部食材到手价</p>
          <div className="grand-total"><span>¥</span><strong>{formatMoney(plan.total)}</strong></div>
          <p className="plan-description">{plan.description}</p>
          <div className="hero-saving"><span>比最贵的买法省了</span><strong>{speakMoney(plan.savings)}</strong><ArrowRight size={18} /></div>
        </div>
        <div className="result-hero-aside">
          <div className="value-score"><span>性价比指数</span><strong>{valueScore.toFixed(1)}<small>/100</small></strong><div><i style={{ width: `${valueScore}%` }} /></div><em className="score-note">在同类方案中排前 {percentile}%</em></div>
          <div className="hero-cost-grid"><div><span>商品</span><strong>¥{formatMoney(plan.goods)}</strong></div><div><span>配送</span><strong>{plan.delivery ? `¥${formatMoney(plan.delivery)}` : '免配送'}</strong></div><div><span>优惠</span><strong>−¥{formatMoney(plan.discount)}</strong></div></div>
          <span className="result-data-note"><Clock3 size={13} /> 报价更新于今天 10:24</span>
        </div>
      </section>

      <AIBrief result={result} plan={plan} onUpdateItems={onUpdateItems} onNotify={onNotify} onOpenMentor={onOpenMentor} />

      <GroupBuy plan={plan} />

      {intent.budget > 0 && <section className="budget-result">
        <div><span>预算执行</span><strong>{plan.total <= intent.budget ? `控制在预算内，还余 ¥${formatMoney(intent.budget - plan.total)}` : `超出预算 ¥${formatMoney(plan.total - intent.budget)}`}</strong></div>
        <div className="budget-progress"><motion.i initial={{ width: 0 }} animate={{ width: `${Math.min(100, plan.total / intent.budget * 100)}%` }} /></div>
        <small>¥{formatMoney(plan.total)} / ¥{formatMoney(intent.budget)}</small>
      </section>}

      <div className="plan-tabs" role="tablist" aria-label="采购方案">
        {Object.entries(result.plans).map(([key, itemPlan]) => {
          const Icon = planIcons[key]
          return <button key={key} className={selectedKey === key ? 'active' : ''} onClick={() => setSelectedKey(key)} role="tab" aria-selected={selectedKey === key}>
            {selectedKey === key && <motion.span className="plan-active-bg" layoutId="plan-active" transition={{ type: 'spring', stiffness: 350, damping: 32 }} />}
            <span className="plan-tab-title"><Icon size={17} /> {itemPlan.name}{key === 'smart' && <em>推荐</em>}</span>
            <strong>¥{formatMoney(itemPlan.total)}</strong>
            <small>{itemPlan.storeCount} 家店 · 省 ¥{formatMoney(itemPlan.savings)}</small>
          </button>
        })}
      </div>

      {recipe?.steps && <section className="recipe-steps">
        <header><h3><BookOpen size={14} /> {recipe.name} · 两步上桌</h3><span>买完就能做，不用再切 App</span></header>
        <ol>{recipe.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      </section>}

      {intent.menu?.length > 0 && <section className="menu-plan"><div><span className="section-kicker">MEAL PLAN</span><h2>{intent.people} 人 {intent.days} 天菜单建议</h2></div><div className="menu-days">{intent.menu.map((menu, index) => <div key={index}><span>DAY {index + 1}</span><strong>{menu[0]}</strong><small>{menu[1]}</small></div>)}</div></section>}

      <div className="result-layout">
        <section className="comparison-section">
          <div className="section-title-row"><div><span className="section-kicker">ITEM-BY-ITEM</span><h2>每一项，都比清楚</h2></div><span><Scale size={15} /> 已统一为元 / 500g 或元 / {getItem(result.items[0]?.id)?.pieceUnit || '个'}</span></div>
          <div className="comparison-list">
            {result.items.map((item) => {
              const selection = plan.selections.find((entry) => entry.itemId === item.id)
              const offers = [...getOffers(item.id)].sort((a, b) => a.unitPrice - b.unitPrice)
              const average = offers.reduce((sum, offer) => sum + offer.unitPrice, 0) / offers.length
              const belowAverage = Math.max(0, Math.round((average - selection.offer.unitPrice) / average * 100))
              const isOpen = expanded === item.id
              return <article className={`comparison-item ${isOpen ? 'open' : ''}`} key={item.id}>
                <button className="comparison-summary" onClick={() => setExpanded(isOpen ? '' : item.id)} aria-expanded={isOpen}>
                  <ItemIcon category={item.category} size={22} />
                  <span className="comparison-name"><strong>{item.name}</strong><small>需要 {formatAmount(item, item.amount)} · 购买 {selection.packs} 份</small></span>
                  <span className="comparison-channel"><ChannelBadge channel={getChannel(selection.channelId)} small /><span>{getChannel(selection.channelId).name}<small>{selection.offer.spec} · <span className="eta-tag">{getChannel(selection.channelId).eta}</span></small></span></span>
                  <span className="comparison-price"><strong>¥{formatMoney(selection.cost)}</strong><small>¥{formatMoney(selection.offer.unitPrice)} / {item.unit === 'g' ? '500g' : item.pieceUnit}</small></span>
                  <ChevronDown size={17} className="expand-icon" />
                </button>
                <div className="value-reason"><Sparkles size={13} /><span>{belowAverage > 0 ? `当前渠道单价比五家均价低 ${belowAverage}%` : '综合包装规格后，整单购买更划算'}，</span><StockDot stock={selection.offer.stock} freshness={selection.offer.freshness} /></div>
                <AnimatePresence initial={false}>
                  {isOpen && <motion.div className="offer-comparison" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
                    <div className="offer-table-head"><span>渠道 / 规格</span><span>折算单价</span><span>整份售价</span><span>本方案</span></div>
                    {offers.map((offer, index) => {
                      const channel = getChannel(offer.channelId)
                      const selected = offer.channelId === selection.channelId
                      return <div className={`offer-row ${selected ? 'selected' : ''}`} key={offer.id}>
                        <span className="offer-channel"><ChannelBadge channel={channel} small /><span><strong>{channel.home ? <a className="channel-link" href={channel.home} target="_blank" rel="noreferrer" title={`打开${channel.name}首页，实际价格以平台为准`}>{channel.name}<ArrowUpRight size={11} /></a> : channel.name}{index === 0 && <em>单价最低</em>}</strong><small>{offer.spec} · <span className="eta-tag">{channel.eta}</span> · <StockDot stock={offer.stock} freshness={offer.freshness} /></small></span></span>
                        <span className="offer-unit">¥{formatMoney(offer.unitPrice)}<small>/ {item.unit === 'g' ? '500g' : item.pieceUnit}</small></span>
                        <span className="offer-pack"><strong>¥{formatMoney(offer.price)}</strong>{offer.originalPrice && <del>¥{formatMoney(offer.originalPrice)}</del>}</span>
                        <span className="offer-selected">{selected ? <><Check size={15} /> 已选</> : <span>—</span>}</span>
                      </div>
                    })}
                  </motion.div>}
                </AnimatePresence>
              </article>
            })}
          </div>
        </section>

        <aside className="decision-panel">
          <div className="decision-heading"><span>方案账本</span><CircleHelp size={16} /></div>
          <div className="bill-lines"><div><span>商品小计</span><strong>¥{formatMoney(plan.goods)}</strong></div><div><span>配送费</span><strong>¥{formatMoney(plan.delivery)}</strong></div>{plan.makeup > 0 && <div><span>起送凑单差额</span><strong>¥{formatMoney(plan.makeup)}</strong></div>}<div className="discount-line"><span>满减优惠</span><strong>−¥{formatMoney(plan.discount)}</strong></div><div className="bill-total"><span>到手合计</span><strong>¥{formatMoney(plan.total)}</strong></div></div>
          <div className="store-breakdown">
            {plan.stores.map((store) => <div key={store.channel.id}><ChannelBadge channel={store.channel} small /><span><strong>{store.channel.name}</strong><small>{store.channel.eta} · {store.items.length} 种食材</small></span><strong>¥{formatMoney(store.total)}</strong></div>)}
          </div>
          <div className="decision-metrics"><h3>为什么推荐这个方案</h3><div><span><Scale size={15} /> 价格竞争力</span><strong>60% 权重</strong></div><div><span><Leaf size={15} /> 新鲜度 {plan.freshness.toFixed(1)}</span><strong>20% 权重</strong></div><div><span><Truck size={15} /> 采购便利性</span><strong>20% 权重</strong></div></div>
          <p className="decision-note"><Info size={14} /> 分店方案已计算多份配送费，避免“商品便宜、整单更贵”。</p>
          <button className="adopt-button" onClick={() => onAdopt(plan)}><PackageCheck size={19} /> 采用方案，生成清单 <ArrowRight size={18} /></button>
        </aside>
      </div>
      <div className="mobile-adopt"><div><span>{plan.name} · 到手价</span><strong>¥{formatMoney(plan.total)}</strong></div><button onClick={() => onAdopt(plan)}>生成清单 <ArrowRight size={17} /></button></div>

      {ghost && <AnimatePresence>
        <motion.div key={`trash-${ghost.key}`} className="trash-target" initial={{ scale: .6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .8, opacity: 0 }}><Trash2 size={19} /></motion.div>
      </AnimatePresence>}
      {ghost && <motion.div key={`ghost-${ghost.key}`} className="deleting-ghost" style={{ left: ghost.rect.left, top: ghost.rect.top, width: ghost.rect.width, height: ghost.rect.height }} initial={{ x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }} animate={{ x: [0, (ghost.tx - ghost.rect.left) * 0.5 + 70, ghost.tx - ghost.rect.left], y: [0, -58, ghost.ty - ghost.rect.top], scale: [1, 0.9, 0.16], rotate: [0, -12, 26], opacity: [1, 1, 0] }} transition={{ duration: 0.66, times: [0, 0.55, 1], ease: 'easeInOut' }}>{ghost.name}</motion.div>}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`调整${editItem?.name || '食材'}用量`}>
        {editItem && <div className="quantity-editor">
          <div className="quantity-item"><ItemIcon category={editItem.category} size={28} /><div><strong>{editItem.name}</strong><span>系统会按实际包装自动计算购买份数</span></div></div>
          <label>实际需求量</label>
          <div className="quantity-stepper"><button onClick={() => setAmount(Math.max(editItem.unit === 'g' ? 50 : 1, amount - (editItem.unit === 'g' ? 50 : 1)))}><Minus size={20} /></button><div><input type="number" value={amount} min="1" onChange={(event) => setAmount(Number(event.target.value))} /><span>{editItem.unit === 'g' ? '克（g）' : editItem.pieceUnit}</span></div><button onClick={() => setAmount(Number(amount) + (editItem.unit === 'g' ? 50 : 1))}><Plus size={20} /></button></div>
          <p>当前约 {formatAmount(editItem, Number(amount) || 0)}，保存后将重新计算三个方案。</p>
          <button className="primary-action full-button" onClick={saveAmount}>保存并重新精算 <ArrowRight size={18} /></button>
          <button className="delete-item-button" onClick={() => removeItem()}><Trash2 size={16} /> 从本次清单移除</button>
        </div>}
      </Modal>
    </div>
  )
}
