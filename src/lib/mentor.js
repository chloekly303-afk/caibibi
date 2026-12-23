import { INGREDIENTS, RECIPES, getItem } from '../data/catalog.js'
import { calculatePlans, createBudgetBasket, money } from './engine.js'

const CHINESE = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
const readNumber = (value, fallback) => value ? (CHINESE[value] || Number(value)) : fallback

export const DIET_OPTIONS = ['无忌口', '不吃辣', '减脂', '素食', '高蛋白']

export const PANTRY_OPTIONS = [
  { id: 'egg', name: '鸡蛋', amount: 6, unit: '枚', label: '鸡蛋 6 枚' },
  { id: 'potato', name: '土豆', amount: 500, unit: 'g', label: '土豆 500g' },
  { id: 'tomato', name: '西红柿', amount: 300, unit: 'g', label: '西红柿 300g' },
  { id: 'rice', name: '大米', amount: 1000, unit: 'g', label: '大米 1kg' },
  { id: 'noodles', name: '面条', amount: 500, unit: 'g', label: '面条 500g' },
  { id: 'tofu', name: '豆腐', amount: 2, unit: '块', label: '豆腐 2 块' },
]

const findRecipe = (value) => RECIPES.find((recipe) => [recipe.name, ...(recipe.aliases || [])].includes(value))
const findIngredient = (value) => INGREDIENTS.find((item) => [item.name, ...item.aliases].includes(value))

export function detectSlots(rawText) {
  const text = rawText.trim()
  const slots = {}
  const people = text.match(/(\d+|[一二两三四五六七八九])\s*(?:个人|人(?!们))/)
  if (people) slots.people = Math.min(8, Math.max(1, readNumber(people[1], 2)))
  const days = text.match(/(\d+|[一二两三四五六七八九])\s*天/)
  if (days) slots.days = Math.min(7, Math.max(1, readNumber(days[1], 1)))
  if (/一周|一星期|7\s*天/.test(text)) slots.days = 7
  const budget = text.match(/(\d+(?:\.\d+)?)\s*元/)
  if (budget) slots.budget = Number(budget[1])
  if (/预算不限|不限预算|随便花|不设预算/.test(text)) slots.budget = 0
  if (/素食|吃素/.test(text)) slots.diet = '素食'
  else if (/减脂|低脂|控卡|健身餐/.test(text)) slots.diet = '减脂'
  else if (/高蛋白|增肌/.test(text)) slots.diet = '高蛋白'
  else if (/不吃辣|不要辣|清淡一点|清淡/.test(text)) slots.diet = '不吃辣'

  const recipe = RECIPES.find((entry) => [entry.name, ...(entry.aliases || [])].some((name) => text.includes(name)))
  const ingredient = INGREDIENTS.find((item) => [item.name, ...item.aliases].some((name) => text.includes(name)))
  if (recipe) slots.goal = recipe.name
  else if (ingredient) slots.goal = ingredient.name
  else if (/帮我搭配|随便|看着办|你定|家常菜|一周食材|配餐/.test(text)) slots.goal = '帮我搭配'
  return slots
}

export const STEP_ORDER = ['goal', 'scope', 'budget', 'diet', 'pantry']

export const STEPS = [
  { id: 'goal', label: '目标' },
  { id: 'scope', label: '人数' },
  { id: 'budget', label: '预算' },
  { id: 'diet', label: '偏好' },
  { id: 'pantry', label: '库存' },
]

export function questionFor(step, slots) {
  if (step === 'goal') {
    return {
      q: '先说说，这顿饭想吃什么？',
      hint: '一道菜、几样食材，或者直接让我搭配都可以。',
      chips: ['番茄炒蛋', '红烧肉', '一周家常菜', '帮我搭配'],
    }
  }
  if (step === 'scope') {
    if (slots.people && !slots.days) {
      return { q: `好的，${slots.people} 人我记下了。准备吃几天？`, hint: '按天数估算用量，吃几次就买几次。', chips: ['1 天', '3 天', '7 天'] }
    }
    if (!slots.people && slots.days) {
      return { q: `准备吃 ${slots.days} 天，几个人吃？`, hint: '人数决定每道菜的份量。', chips: ['1 人', '2 人', '3 人', '4 人'] }
    }
    return { q: '几个人吃、准备吃几天？', hint: '例如：两个人吃三天。', chips: ['1 人 · 1 天', '2 人 · 1 天', '2 人 · 3 天', '4 人 · 3 天'] }
  }
  if (step === 'budget') {
    return { q: '这趟采购想控制在多少预算？', hint: '没有概念也没关系，选“不限”我来按最优搭配。', chips: ['50 元', '80 元', '100 元', '150 元', '不限'] }
  }
  if (step === 'diet') {
    return { q: '口味或饮食上，有什么要照顾的吗？', hint: '我会据此替换食材，不牺牲蛋白质。', chips: DIET_OPTIONS }
  }
  return {
    q: '冰箱里已经有哪些食材？我会直接扣掉，不重复买。',
    hint: '可以多选，也可以直接说“都没有”。',
    chips: PANTRY_OPTIONS.map((item) => item.name),
    multi: true,
  }
}

export function nextStep(slots) {
  if (!slots.goal) return 'goal'
  if (!slots.people || !slots.days) return 'scope'
  if (slots.budget === undefined) return 'budget'
  if (!slots.diet) return 'diet'
  if (!slots.pantry) return 'pantry'
  return null
}

export function slotValue(id, slots) {
  if (id === 'goal') return slots.goal || ''
  if (id === 'scope') return slots.people && slots.days ? `${slots.people} 人 · ${slots.days} 天` : ''
  if (id === 'budget') return slots.budget === undefined ? '' : slots.budget ? `¥${slots.budget}` : '不限'
  if (id === 'diet') return slots.diet || ''
  if (id === 'pantry') return (slots.pantry || []).map((item) => item.label).join('、') || ((slots.pantry && !slots.pantry.length) ? '无库存' : '')
  return ''
}

export function mergeAnswer(step, text, current, pickedPantry = []) {
  const next = { ...current, ...detectSlots(text) }
  if (step === 'goal') {
    if (!next.goal) {
      const hasContext = next.people || next.days || next.budget !== undefined
      next.goal = hasContext || /搭配|随便|看着办|你定/.test(text) ? '帮我搭配' : text
    }
  }
  if (step === 'scope') {
    if (!next.people && !next.days) {
      next.people = 2
      next.days = 1
    }
  }
  if (step === 'budget' && next.budget === undefined) {
    const value = Number(text.replace(/[^\d.]/g, ''))
    next.budget = Number.isFinite(value) && value > 0 ? value : 0
  }
  if (step === 'diet' && !next.diet) {
    next.diet = /素/.test(text) ? '素食' : /辣/.test(text) ? '不吃辣' : /减脂|低脂|控卡/.test(text) ? '减脂' : /蛋白|增肌/.test(text) ? '高蛋白' : '无忌口'
  }
  if (step === 'pantry') {
    const found = PANTRY_OPTIONS.filter((item) => text.includes(item.name))
    if (/没有|都没|不需要|不用|空/.test(text)) next.pantry = []
    else if (found.length) next.pantry = found
    else next.pantry = pickedPantry
  }
  return next
}

const scaleAmount = (amount, unit, factor) => {
  const raw = amount * factor
  if (unit === 'g') return Math.max(50, Math.round(raw / 50) * 50)
  return Math.max(1, Math.round(raw))
}

const addItem = (items, id, amount) => {
  const found = items.find((entry) => entry.id === id)
  if (found) found.amount += amount
  else items.push({ id, amount })
}

export function buildMentorPlan(slots) {
  const people = slots.people || 2
  const days = slots.days || 1
  const budget = Number(slots.budget) || 0
  const diet = slots.diet || '无忌口'
  const notes = []
  const recipe = findRecipe(slots.goal)
  const ingredient = findIngredient(slots.goal)
  let items = []
  let recipeName = ''
  let menu = []

  if (recipe) {
    const factor = (people / 2) * days
    items = recipe.items.map((entry) => {
      const item = getItem(entry.id)
      return { id: entry.id, amount: scaleAmount(entry.amount, item.unit, factor) }
    })
    recipeName = days > 1 ? `${recipe.name} · ${days} 次` : recipe.name
    notes.push(`按 ${people} 人、${days} 天拆解用量，包装份数向上取整`)
  } else if (ingredient) {
    items = [{ id: ingredient.id, amount: scaleAmount(ingredient.defaultAmount, ingredient.unit, (people / 2) * days) }]
    recipeName = ingredient.name
  } else {
    const basket = createBudgetBasket(budget || 100, people, days)
    items = basket.items
    recipeName = basket.recipeName
    menu = basket.menu || []
    notes.push('没有指定菜谱，按人数与天数搭了一套家常组合')
  }

  if (diet === '素食') {
    const removed = items.filter((entry) => ['肉蛋', '水产'].includes(getItem(entry.id).category))
    if (removed.length) {
      items = items.filter((entry) => !removed.some((item) => item.id === entry.id))
      addItem(items, 'tofu', Math.max(2, people))
      addItem(items, 'mushroom', 200)
      notes.push('素食模式：肉蛋水产已替换为豆腐与菌菇，蛋白质不缺席')
    }
  }

  if (diet === '减脂') {
    const swaps = { porkbelly: 'chickenbreast', ribs: 'chickenbreast', wings: 'chickenbreast', beefshank: 'chickenbreast', beef: 'chickenbreast' }
    let swapped = false
    items = items.map((entry) => {
      if (!swaps[entry.id]) return entry
      swapped = true
      return { id: swaps[entry.id], amount: scaleAmount(entry.amount, 'g', 1) }
    })
    if (swapped) notes.push('减脂模式：高脂肉类换成鸡胸肉，整单热量更轻')
  }

  if (diet === '高蛋白') {
    addItem(items, 'chickenbreast', 300)
    addItem(items, 'egg', 6)
    notes.push('高蛋白模式：额外加入 300g 鸡胸肉与 6 枚鸡蛋')
  }

  if (diet === '不吃辣') {
    const before = items.length
    items = items.filter((entry) => entry.id !== 'pepper')
    if (items.length < before) notes.push('已去掉青椒，整单按不辣处理')
  }

  if (diet !== '无忌口' && menu.length) {
    menu = []
    notes.push('菜单已按饮食偏好重排，避免出现不符合条件的菜')
  }

  const pantry = slots.pantry || []
  if (pantry.length) {
    items = items.map((entry) => {
      const stock = pantry.find((item) => item.id === entry.id)
      if (!stock) return entry
      const left = entry.amount - stock.amount
      return left > 0 ? { ...entry, amount: left } : null
    }).filter(Boolean)
    notes.push(`已扣掉冰箱里的 ${pantry.map((item) => item.label).join('、')}，不重复购买`)
  }

  if (!items.length) {
    items = [{ id: 'greens', amount: 300 }, { id: 'garlic', amount: 20 }]
    notes.push('主食材家里都有，这顿只需补一份时蔬')
  }

  const merged = new Map()
  items.forEach((entry) => merged.set(entry.id, { id: entry.id, amount: (merged.get(entry.id)?.amount || 0) + entry.amount }))
  const finalItems = [...merged.values()]

  const result = calculatePlans(finalItems)
  const plan = result.plans.smart
  notes.push(`${plan.storeCount} 家店组合：商品 ¥${money(plan.goods)} + 配送 ¥${money(plan.delivery)} − 优惠 ¥${money(plan.discount)}`)

  if (budget > 0) {
    if (plan.total <= budget) notes.push(`预算余 ¥${money(budget - plan.total)}，已留出临时加菜空间`)
    else notes.push(`比预算高 ¥${money(plan.total - budget)}，方案页给了可替换的低价选项`)
  }

  return {
    result,
    notes,
    intent: {
      items: finalItems,
      recipeName,
      budget,
      people,
      days,
      diet,
      pantry: pantry.map((item) => item.label),
      pantryIds: pantry.map((item) => item.id),
      menu,
    },
  }
}
