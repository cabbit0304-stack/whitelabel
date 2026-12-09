import { useState } from 'react'
import {
  TODAY,
  blockingStamp,
  colorOf,
  discountLabel,
  earnLabel,
  formatCount,
  formatPoint,
  formatRange,
  performanceOf,
  productLabel,
  remainingBudget,
  rewardText,
  storeLabel,
  suggestBenefits,
  timeLabel,
} from '../model'
import { useStore } from '../state'
import { PageHead } from '../shell'
import { Button, ChannelChips, StampSheet } from '../ui'

export function Suggest() {
  const { balance, coupons, stamps, createCoupon, createStamp, editSuggestedCoupon, editSuggestedStamp, navigate } =
    useStore()
  const [plan] = useState(() => suggestBenefits(balance, stamps, coupons))
  const [couponApplied, setCouponApplied] = useState(false)
  const [stampApplied, setStampApplied] = useState(false)
  const couponPerf = performanceOf(
    plan.coupon.id,
    plan.coupon.weight,
    plan.coupon.useRate,
    plan.coupon.exposeStart,
    plan.coupon.exposeEnd,
    plan.coupon.exposeStart,
    TODAY,
  )
  const stampPerf = performanceOf(
    plan.stamp.id,
    plan.stamp.weight,
    plan.stamp.useRate,
    plan.stamp.exposeStart,
    plan.stamp.exposeEnd,
    plan.stamp.exposeStart,
    TODAY,
  )
  const couponRate = couponPerf.issued === 0 ? 0 : Math.round((couponPerf.used / couponPerf.issued) * 100)
  const stampRate = stampPerf.issued === 0 ? 0 : Math.min(100, Math.round((stampPerf.used / stampPerf.issued) * 100))

  function applyCoupon() {
    createCoupon({ ...plan.coupon, id: `c-${Date.now()}` }, true)
    setCouponApplied(true)
  }

  function applyStamp() {
    if (blockingStamp(stamps, plan.stamp.startDate, plan.stamp.endDate)) return
    createStamp({ ...plan.stamp, id: `s-${Date.now()}` }, true)
    setStampApplied(true)
  }

  return (
    <>
      <PageHead
        title="혜택 만들기"
        description="이엘리 님이 보유한 예산 내에서 선호도가 높은 혜택을 적용했어요."
        back={{ label: '홈', onClick: () => navigate('home') }}
      />

      <section className="section" aria-labelledby="suggest-coupon">
        <div className="section-head">
          <h2 id="suggest-coupon">쿠폰</h2>
        </div>
        <div className="coupon-grid">
          <article className="benefit">
            <div className="benefit-stripe" style={{ background: colorOf(plan.coupon.colorId).hex }} />
            <div className="benefit-body">
              <div className="benefit-top">
                <h3 className="benefit-name">{plan.coupon.name}</h3>
                <span className="badge badge-blue">추천</span>
              </div>
              <dl className="meta">
                <div>
                  <dt>사용기간</dt>
                  <dd>{formatRange(plan.coupon.validStart, plan.coupon.validEnd)}</dd>
                </div>
                <div>
                  <dt>적용 시간대</dt>
                  <dd>{timeLabel(plan.coupon.timeStart, plan.coupon.timeEnd)}</dd>
                </div>
                <div>
                  <dt>적용 상품</dt>
                  <dd>{productLabel(plan.coupon.menuScope, plan.coupon.product)}</dd>
                </div>
                <div>
                  <dt>사용처</dt>
                  <dd>{storeLabel(plan.coupon.storeScope, plan.coupon.excludedStores)}</dd>
                </div>
                <div>
                  <dt>할인 유형</dt>
                  <dd>{discountLabel(plan.coupon.discountType, plan.coupon.discountValue)}</dd>
                </div>
                <div>
                  <dt>예산</dt>
                  <dd className="num">{formatPoint(plan.coupon.budget)}</dd>
                </div>
                <div>
                  <dt>잔여 예산</dt>
                  <dd className="num">{formatPoint(remainingBudget(plan.coupon.budget, plan.coupon.spent))}</dd>
                </div>
              </dl>
              <div className="statline">
                <div>
                  <span>발급량</span>
                  <strong className="num">{formatCount(couponPerf.issued)}</strong>
                </div>
                <div>
                  <span>사용량</span>
                  <strong className="num">{formatCount(couponPerf.used)}</strong>
                </div>
              </div>
              <div className="bar" aria-hidden="true">
                <span style={{ width: `${couponRate}%` }} />
              </div>
              <ChannelChips channels={plan.coupon.channels} />
              <div className="card-actions">
                <Button variant="weak" onClick={() => editSuggestedCoupon(plan.coupon)} disabled={couponApplied}>
                  수정하기
                </Button>
                <Button onClick={applyCoupon} disabled={couponApplied}>
                  {couponApplied ? '적용됨' : '바로 적용하기'}
                </Button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="section" aria-labelledby="suggest-stamp">
        <div className="section-head">
          <h2 id="suggest-stamp">스탬프</h2>
        </div>
        <article className="benefit stamp-card">
          <div className="benefit-stripe" style={{ background: colorOf(plan.stamp.colorId).hex }} />
          <div className="benefit-body">
            <div className="benefit-top">
              <h3 className="benefit-name">{plan.stamp.name}</h3>
              <span className="badge badge-blue">추천</span>
            </div>
            <dl className="meta">
              <div>
                <dt>기간</dt>
                <dd>{formatRange(plan.stamp.startDate, plan.stamp.endDate)}</dd>
              </div>
              <div>
                <dt>적립 조건</dt>
                <dd>{earnLabel(plan.stamp)}</dd>
              </div>
              <div>
                <dt>적용 매장</dt>
                <dd>{storeLabel(plan.stamp.storeScope, plan.stamp.excludedStores)}</dd>
              </div>
              <div>
                <dt>예산</dt>
                <dd className="num">{formatPoint(plan.stamp.budget)}</dd>
              </div>
              <div>
                <dt>잔여 예산</dt>
                <dd className="num">{formatPoint(remainingBudget(plan.stamp.budget, plan.stamp.spent))}</dd>
              </div>
              <div>
                <dt>회당 보상</dt>
                <dd>{rewardText(plan.stamp.perStamp, coupons)}</dd>
              </div>
              <div>
                <dt>완성 보상</dt>
                <dd>{rewardText(plan.stamp.complete, coupons)}</dd>
              </div>
            </dl>
            <p className="sheet-label">도장 시안 · {plan.stamp.stampCount}개</p>
            <StampSheet
              color={colorOf(plan.stamp.colorId).hex}
              mark={plan.stamp.markId}
              count={plan.stamp.stampCount}
              filled={3}
            />
            <div className="statline">
              <div>
                <span>발급량</span>
                <strong className="num">{formatCount(stampPerf.issued)}</strong>
              </div>
              <div>
                <span>보상건수</span>
                <strong className="num">{formatCount(stampPerf.used)}</strong>
              </div>
            </div>
            <div className="bar" aria-hidden="true">
              <span style={{ width: `${stampRate}%` }} />
            </div>
            <ChannelChips channels={plan.stamp.channels} />
            <div className="card-actions">
              <Button variant="weak" onClick={() => editSuggestedStamp(plan.stamp)} disabled={stampApplied}>
                수정하기
              </Button>
              <Button onClick={applyStamp} disabled={stampApplied}>
                {stampApplied ? '적용됨' : '바로 적용하기'}
              </Button>
            </div>
          </div>
        </article>
      </section>
    </>
  )
}
