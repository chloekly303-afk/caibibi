import { useEffect, useMemo, useState } from 'react'
import { Reorder, motion, useDragControls } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Check, Clock3, Copy, Download, GripVertical, MapPin, Navigation, PackageOpen, Share2, ShoppingBag, Sparkles } from 'lucide-react'
import { getItem, shelfLifeOf } from '../data/catalog'
import MarketNav from './MarketNav'
import { copyText, formatMoney } from '../lib/engine'
import { ChannelBadge, CheckMark, ItemIcon, Modal } from './UI'

export default function ShoppingList({ saved, checked, onToggle, onToggleAll, onBack, onNew, onNotify, location, onRepeat }) {
  const [shareOpen, setShareOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [weekly, setWeekly] = useState(() => {
    try { return JSON.parse(localStorage.getItem('caibibi-weekly') || 'null') } catch { return null }
  })
  const selections = saved?.plan.selections || []
  const checkedCount = selections.filter((selection) => checked[selection.itemId]).length
  const progress = selections.length ? Math.round(checkedCount / selections.length * 100) : 0
  const createdDate = saved ? new Date(saved.createdAt) : new Date()
  const allChecked = selections.length > 0 && checkedCount === selections.length
  const firstEat = selections.map((selection) => ({ item: getItem(selection.itemId), days: shelfLifeOf(selection.itemId) })).filter((entry) => entry.days <= 5).sort((a, b) => a.days - b.days)

  const listText = useMemo(() => {
    if (!saved) return ''
    const lines = ['【菜比比 · 聪明采购清单】', ...saved.plan.stores.flatMap((store) => [
      '', `▪ ${store.channel.name}｜${store.channel.eta}`,
      ...store.items.map((selection) => {
        const item = getItem(selection.itemId)
        return `${item.name}｜${selection.offer.spec} × ${selection.packs}｜¥${formatMoney(selection.cost)}`
      }),
      `小计 ¥${formatMoney(store.goods)} + 配送 ¥${formatMoney(store.delivery)}${store.makeup ? ` + 凑单 ¥${formatMoney(store.makeup)}` : ''} - 优惠 ¥${formatMoney(store.discount)}`,
    ]), '', `到手合计：¥${formatMoney(saved.plan.total)}`, `比最贵的买法省了：¥${formatMoney(saved.plan.savings)}`, '', '价格来自菜比比演示数据，实际下单前请再次确认。']
    return lines.join('\n')
  }, [saved])

  useEffect(() => {
    if (!saved) return undefined
    const cards = Array.from(document.querySelectorAll('.store-list'))
    let frame = 0
    const update = () => {
      frame = 0
      cards.forEach((card, index) => {
        const next = cards[index + 1]
        if (!next) { card.style.transform = ''; return }
        const base = 100 + index * 8
        const height = card.offsetHeight || 320
        const nextTop = next.getBoundingClientRect().top
        const progress = Math.min(1, Math.max(0, (base + height * 0.45 - nextTop) / (height * 0.45)))
        card.style.transform = `scale(${(1 - progress * 0.05).toFixed(4)})`
      })
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [saved])

  if (!saved) return <div className="list-page page-shell"><div className="empty-list"><PackageOpen size={42} strokeWidth={1.4} /><span className="section-kicker">YOUR SMART LIST</span><h1>还没有购物清单</h1><p>完成一次比价并采用方案，清单会自动按渠道整理好。</p><button className="primary-action" onClick={onNew}>开始一次聪明比价 <ArrowRight size={18} /></button></div></div>

  const copyList = async () => {
    await copyText(listText)
    onNotify('购物清单已复制，可以发给家人或去平台下单')
  }

  const copySavings = async () => {
    await copyText(`我用菜比比买 ${selections.length} 种食材，到手 ¥${formatMoney(saved.plan.total)}，比最贵的买法省了 ¥${formatMoney(saved.plan.savings)}。会买菜，更会算。`)
    onNotify('省钱战绩已复制')
  }

  const saveWeekly = () => {
    const template = { items: selections.map((selection) => getItem(selection.itemId).name), savedAt: Date.now() }
    localStorage.setItem('caibibi-weekly', JSON.stringify(template))
    setWeekly(template)
    onNotify('已存为每周固定采购，下周点一下就能再算')
  }

  const repeatWeekly = () => {
    if (!weekly?.items?.length) return
    onRepeat?.(weekly.items.join('、'))
    onNotify('正在按每周模板重新比价')
  }

  const saveShareImage = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1350
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#123d31'
    ctx.fillRect(0, 0, 1080, 1350)
    ctx.fillStyle = '#d9f99d'
    ctx.beginPath()
    ctx.arc(900, 180, 260, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#123d31'
    ctx.font = 'bold 62px "Microsoft YaHei", sans-serif'
    ctx.fillText('菜比比', 80, 115)
    ctx.font = '26px Arial, sans-serif'
    ctx.fillText('CAIBIBI · SMART GROCERY', 80, 165)
    ctx.fillStyle = '#ffffff'
    ctx.font = '44px "Microsoft YaHei", sans-serif'
    ctx.fillText('这次买菜，聪明地省了', 80, 330)
    ctx.fillStyle = '#d9f99d'
    ctx.font = 'bold 210px Arial, sans-serif'
    ctx.fillText(`¥${formatMoney(saved.plan.savings)}`, 70, 550)
    ctx.fillStyle = '#c4d6ce'
    ctx.font = '30px "Microsoft YaHei", sans-serif'
    ctx.fillText(`${saved.plan.name} · ${saved.plan.storeCount} 家采购 · ${selections.length} 种食材`, 85, 625)
    ctx.fillStyle = '#f4f5ef'
    ctx.beginPath()
    ctx.roundRect(60, 710, 960, 430, 36)
    ctx.fill()
    ctx.fillStyle = '#123d31'
    ctx.font = 'bold 30px "Microsoft YaHei", sans-serif'
    ctx.fillText('本次采购清单', 105, 780)
    ctx.font = '28px "Microsoft YaHei", sans-serif'
    selections.slice(0, 6).forEach((selection, index) => {
      const item = getItem(selection.itemId)
      const y = 845 + index * 47
      ctx.fillStyle = '#52665e'
      ctx.fillText(`${item.name}  ${selection.offer.spec} × ${selection.packs}`, 105, y)
      ctx.textAlign = 'right'
      ctx.fillStyle = '#123d31'
      ctx.fillText(`¥${formatMoney(selection.cost)}`, 965, y)
      ctx.textAlign = 'left'
    })
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'
    ctx.fillText(`到手合计  ¥${formatMoney(saved.plan.total)}`, 80, 1230)
    ctx.fillStyle = '#9fb8ad'
    ctx.font = '23px "Microsoft YaHei", sans-serif'
    ctx.fillText('拆解食材 · 单位归一 · 到手价精算 · 多渠道比价', 80, 1285)
    canvas.toBlob((blob) => {
      if (!blob) return onNotify('图片生成失败，请复制文字战绩')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `菜比比-省钱战报-${createdDate.toISOString().slice(0, 10)}.png`
      link.click()
      URL.revokeObjectURL(url)
      onNotify('省钱战报已保存为图片')
    }, 'image/png')
  }

  return (
    <div className="list-page page-shell">
      <div className="result-topbar"><button className="text-button" onClick={onBack}><ArrowLeft size={17} /> 返回比价结果</button><span>清单已自动保存在本机</span></div>
      <header className="list-heading"><div><span className="section-kicker">SHOPPING LIST · 购物清单</span><h1>照着买，<br />不多花一分钱。</h1></div><div className="list-meta"><span><CalendarDays size={16} /> {createdDate.getMonth() + 1} 月 {createdDate.getDate()} 日</span><span><MapPin size={16} /> {location}</span></div></header>

      <section className="list-hero">
        <div><span>{saved.plan.name} · 到手合计</span><div className="list-total"><small>¥</small><strong>{formatMoney(saved.plan.total)}</strong></div><p>已含配送费、凑单差额与满减优惠</p></div>
        <div className="list-saving-seal"><Sparkles size={21} /><span>本次聪明省</span><strong>¥{formatMoney(saved.plan.savings)}</strong></div>
        <div className="list-progress"><div><span>采购进度</span><strong>{checkedCount} / {selections.length}</strong></div><div><motion.i animate={{ width: `${progress}%` }} transition={{ type: 'spring', stiffness: 160, damping: 11 }} /></div><small>{allChecked ? '全部买齐，今天也是精打细算的一天' : '买到一样就勾选一样，进度会自动保存'}</small></div>
      </section>

      <div className="list-actions"><button onClick={onToggleAll}><Check size={17} /> {allChecked ? '全部标为待买' : '全部标为已买'}</button><button onClick={copyList}><Copy size={17} /> 复制完整清单</button><button onClick={() => setShareOpen(true)}><Share2 size={17} /> 分享省钱战报</button></div>

      {firstEat.length > 0 && <section className="eat-first">
        <div className="eat-first-head"><Clock3 size={18} /><div><strong>先吃这些，别让折扣变成浪费</strong><small>按保鲜期从短到长排的：叶菜、水产最好 1–2 天内吃掉，肉类分装冷冻可以放更久。</small></div></div>
        <div className="eat-first-items">{firstEat.map(({ item, days }) => <span key={item.id}>{item.name}<em>{days <= 1 ? '今天' : days <= 3 ? `${days} 天内` : '5 天内'}</em></span>)}</div>
      </section>}

      <section className="weekly-template">
        <div><strong>每周固定采购</strong><small>{weekly?.items?.length ? `已存 ${weekly.items.length} 样：${weekly.items.join('、')}` : '把常买的存成模板，下周不用重新想'}</small></div>
        <div className="weekly-actions">
          {weekly?.items?.length
            ? <><button className="primary" onClick={repeatWeekly}>照模板再算一次</button><button onClick={saveWeekly}>更新模板</button></>
            : <button className="primary" onClick={saveWeekly}>存为每周模板</button>}
        </div>
      </section>

      <div className="store-lists">
        {saved.plan.stores.map((store, storeIndex) => <StoreCard key={store.channel.id} store={store} index={storeIndex} savedId={saved.id} checked={checked} onToggle={onToggle} onNotify={onNotify} onOpenNav={() => setNavOpen(true)} />)}
      </div>

      <section className="list-bottom-cta"><div><ShoppingBag size={24} /><span><strong>清单已经按渠道整理好</strong><small>复制后可发给家人，或逐项到对应平台下单</small></span></div><button className="primary-action" onClick={copyList}>复制清单去买菜 <ArrowRight size={18} /></button></section>
      <p className="data-disclaimer">菜比比不直接交易，实际库存与价格请以各平台下单页为准。</p>

      <Modal open={shareOpen} onClose={() => setShareOpen(false)} title="我的省钱战报" className="share-modal">
        <div className="share-card-preview"><div className="share-brand">菜比比 <span>CAIBIBI</span></div><p>这次买菜，聪明地省了</p><strong><small>¥</small>{formatMoney(saved.plan.savings)}</strong><div className="share-card-meta"><span>{saved.plan.name}</span><span>{selections.length} 种食材</span><span>{saved.plan.storeCount} 家采购</span></div><div className="share-card-items">{selections.slice(0, 4).map((selection) => <span key={selection.itemId}>{getItem(selection.itemId).name}</span>)}{selections.length > 4 && <span>等 {selections.length} 样</span>}</div><footer>会买菜，更会算。</footer></div>
        <div className="share-actions"><button onClick={copySavings}><Copy size={18} /> 复制文字战绩</button><button className="primary-action" onClick={saveShareImage}><Download size={18} /> 保存战报图片</button></div>
      </Modal>

      <Modal open={navOpen} onClose={() => setNavOpen(false)} title="到店导航" className="nav-modal">
        <MarketNav />
      </Modal>
    </div>
  )
}

function StoreCard({ store, index, savedId, checked, onToggle, onNotify, onOpenNav }) {
  const orderKey = `caibibi-order-${savedId}-${store.channel.id}`
  const [ids, setIds] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(orderKey) || 'null')
      if (Array.isArray(stored) && stored.length) return stored
    } catch { /* 忽略损坏的本地排序 */ }
    return store.items.map((selection) => selection.itemId)
  })
  const items = useMemo(() => {
    const map = new Map(store.items.map((selection) => [selection.itemId, selection]))
    const ordered = ids.map((id) => map.get(id)).filter(Boolean)
    const rest = store.items.filter((selection) => !ordered.some((entry) => entry.itemId === selection.itemId))
    return [...ordered, ...rest]
  }, [ids, store])

  const reorder = (next) => {
    setIds(next)
    localStorage.setItem(orderKey, JSON.stringify(next))
    onNotify('顺序已调整，按你的采购路线排好了')
  }

  return <section className="store-list" style={{ '--stack-index': index }}>
    <header><div><ChannelBadge channel={store.channel} /><span><h2>{store.channel.name}</h2><p>{store.channel.eta} · {store.items.length} 种食材 · 可拖动排序</p></span></div><div className="store-head-meta"><span>第 {index + 1} 站</span>{store.channel.id === 'market' && <button type="button" className="store-open" onClick={onOpenNav}><Navigation size={12} /> 到店导航</button>}{store.channel.home && <a className="store-open" href={store.channel.home} target="_blank" rel="noreferrer" onClick={() => onNotify(`演示版打开${store.channel.name.replace('买菜', '').replace('生活', '')}首页，实际价格与活动以平台为准`)}>去{store.channel.name.replace('买菜', '').replace('生活', '')} <ArrowUpRight size={13} /></a>}</div></header>
    <Reorder.Group as="div" axis="y" values={items.map((selection) => selection.itemId)} onReorder={reorder} className="store-list-items">
      {items.map((selection) => <ShoppingRow key={selection.itemId} selection={selection} checked={Boolean(checked[selection.itemId])} onToggle={() => onToggle(selection.itemId)} />)}
    </Reorder.Group>
    <footer><span>商品 ¥{formatMoney(store.goods)} · 配送 ¥{formatMoney(store.delivery)}{store.makeup > 0 ? ` · 凑单 ¥${formatMoney(store.makeup)}` : ''} · 优惠 −¥${formatMoney(store.discount)}</span><strong>小计 ¥{formatMoney(store.total)}</strong></footer>
  </section>
}

function ShoppingRow({ selection, checked, onToggle }) {
  const controls = useDragControls()
  const item = getItem(selection.itemId)
  return <Reorder.Item as="div" value={selection.itemId} dragListener={false} dragControls={controls} className="shopping-row" whileDrag={{ scale: 1.015 }}>
    <button type="button" className="drag-handle" onPointerDown={(event) => controls.start(event)} aria-label={`拖动调整${item.name}的顺序`}><GripVertical size={15} /></button>
    <button type="button" className={`shopping-item ${checked ? 'is-checked' : ''}`} onClick={onToggle}>
      <CheckMark checked={checked} /><ItemIcon category={item.category} /><span className="shopping-item-name"><strong>{item.name}</strong><small>{selection.offer.spec} × {selection.packs} · 保鲜 {shelfLifeOf(item)} 天</small></span><span className="shopping-item-price"><strong>¥{formatMoney(selection.cost)}</strong><small>¥{formatMoney(selection.offer.unitPrice)} / {item.unit === 'g' ? '500g' : item.pieceUnit}</small></span>
    </button>
  </Reorder.Item>
}
