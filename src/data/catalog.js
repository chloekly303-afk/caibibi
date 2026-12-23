export const CHANNELS = [
  { id: 'hema', name: '盒马', short: '盒', priceFactor: 1.09, deliveryFee: 5, freeShipping: 49, minOrder: 20, coupon: { threshold: 59, discount: 6 }, freshness: 4.8, convenience: 4.6, eta: '最快 30 分钟', color: '#1677ff', home: 'https://www.freshippo.com/' },
  { id: 'meituan', name: '美团买菜', short: '美', priceFactor: 1.01, deliveryFee: 3, freeShipping: 39, minOrder: 20, coupon: { threshold: 49, discount: 5 }, freshness: 4.6, convenience: 4.9, eta: '最快 25 分钟', color: '#f6b80a', home: 'https://www.meituan.com/' },
  { id: 'dingdong', name: '叮咚买菜', short: '叮', priceFactor: 1.05, deliveryFee: 4, freeShipping: 39, minOrder: 25, coupon: { threshold: 59, discount: 8 }, freshness: 4.7, convenience: 4.7, eta: '最快 29 分钟', color: '#20a464', home: 'https://www.100.me/' },
  { id: 'yonghui', name: '永辉生活', short: '永', priceFactor: 0.96, deliveryFee: 3, freeShipping: 59, minOrder: 20, coupon: { threshold: 69, discount: 10 }, freshness: 4.3, convenience: 4.2, eta: '最快 45 分钟', color: '#e34d35', home: 'https://www.yonghui.com.cn/' },
  { id: 'market', name: '社区菜场', short: '邻', priceFactor: 0.9, deliveryFee: 0, freeShipping: 0, minOrder: 0, coupon: null, freshness: 4.9, convenience: 3.7, eta: '步行约 8 分钟', color: '#64845f' },
]

const makeItem = (id, name, category, unit, basePrice, defaultAmount, packs, aliases = [], pieceUnit = '个') => ({
  id, name, category, unit, basePrice, defaultAmount, packs, aliases, pieceUnit,
})

export const INGREDIENTS = [
  makeItem('tomato', '西红柿', '蔬菜', 'g', 4.9, 300, [300, 400, 500, 600, 1000], ['番茄']),
  makeItem('potato', '土豆', '蔬菜', 'g', 2.8, 400, [400, 500, 600, 1000]),
  makeItem('cucumber', '黄瓜', '蔬菜', 'g', 3.6, 400, [300, 400, 500, 600]),
  makeItem('broccoli', '西兰花', '蔬菜', 'g', 6.8, 400, [300, 400, 500, 600], ['绿花菜']),
  makeItem('lettuce', '生菜', '蔬菜', 'g', 3.2, 300, [250, 300, 400, 500]),
  makeItem('spinach', '菠菜', '蔬菜', 'g', 4.5, 300, [250, 300, 400, 500]),
  makeItem('greens', '油麦菜', '蔬菜', 'g', 3.9, 400, [300, 400, 500, 600], ['青菜', '时蔬']),
  makeItem('carrot', '胡萝卜', '蔬菜', 'g', 2.6, 300, [300, 400, 500, 600]),
  makeItem('onion', '洋葱', '蔬菜', 'g', 3.1, 300, [300, 400, 500, 600]),
  makeItem('pepper', '青椒', '蔬菜', 'g', 4.2, 200, [200, 300, 400, 500], ['尖椒']),
  makeItem('mushroom', '香菇', '蔬菜', 'g', 8.8, 200, [150, 200, 300, 500], ['鲜香菇']),
  makeItem('enoki', '金针菇', '蔬菜', 'g', 4.5, 150, [150, 200, 300, 400]),
  makeItem('wintermelon', '冬瓜', '蔬菜', 'g', 2.2, 400, [400, 500, 600, 1000]),
  makeItem('eggplant', '茄子', '蔬菜', 'g', 4.6, 400, [300, 400, 500, 600]),
  makeItem('corn', '玉米', '蔬菜', 'piece', 3.5, 2, [1, 2, 4], ['甜玉米'], '根'),
  makeItem('egg', '鸡蛋', '肉蛋', 'piece', 0.85, 4, [4, 6, 10, 12, 15], ['鲜鸡蛋'], '枚'),
  makeItem('porkbelly', '五花肉', '肉蛋', 'g', 28.8, 500, [300, 400, 500, 600, 1000]),
  makeItem('porkloin', '猪里脊', '肉蛋', 'g', 26.8, 300, [250, 300, 400, 500], ['里脊肉']),
  makeItem('beefshank', '牛腱子', '肉蛋', 'g', 49.8, 500, [300, 400, 500, 600, 1000], ['牛腱']),
  makeItem('beef', '牛肉片', '肉蛋', 'g', 42.8, 300, [200, 250, 300, 500], ['牛肉']),
  makeItem('chickenbreast', '鸡胸肉', '肉蛋', 'g', 13.8, 500, [300, 400, 500, 600, 1000]),
  makeItem('chickenleg', '鸡腿', '肉蛋', 'g', 12.8, 400, [300, 400, 500, 600, 1000]),
  makeItem('wings', '鸡翅中', '肉蛋', 'g', 28.8, 500, [300, 400, 500, 600, 1000], ['鸡翅']),
  makeItem('ribs', '排骨', '肉蛋', 'g', 32.8, 400, [300, 400, 500, 600, 1000], ['猪排骨']),
  makeItem('seabass', '鲈鱼', '水产', 'g', 25.8, 500, [400, 500, 600, 750], ['鲜鲈鱼']),
  makeItem('shrimp', '虾仁', '水产', 'g', 35.8, 250, [150, 200, 250, 300, 500]),
  makeItem('hairtail', '带鱼', '水产', 'g', 19.8, 400, [300, 400, 500, 600]),
  makeItem('salmon', '三文鱼', '水产', 'g', 68, 200, [150, 200, 250, 300, 500]),
  makeItem('apple', '苹果', '水果', 'g', 6.8, 500, [400, 500, 600, 1000], ['红富士']),
  makeItem('banana', '香蕉', '水果', 'g', 4.5, 500, [400, 500, 600, 1000]),
  makeItem('orange', '橙子', '水果', 'g', 7.8, 500, [400, 500, 600, 1000], ['脐橙']),
  makeItem('blueberry', '蓝莓', '水果', 'g', 39.6, 125, [125, 250, 500]),
  makeItem('tofu', '豆腐', '豆乳', 'piece', 3.5, 2, [1, 2, 4], ['嫩豆腐'], '块'),
  makeItem('milk', '牛奶', '豆乳', 'piece', 3.2, 2, [1, 2, 6, 12], ['纯牛奶'], '盒'),
  makeItem('yogurt', '酸奶', '豆乳', 'piece', 8.8, 1, [1, 2, 4], ['风味酸奶'], '杯'),
  makeItem('rice', '大米', '粮油', 'g', 5.2, 1000, [500, 1000, 2500, 5000]),
  makeItem('noodles', '面条', '粮油', 'g', 4.5, 500, [300, 400, 500, 1000], ['鲜面条']),
  makeItem('oil', '食用油', '粮油', 'g', 13.8, 500, [500, 900, 1000], ['菜籽油']),
  makeItem('garlic', '大蒜', '蔬菜', 'g', 9.8, 30, [50, 100, 200, 500], ['蒜头']),
  makeItem('ginger', '生姜', '蔬菜', 'g', 12.8, 20, [50, 100, 200, 500], ['姜']),
]

const SHELF_LIFE = {
  tomato: 5, potato: 14, cucumber: 5, broccoli: 4, lettuce: 2, spinach: 2, greens: 2, carrot: 14, onion: 21,
  pepper: 7, mushroom: 3, enoki: 5, wintermelon: 10, eggplant: 5, corn: 3,
  egg: 21, porkbelly: 2, porkloin: 2, beefshank: 3, beef: 1, chickenbreast: 2, chickenleg: 2, wings: 2, ribs: 2,
  seabass: 1, shrimp: 1, hairtail: 2, salmon: 1,
  apple: 14, banana: 4, orange: 14, blueberry: 4,
  tofu: 3, milk: 7, yogurt: 14,
  rice: 180, noodles: 5, oil: 240, garlic: 30, ginger: 30,
}

const READY_TO_EAT = ['apple', 'banana', 'orange', 'blueberry', 'milk', 'yogurt', 'tomato', 'cucumber']

export const shelfLifeOf = (item) => SHELF_LIFE[typeof item === 'string' ? item : item.id] ?? 7
export const cookModeOf = (item) => READY_TO_EAT.includes(typeof item === 'string' ? item : item.id) ? '免开火' : '需开火'

export const RECIPES = [
  { id: 'tomato-egg', name: '番茄炒蛋', aliases: ['西红柿炒蛋'], items: [{ id: 'tomato', amount: 300 }, { id: 'egg', amount: 4 }], steps: ['鸡蛋加一小勺清水打散，热锅冷油炒到刚凝固就盛出。', '番茄切块下锅炒出汁，回锅鸡蛋，加盐和半勺糖翻两下出锅。'] },
  { id: 'braised-pork', name: '红烧肉', items: [{ id: 'porkbelly', amount: 500 }, { id: 'ginger', amount: 20 }, { id: 'garlic', amount: 30 }], steps: ['五花肉冷水下锅焯 3 分钟，捞出擦干，小火煸到四面微黄。', '加冰糖炒出糖色，倒生抽老抽和热水没过肉，小火炖 45 分钟收汁。'] },
  { id: 'curry-chicken', name: '咖喱鸡', items: [{ id: 'chickenleg', amount: 400 }, { id: 'potato', amount: 300 }, { id: 'carrot', amount: 150 }, { id: 'onion', amount: 150 }], steps: ['鸡腿切块煎到表面金黄，下洋葱炒软。', '加土豆胡萝卜和热水煮 15 分钟，放咖喱块搅到浓稠即可。'] },
  { id: 'yuxiang-pork', name: '鱼香肉丝', items: [{ id: 'porkloin', amount: 300 }, { id: 'pepper', amount: 100 }, { id: 'carrot', amount: 100 }, { id: 'garlic', amount: 20 }], steps: ['里脊切丝，用料酒、淀粉抓匀腌 10 分钟。', '调好糖醋汁，肉丝滑炒变色后下配菜，倒汁大火收浓。'] },
  { id: 'garlic-broccoli', name: '蒜蓉西兰花', items: [{ id: 'broccoli', amount: 400 }, { id: 'garlic', amount: 30 }] },
  { id: 'ribs-soup', name: '冬瓜排骨汤', items: [{ id: 'ribs', amount: 400 }, { id: 'wintermelon', amount: 400 }, { id: 'ginger', amount: 20 }] },
  { id: 'cola-wings', name: '可乐鸡翅', items: [{ id: 'wings', amount: 500 }, { id: 'ginger', amount: 20 }] },
  { id: 'seasonal-greens', name: '清炒时蔬', items: [{ id: 'greens', amount: 400 }, { id: 'garlic', amount: 20 }] },
  { id: 'fried-seabass', name: '香煎鲈鱼', items: [{ id: 'seabass', amount: 500 }, { id: 'ginger', amount: 20 }] },
  { id: 'mushroom-tofu', name: '菌菇豆腐汤', items: [{ id: 'tofu', amount: 2 }, { id: 'mushroom', amount: 150 }, { id: 'enoki', amount: 150 }] },
  { id: 'weekly', name: '一周食材', aliases: ['一周菜单', '囤一周菜'], items: [
    { id: 'egg', amount: 10 }, { id: 'chickenbreast', amount: 500 }, { id: 'porkloin', amount: 500 },
    { id: 'seabass', amount: 500 }, { id: 'tomato', amount: 500 }, { id: 'potato', amount: 500 },
    { id: 'broccoli', amount: 400 }, { id: 'greens', amount: 500 }, { id: 'carrot', amount: 300 },
    { id: 'onion', amount: 300 }, { id: 'rice', amount: 1000 }, { id: 'apple', amount: 500 },
  ] },
]

const hash = (value) => {
  let result = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    result ^= value.charCodeAt(i)
    result = Math.imul(result, 16777619)
  }
  return Math.abs(result)
}

const randomFrom = (key) => (hash(key) % 1000) / 1000
const money = (value) => Math.round(value * 100) / 100

export const OFFERS = Object.fromEntries(INGREDIENTS.map((item) => [
  item.id,
  CHANNELS.map((channel, channelIndex) => {
    const specAmount = item.packs[(hash(item.id) + channelIndex) % item.packs.length]
    const variation = 0.91 + randomFrom(`${item.id}-${channel.id}`) * 0.19
    const factor = channel.priceFactor * variation
    const rawPrice = item.basePrice * (item.unit === 'g' ? specAmount / 500 : specAmount) * factor
    const price = Math.max(0.5, Math.round(rawPrice * 10) / 10)
    const hasDiscount = randomFrom(`discount-${item.id}-${channel.id}`) > 0.72
    return {
      id: `${item.id}-${channel.id}`,
      channelId: channel.id,
      price,
      originalPrice: hasDiscount ? money(price * 1.14) : null,
      specAmount,
      spec: item.unit === 'g' ? `${specAmount}g / 份` : `${specAmount}${item.pieceUnit} / 份`,
      unitPrice: money(item.unit === 'g' ? price * 500 / specAmount : price / specAmount),
      freshness: Math.min(5, channel.freshness + (randomFrom(`fresh-${item.id}-${channel.id}`) - 0.5) * 0.2),
      stock: randomFrom(`stock-${item.id}-${channel.id}`) > 0.18 ? '现货' : '仅剩少量',
    }
  }),
]))

export const getItem = (id) => INGREDIENTS.find((item) => item.id === id)
export const getChannel = (id) => CHANNELS.find((channel) => channel.id === id)
export const getOffers = (id) => OFFERS[id] || []
export const getCurrentAverage = (id) => {
  const offers = getOffers(id)
  return offers.length ? offers.reduce((sum, offer) => sum + offer.unitPrice, 0) / offers.length : 0
}

export const getTrend = (id) => {
  const current = getCurrentAverage(id)
  return Array.from({ length: 7 }, (_, index) => {
    const wave = (randomFrom(`trend-${id}-${index}`) - 0.5) * 0.16
    const drift = (6 - index) * (randomFrom(`drift-${id}`) - 0.42) * 0.018
    return money(current * (index === 6 ? 1 : 1 + wave + drift))
  })
}

export const getDeals = () => INGREDIENTS.map((item) => {
  const offers = getOffers(item.id)
  const lowest = Math.min(...offers.map((offer) => offer.unitPrice))
  const average = getCurrentAverage(item.id)
  const trend = getTrend(item.id)
  const previous = trend[5]
  return {
    item,
    lowestOffer: offers.reduce((best, offer) => offer.unitPrice < best.unitPrice ? offer : best, offers[0]),
    average,
    drop: Math.max(0, Math.round((average - lowest) / average * 100)),
    dayChange: Math.round((average - previous) / previous * 1000) / 10,
    trend,
  }
}).sort((a, b) => (b.drop + Math.max(0, b.dayChange)) - (a.drop + Math.max(0, a.dayChange)))
