import {
  colorOf,
  couponCase,
  discountLabel,
  formatPoint,
  formatRange,
  productLabel,
  remainingBudget,
  storeLabel,
  timeLabel,
  type Coupon,
} from '../model'
import { useStore } from '../state'
import { PageHead } from '../shell'
import { Button, ChannelChips } from '../ui'

export function Coupons() {
  const { coupons, navigate, highlightId } = useStore()
  const running = coupons.filter((coupon) => couponCase(coupon) === 'running')
  const upcoming = coupons.filter((coupon) => couponCase(coupon) === 'upcoming')
  const ended = coupons.filter((coupon) => couponCase(coupon) === 'ended')

  return (
    <>
      <PageHead
        title="쿠폰 관리"
        description="만든 쿠폰을 진행중·노출중과 종료로 나눠 볼 수 있어요."
        aside={<Button onClick={() => navigate('coupon')}>쿠폰 만들기</Button>}
      />
      <CouponGroup title="진행중 · 노출중" coupons={running} highlightId={highlightId} onOpen={(id) => navigate('coupon', id)} />
      <CouponGroup title="예정 · 미노출" coupons={upcoming} highlightId={highlightId} onOpen={(id) => navigate('coupon', id)} />
      <CouponGroup title="종료" coupons={ended} highlightId={highlightId} onOpen={(id) => navigate('coupon', id)} />
    </>
  )
}

function CouponGroup({
  title,
  coupons,
  highlightId,
  onOpen,
}: {
  title: string
  coupons: Coupon[]
  highlightId: string | null
  onOpen: (id: string) => void
}) {
  if (coupons.length === 0) return null
  return (
    <section className="section">
      <h2 className="group-label">
        {title}
        <span className="count">{coupons.length}</span>
      </h2>
      <div className="coupon-grid">
        {coupons.map((coupon) => {
          const status = couponCase(coupon)
          return (
            <article
              key={coupon.id}
              className={highlightId === coupon.id ? 'benefit clickable flash' : 'benefit clickable'}
              onClick={() => onOpen(coupon.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') onOpen(coupon.id)
              }}
              tabIndex={0}
              role="link"
              aria-label={`${coupon.name} 자세히 보기`}
            >
              <div className="benefit-stripe" style={{ background: colorOf(coupon.colorId).hex }} />
              <div className="benefit-body">
                <div className="benefit-top">
                  <h3 className="benefit-name">{coupon.name}</h3>
                  <span className={status === 'running' ? 'badge badge-green' : status === 'ended' ? 'badge badge-grey' : 'badge badge-blue'}>
                    {status === 'running' ? '진행중 · 노출중' : status === 'ended' ? '종료' : '예정 · 미노출'}
                  </span>
                </div>
                <dl className="meta">
                  <div>
                    <dt>사용기간</dt>
                    <dd>{formatRange(coupon.validStart, coupon.validEnd)}</dd>
                  </div>
                  <div>
                    <dt>적용 시간대</dt>
                    <dd>{timeLabel(coupon.timeStart, coupon.timeEnd)}</dd>
                  </div>
                  <div>
                    <dt>적용 상품</dt>
                    <dd>{productLabel(coupon.menuScope, coupon.product)}</dd>
                  </div>
                  <div>
                    <dt>사용처</dt>
                    <dd>{storeLabel(coupon.storeScope, coupon.excludedStores)}</dd>
                  </div>
                  <div>
                    <dt>할인 유형</dt>
                    <dd>{discountLabel(coupon.discountType, coupon.discountValue)}</dd>
                  </div>
                  <div>
                    <dt>잔여 예산</dt>
                    <dd className="num">
                      {formatPoint(remainingBudget(coupon.budget, coupon.spent))}
                      <span className="sub">예산 {formatPoint(coupon.budget)}</span>
                    </dd>
                  </div>
                </dl>
                <ChannelChips channels={coupon.channels} />
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
