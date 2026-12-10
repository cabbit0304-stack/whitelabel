import {
  discountLabel,
  earnLabel,
  exposureStatus,
  formatCount,
  formatPoint,
  TODAY,
  formatRange,
  performanceOf,
  productLabel,
  pointCase,
  pointStoreLabel,
  remainingBudget,
  rewardText,
  stampCase,
  storeLabel,
  timeLabel,
  colorOf,
  type Stamp,
} from '../model'
import { useStore } from '../state'
import { BudgetCard, PageHead } from '../shell'
import { Button, ChannelChips, StampSheet, StatusBadge } from '../ui'

export function Home() {
  const { balance, coupons, stamps, points, openCharge, navigate } = useStore()
  const liveCoupons = coupons.filter(
    (coupon) =>
      !coupon.stopped && exposureStatus(coupon.exposeStart, coupon.exposeEnd, coupon.channels) === 'live',
  )
  const livePoints = points.filter((point) => pointCase(point) === 'running')
  const liveStamps = stamps.filter((stamp) => stampCase(stamp) === 'running')

  return (
    <>
      <PageHead
        title="혜택 현황"
        description="지금 외부 채널에 노출되고 있는 매장 혜택이에요."
      />
      <div className="budget-row">
        <BudgetCard balance={balance} onCharge={openCharge} />
        <section className="suggest-banner">
          <p>이번 주, 브랜드의 매출을 올려줄 혜택을 만들었어요.</p>
          <Button onClick={() => navigate('suggest')}>지금 바로 확인하기</Button>
        </section>
      </div>

      <section className="section" aria-labelledby="coupon-heading">
        <div className="section-head">
          <h2 id="coupon-heading">
            쿠폰<span className="count">{liveCoupons.length}</span>
          </h2>
          <Button onClick={() => navigate('coupon')}>쿠폰 만들기</Button>
        </div>
        {liveCoupons.length === 0 ? (
          <div className="empty">집행 중인 쿠폰이 없어요. 쿠폰을 만든 뒤 채널에 노출해 주세요.</div>
        ) : (
          <div className="coupon-grid">
            {liveCoupons.map((coupon) => {
              const perf = performanceOf(
                coupon.id,
                coupon.weight,
                coupon.useRate,
                coupon.exposeStart,
                coupon.exposeEnd,
                coupon.exposeStart,
                TODAY,
              )
              const rate = perf.issued === 0 ? 0 : Math.round((perf.used / perf.issued) * 100)
              return (
                <article
                  key={coupon.id}
                  className="benefit clickable"
                  onClick={() => navigate('coupon', coupon.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') navigate('coupon', coupon.id)
                  }}
                  tabIndex={0}
                  role="link"
                  aria-label={`${coupon.name} 상세`}
                >
                  <div className="benefit-stripe" style={{ background: colorOf(coupon.colorId).hex }} />
                  <div className="benefit-body">
                    <div className="benefit-top">
                      <h3 className="benefit-name">{coupon.name}</h3>
                      <StatusBadge status="live" />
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
                        <dt>예산</dt>
                        <dd className="num">{formatPoint(coupon.budget)}</dd>
                      </div>
                      <div>
                        <dt>잔여 예산</dt>
                        <dd className="num">{formatPoint(remainingBudget(coupon.budget, coupon.spent))}</dd>
                      </div>
                    </dl>
                    <div className="statline">
                      <div>
                        <span>발급량</span>
                        <strong className="num">{formatCount(perf.issued)}</strong>
                      </div>
                      <div>
                        <span>사용량</span>
                        <strong className="num">{formatCount(perf.used)}</strong>
                      </div>
                    </div>
                    <div className="bar" aria-hidden="true">
                      <span style={{ width: `${rate}%` }} />
                    </div>
                    <ChannelChips channels={coupon.channels} />
                  </div>
                </article>
              )
            })}
          </div>
        )}
        {coupons.length > liveCoupons.length ? (
          <p className="section-note">노출 예정이거나 아직 채널을 고르지 않은 쿠폰은 홍보하기에 있어요.</p>
        ) : null}
      </section>

      <section className="section" aria-labelledby="point-heading">
        <div className="section-head">
          <h2 id="point-heading">
            포인트 리워드<span className="count">{livePoints.length}</span>
          </h2>
          <Button onClick={() => navigate('point')}>포인트 리워드 만들기</Button>
        </div>
        {livePoints.length === 0 ? (
          <div className="empty">진행 중인 포인트 리워드가 없어요. 포인트 리워드를 만들어 주세요.</div>
        ) : (
          <div className="coupon-grid">
            {livePoints.map((point) => (
              <article key={point.id} className="benefit">
                <div className="benefit-stripe" style={{ background: '#3182F6' }} />
                <div className="benefit-body">
                  <div className="benefit-top">
                    <h3 className="benefit-name">{point.name}</h3>
                    <span className="badge badge-green">진행중</span>
                  </div>
                  <dl className="meta">
                    <div>
                      <dt>사용기간</dt>
                      <dd>{formatRange(point.validStart, point.validEnd)}</dd>
                    </div>
                    <div>
                      <dt>사용처</dt>
                      <dd>{pointStoreLabel(point.storeScope, point.stores)}</dd>
                    </div>
                    <div>
                      <dt>보상 규모(1인당)</dt>
                      <dd className="num">{formatPoint(point.reward)}</dd>
                    </div>
                    <div>
                      <dt>예산</dt>
                      <dd className="num">{formatPoint(point.budget)}</dd>
                    </div>
                    <div>
                      <dt>잔여 예산</dt>
                      <dd className="num">{formatPoint(remainingBudget(point.budget, point.spent))}</dd>
                    </div>
                  </dl>
                  <ChannelChips channels={point.channels} />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="stamp-heading">
        <div className="section-head">
          <h2 id="stamp-heading">
            스탬프<span className="count">{liveStamps.length}</span>
          </h2>
          <Button onClick={() => navigate('stamp')}>스탬프 만들기</Button>
        </div>
        {liveStamps.length > 0 ? (
          liveStamps.map((stamp) => (
            <StampCard key={stamp.id} stamp={stamp} coupons={coupons} onOpen={() => navigate('stamp', stamp.id)} />
          ))
        ) : (
          <div className="empty">진행 중인 스탬프가 없어요. 스탬프 만들기로 기간을 정해 주세요.</div>
        )}
      </section>
    </>
  )
}

function StampCard({
  stamp,
  coupons,
  onOpen,
}: {
  stamp: Stamp
  coupons: ReturnType<typeof useStore>['coupons']
  onOpen: () => void
}) {
  const perf = performanceOf(
    stamp.id,
    stamp.weight,
    stamp.useRate,
    stamp.exposeStart,
    stamp.exposeEnd,
    stamp.exposeStart,
    TODAY,
  )
  const rate = perf.issued === 0 ? 0 : Math.min(100, Math.round((perf.used / perf.issued) * 100))
  return (
    <article
      className="benefit stamp-card clickable"
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onOpen()
      }}
      tabIndex={0}
      role="link"
      aria-label={`${stamp.name} 상세`}
    >
      <div className="benefit-stripe" style={{ background: colorOf(stamp.colorId).hex }} />
      <div className="benefit-body">
        <div className="benefit-top">
          <h3 className="benefit-name">{stamp.name}</h3>
          <StatusBadge status="live" />
        </div>
        <dl className="meta">
          <div>
            <dt>기간</dt>
            <dd>{formatRange(stamp.startDate, stamp.endDate)}</dd>
          </div>
          <div>
            <dt>적립 조건</dt>
            <dd>{earnLabel(stamp)}</dd>
          </div>
          <div>
            <dt>적용 매장</dt>
            <dd>{storeLabel(stamp.storeScope, stamp.excludedStores)}</dd>
          </div>
          <div>
            <dt>예산</dt>
            <dd className="num">{formatPoint(stamp.budget)}</dd>
          </div>
          <div>
            <dt>잔여 예산</dt>
            <dd className="num">{formatPoint(remainingBudget(stamp.budget, stamp.spent))}</dd>
          </div>
          <div>
            <dt>회당 보상</dt>
            <dd>{rewardText(stamp.perStamp, coupons)}</dd>
          </div>
          <div>
            <dt>완성 보상</dt>
            <dd>{rewardText(stamp.complete, coupons)}</dd>
          </div>
        </dl>
        <p className="sheet-label">도장 시안 · {stamp.stampCount}개</p>
        <StampSheet color={colorOf(stamp.colorId).hex} mark={stamp.markId} count={stamp.stampCount} filled={3} />
        <div className="statline">
          <div>
            <span>발급량</span>
            <strong className="num">{formatCount(perf.issued)}</strong>
          </div>
          <div>
            <span>보상건수</span>
            <strong className="num">{formatCount(perf.used)}</strong>
          </div>
        </div>
        <div className="bar" aria-hidden="true">
          <span style={{ width: `${rate}%` }} />
        </div>
        <ChannelChips channels={stamp.channels} />
      </div>
    </article>
  )
}
