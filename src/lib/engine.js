import { CHANNELS, INGREDIENTS, RECIPES, getItem, getOffers } from '../data/catalog.js'

export const money = (value) => Math.round((value + Number.EPSILON) * 100) / 100
export const formatMoney = (value) => money(value).toFixed(Number.isInteger(money(value)) ? 0 : 2).replace(/\.0$/, '')
export const formatAmount = (item, amount) => item.unit === 'g'
  ? amount >= 1000 ? `${money(amount / 1000)}kg` : `${amount}g`
  : `${amount}${item.pieceUnit}`

const uniqueItems = (items) => {
  const map = new Map()
  items.forEach(({ id, amount }) => {
    if (getItem(id)) map.set(id, { id, amount: (map.get(id)?.amount || 0) + amount })
  })
  return [...map.values()]
}

const getExplicitAmount = (text, alias, item) => {
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = text.match(new RegExp(`${escaped}\\s*(\\d+(?:\\.\\d+)?)\\s*(公斤|千克|克|斤|g|kg|个|枚|块|盒|杯|根|份)?`, 'i'))
  if (!match) return item.defaultAmount
  const value = Number(match[1])
  const unit = match[2]
  if (!unit) return item.defaultAmount
  if (item.unit === 'g') {
    if (unit === '斤') return value * 500
    if (unit === '公斤' || unit === '千克' || unit === 'kg') return value * 1000
    if (unit === '克' || unit === 'g') return value
    return item.defaultAmount
  }
  if (unit === '份') return value
  return value
}

export function parseIntent(rawText) {
  const text = rawText.trim().toLowerCase()
  const budget = Number(text.match(/(\d+(?:\.\d+)?)\s*元/)?.[1] || 0)
  const chineseNumbers = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
  const readCount = (value, fallback) => value ? (chineseNumbers[value] || Number(value)) : fallback
  const people = readCount(text.match(/(\d+|[一二两三四五六七八九])\s*(?:个人|人)/)?.[1], 2)
  const days = readCount(text.match(/(\d+|[一二两三四五六七八九])\s*天/)?.[1], 1)
  const items = []
  let recipeName = ''

  RECIPES.forEach((recipe) => {
    const names = [recipe.name, ...(recipe.aliases || [])]
    if (names.some((name) => text.includes(name.toLowerCase()))) {
      items.push(...recipe.items)
      recipeName = recipe.name
    }
  })

  const aliases = INGREDIENTS.flatMap((item) => [item.name, ...item.aliases].map((alias) => ({ item, alias })))
    .sort((a, b) => b.alias.length - a.alias.length)
  aliases.forEach(({ item, alias }) => {
    if (text.includes(alias.toLowerCase()) && !items.some((entry) => entry.id === item.id)) {
      items.push({ id: item.id, amount: getExplicitAmount(text, alias, item) })
    }
  })

  if (!items.length && budget) return { ...createBudgetBasket(budget, people, days), budget, people, days }
  return {
    items: uniqueItems(items),
    unknown: items.length ? '' : rawText.trim(),
    recipeName,
    budget,
    people,
    days,
    menu: [],
  }
}

function getSelection(item, offer) {
  const packs = Math.max(1, Math.ceil(item.amount / offer.specAmount))
  return {
    itemId: item.id,
    channelId: offer.channelId,
    offer,
    packs,
    cost: money(packs * offer.price),
  }
}

function buildPlan(selections, id, name, description) {
  const goods = money(selections.reduce((sum, selection) => sum + selection.cost, 0))
  const stores = CHANNELS.filter((channel) => selections.some((selection) => selection.channelId === channel.id)).map((channel) => {
    const items = selections.filter((selection) => selection.channelId === channel.id)
    const subtotal = money(items.reduce((sum, selection) => sum + selection.cost, 0))
    const delivery = subtotal >= channel.freeShipping ? 0 : channel.deliveryFee
    const discount = channel.coupon && subtotal >= channel.coupon.threshold ? channel.coupon.discount : 0
    const makeup = money(Math.max(0, channel.minOrder - subtotal))
    return {
      channel,
      items,
      goods: subtotal,
      delivery,
      discount,
      makeup,
      total: money(subtotal + delivery + makeup - discount),
    }
  })
  const total = money(stores.reduce((sum, store) => sum + store.total, 0))
  const delivery = money(stores.reduce((sum, store) => sum + store.delivery, 0))
  const discount = money(stores.reduce((sum, store) => sum + store.discount, 0))
  const makeup = money(stores.reduce((sum, store) => sum + store.makeup, 0))
  const freshness = selections.length
    ? selections.reduce((sum, selection) => sum + selection.offer.freshness * selection.cost, 0) / Math.max(goods, 1)
    : 0
  const convenience = stores.length
    ? stores.reduce((sum, store) => sum + store.channel.convenience, 0) / stores.length - (stores.length - 1) * 0.3
    : 0
  return { id, name, description, selections, stores, goods, total, delivery, discount, makeup, freshness, convenience, storeCount: stores.length }
}

function combinations(values, size) {
  if (size === 0) return [[]]
  if (values.length < size) return []
  return values.flatMap((value, index) => combinations(values.slice(index + 1), size - 1).map((rest) => [value, ...rest]))
}

export function calculatePlans(rawItems) {
  const items = rawItems.map((entry) => ({ ...getItem(entry.id), amount: entry.amount })).filter((item) => item.id)
  const singleCandidates = CHANNELS.map((channel) => {
    const selections = items.map((item) => getSelection(item, getOffers(item.id).find((offer) => offer.channelId === channel.id)))
    return buildPlan(selections, `single-${channel.id}`, '单店买齐', `${channel.name}一次送达，最省事`)
  })
  const single = singleCandidates.reduce((best, plan) => plan.total < best.total ? plan : best, singleCandidates[0])
  single.id = 'single'
  single.description = `${single.stores[0].channel.name}一次买齐，少跑少等`

  const subsets = [...combinations(CHANNELS, 2), ...combinations(CHANNELS, 3)]
  const splitCandidates = subsets.map((channels) => {
    const ids = channels.map((channel) => channel.id)
    const selections = items.map((item) => {
      const offers = getOffers(item.id).filter((offer) => ids.includes(offer.channelId))
      const best = offers.reduce((current, offer) => {
        const selection = getSelection(item, offer)
        return !current || selection.cost < current.cost ? selection : current
      }, null)
      return best
    })
    return buildPlan(selections, 'split', '分店低价', '逐项选低价，最多三店')
  })
  const split = splitCandidates.reduce((best, plan) => plan.total < best.total ? plan : best, splitCandidates[0])
  split.description = `${split.storeCount} 家组合购买，商品价格更低`

  const maxTotal = Math.max(...singleCandidates.map((plan) => plan.total))
  const minTotal = Math.min(single.total, split.total)
  const range = Math.max(maxTotal - minTotal, 1)
  const withScores = [...singleCandidates, split].map((plan) => {
    const priceScore = 65 + 35 * (maxTotal - plan.total) / range
    const score = money(priceScore * 0.6 + plan.freshness / 5 * 100 * 0.2 + plan.convenience / 5 * 100 * 0.2)
    return { ...plan, score }
  })
  const scored = withScores.reduce((best, plan) => plan.score > best.score ? plan : best, withScores[0])
  const smart = { ...scored, id: 'smart', name: '综合推荐', description: '平衡价格、新鲜度与采购便利性' }
  const plans = { single, split, smart }
  Object.values(plans).forEach((plan) => {
    plan.savings = money(maxTotal - plan.total)
    plan.averageSavings = money(singleCandidates.reduce((sum, planItem) => sum + planItem.total, 0) / singleCandidates.length - plan.total)
  })
  return {
    plans,
    items,
    maxTotal: money(maxTotal),
    averageTotal: money(singleCandidates.reduce((sum, plan) => sum + plan.total, 0) / singleCandidates.length),
    channelCount: CHANNELS.length,
  }
}

export function createBudgetBasket(budget = 100, people = 2, days = 3) {
  const scale = Math.max(0.5, people * days / 6)
  const scaled = (id, amount) => ({ id, amount: Math.max(getItem(id).unit === 'g' ? 50 : 1, Math.round(amount * scale / (getItem(id).unit === 'g' ? 50 : 1)) * (getItem(id).unit === 'g' ? 50 : 1)) })
  const items = ['rice', 'egg', 'tomato', 'potato', 'greens', 'carrot'].map((id) => {
    const defaults = { rice: 1000, egg: 12, tomato: 500, potato: 500, greens: 500, carrot: 300 }
    return scaled(id, defaults[id])
  })
  const optional = [
    ['chickenbreast', 500, '土豆炖鸡'],
    ['porkloin', 400, '洋葱炒里脊'],
    ['broccoli', 400, '蒜蓉西兰花'],
    ['onion', 300, ''],
    ['seabass', 500, '香煎鲈鱼'],
    ['apple', 500, ''],
  ]
  optional.forEach(([id, amount]) => {
    const next = [...items, scaled(id, amount)]
    const result = calculatePlans(next)
    if (result.plans.smart.total <= budget || items.length < 7) items.push(scaled(id, amount))
  })
  const menus = [
    ['番茄炒蛋', '清炒时蔬'],
    [items.some((item) => item.id === 'chickenbreast') ? '土豆炖鸡' : '香煎土豆', items.some((item) => item.id === 'broccoli') ? '蒜蓉西兰花' : '胡萝卜炒蛋'],
    [items.some((item) => item.id === 'porkloin') ? '洋葱炒里脊' : '家常炒蛋', '时蔬汤'],
    [items.some((item) => item.id === 'seabass') ? '香煎鲈鱼' : '鸡肉时蔬', '清炒油麦菜'],
    ['番茄炖土豆', '家常小炒'],
    ['鸡肉盖饭', '蒜香时蔬'],
    ['里脊小炒', '番茄蛋汤'],
  ]
  return { items, recipeName: `${people} 人 ${days} 天预算配餐`, menu: menus.slice(0, Math.min(days, 7)) }
}

export function copyText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text)
  const textarea = document.createElement('textarea')
  textarea.value = text
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  textarea.remove()
  return Promise.resolve()
}
