import { ArrowUpRight, MapPin } from 'lucide-react'

const MAPS = [
  ['高德地图', 'https://www.amap.com/search?query=%E8%8F%9C%E5%B8%82%E5%9C%BA', '国内步行、骑行路线更准，支持实时路况'],
  ['Google 地图', 'https://www.google.com/maps/search/?api=1&query=%E8%8F%9C%E5%B8%82%E5%9C%BA', '海外或已装 Google 服务时使用'],
  ['Apple 地图', 'https://maps.apple.com/?q=%E8%8F%9C%E5%B8%82%E5%9C%BA', 'iPhone 用户可直接跳转系统地图'],
]

export default function MarketNav() {
  return <div className="nav-fallback">
    <p className="nav-note"><MapPin size={14} /> 社区菜场需要到店自提。选择你常用的地图，搜索附近的菜市场，挑一家步行最近的。</p>
    <div className="nav-options">
      {MAPS.map(([name, url, note]) => <a key={name} href={url} target="_blank" rel="noreferrer"><span><strong>{name}</strong><small>{note}</small></span><ArrowUpRight size={15} /></a>)}
    </div>
  </div>
}
