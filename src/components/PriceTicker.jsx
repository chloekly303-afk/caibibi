import { getDeals } from '../data/catalog'
import { formatMoney } from '../lib/engine'

export default function PriceTicker() {
  const deals = getDeals()
  return (
    <div className="price-ticker top-ticker" aria-label="今日菜价滚动">
      <div className="ticker-track">
        {[...deals, ...deals].map((deal, index) => <span key={`${deal.item.id}-${index}`}><b>{deal.item.name}</b><strong>¥{formatMoney(deal.lowestOffer.unitPrice)}</strong><em className={deal.dayChange >= 0 ? 'down' : ''}>{deal.dayChange >= 0 ? '↓' : '↑'} {Math.abs(deal.dayChange)}%</em></span>)}
      </div>
    </div>
  )
}
