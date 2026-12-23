import { useMemo } from 'react'
import { ArrowRight, RefreshCw, Route, Sparkles, TrendingDown } from 'lucide-react'
import { getChannel, getOffers, getTrend } from '../data/catalog'
import { calculatePlans, formatMoney, money } from '../lib/engine'

const SWAPS = {
  porkbelly: 'chickenbreast',
  beefshank: 'porkloin',
  beef: 'chickenbreast',
  salmon: 'seabass',
  shrimp: 'chickenbreast',
  ribs: 'chickenleg',
  wings: 'chickenleg',
  seabass: 'chickenleg',
}

export default function AIBrief({ result, plan, onUpdateItems, onNotify, onOpenMentor }) {
  const single = result.plans.single
  const split = result.plans.split

  const storeGap = useMemo(() => {
    const gap = money(Math.abs(single.total - split.total))
    if (gap < 0.5) return { title: '单店与分店打平', body: `${plan.storeCount} 家店组合，价格与便利性平衡得刚好。` }
    if (split.total < single.total) return { title: `拆店再省 ¥${formatMoney(gap)}`, body: `分店组合跑 ${split.storeCount} 家店，代价是多一份配送与等待。` }
    return { title: `单店反而省 ¥${formatMoney(gap)}`, body: `${single.storeCount} 家店一次买齐，少一份配送，整单更低。` }
  }, [single, split, plan])

  const channelGap = useMemo(() => {
    const stores = new Map(plan.stores.map((store) => [store.channel.id, store]))
    let best = null
    plan.selections.forEach((selection) => {
      getOffers(selection.itemId).forEach((offer) => {
        if (offer.channelId === selection.channelId) return
        const channel = getChannel(offer.channelId)
        const altCost = money(offer.price * selection.packs)
        const existing = stores.get(offer.channelId)
        let nextTotal
        if (existing && existing.items.length > 1) {
          const goods = money(existing.goods - selection.cost + altCost)
          const delivery = goods >= channel.freeShipping ? 0 : channel.deliveryFee
          const discount = channel.coupon && goods >= channel.coupon.threshold ? channel.coupon.discount : 0
          const makeup = money(Math.max(0, channel.minOrder - goods))
          nextTotal = money(plan.total - existing.total + goods + delivery + makeup - discount)
        } else {
          const delivery = altCost >= channel.freeShipping ? 0 : channel.deliveryFee
          const discount = channel.coupon && altCost >= channel.coupon.threshold ? channel.coupon.discount : 0
          const makeup = money(Math.max(0, channel.minOrder - altCost))
          nextTotal = money(plan.total + altCost + delivery + makeup - discount)
        }
        const saving = money(plan.total - nextTotal)
        if (saving >= 1 && (!best || saving > best.saving)) {
          best = { saving, item: result.items.find((entry) => entry.id === selection.itemId), channel, newStore: !existing }
        }
      })
    })
    return best
  }, [plan, result.items])

  const timing = useMemo(() => {
    const lows = result.items.filter((item) => {
      const trend = getTrend(item.id)
      const average = trend.reduce((sum, value) => sum + value, 0) / trend.length
      return trend[trend.length - 1] <= average
    }).length
    return { lows, total: result.items.length }
  }, [result.items])

  const swap = useMemo(() => {
    let best = null
    result.items.forEach((entry) => {
      const target = SWAPS[entry.id]
      if (!target || result.items.some((item) => item.id === target)) return
      const nextItems = result.items.map((item) => item.id === entry.id ? { id: target, amount: item.amount } : { id: item.id, amount: item.amount })
      const nextTotal = calculatePlans(nextItems).plans.smart.total
      const saving = money(plan.total - nextTotal)
      if (saving >= 2 && (!best || saving > best.saving)) {
        best = { saving, from: entry, target, items: nextItems }
      }
    })
    return best
  }, [result.items, plan.total])

  return (
    <section className="ai-brief">
      <header className="ai-brief-head">
        <div><span className="ai-brief-mark"><Sparkles size={17} /></span><div><strong>精算备注</strong><small>按五个渠道报价与近 7 日走势，替你做完取舍</small></div></div>
        <button onClick={onOpenMentor}>换个问法 <ArrowRight size={15} /></button>
      </header>

      <div className="ai-brief-grid">
        <article><span><Route size={14} /> 方案取舍</span><strong>{storeGap.title}</strong><p>{storeGap.body}</p></article>
        <article><span><RefreshCw size={14} /> 渠道机会</span><strong>{channelGap ? `再省 ¥${formatMoney(channelGap.saving)}` : '已贴近底价'}</strong><p>{channelGap ? `${channelGap.item.name}换到${channelGap.channel.name}，${channelGap.newStore ? '含配送与起送差额后' : '不增加门店，'}整单更低。` : '当前组合已经接近各渠道的最低采购价。'}</p></article>
        <article><span><TrendingDown size={14} /> 价格时机</span><strong>{timing.lows}/{timing.total} 种在低位</strong><p>{timing.lows >= timing.total / 2 ? '多数食材不高于近 7 日均价，适合现在下单。' : '部分食材处在高位，先买刚需、其余可等两天。'}</p></article>
      </div>

      {swap && <div className="ai-swap">
        <div><span><Sparkles size={14} /> 替代建议</span><p><strong>{swap.from.name} → {swap.target === 'chickenbreast' ? '鸡胸肉' : swap.target === 'porkloin' ? '猪里脊' : swap.target === 'chickenleg' ? '鸡腿' : '鲈鱼'}</strong>，做法相近，整单预计再省 ¥{formatMoney(swap.saving)}。</p></div>
        <button onClick={() => { onUpdateItems(swap.items); onNotify(`已替换食材，三个方案重新精算`) }}>替换并重算 <ArrowRight size={14} /></button>
      </div>}
    </section>
  )
}
