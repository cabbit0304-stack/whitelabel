import { useState } from 'react'
import {
  GUIDE_GOALS,
  blockingStamp,
  colorOf,
  discountLabel,
  earnLabel,
  TODAY,
  formatPoint,
  formatRange,
  guideCampaigns,
  pointStoreLabel,
  productLabel,
  timeLabel,
  type GuideGoal,
} from '../model'
import { useStore } from '../state'
import { Button, Modal, NumberField, StampSheet } from '../ui'

const PRESETS = [100_000, 500_000, 1_000_000, 3_000_000]

const STEPS = [
  { id: 'charge', label: '예산 충전' },
  { id: 'ask', label: '고민 고르기' },
  { id: 'plan', label: '캠페인 추천' },
] as const

export function Guide() {
  const {
    balance,
    stamps,
    charge,
    guideFlow,
    patchGuide,
    createCoupon,
    createStamp,
    createPoint,
    editSuggestedCoupon,
    editSuggestedStamp,
    editSuggestedPoint,
    closeGuide,
  } = useStore()
  const [digits, setDigits] = useState('500000')
  const amount = digits ? Number(digits) : 0
  const plan = guideFlow.plan
  const stampBlocked = plan ? Boolean(blockingStamp(stamps, plan.stamp.startDate, plan.stamp.endDate)) : false

  function chargeAndNext() {
    if (amount <= 0) return
    if (guideFlow.charged !== amount) charge(amount, { kind: 'balance' })
    patchGuide({ step: 'ask', charged: amount, goal: null, plan: null, applied: { coupon: false, stamp: false, point: false } })
  }

  function choose(goal: GuideGoal) {
    patchGuide({
      step: 'plan',
      goal,
      plan: guideCampaigns(guideFlow.charged, goal, stamps),
      applied: { coupon: false, stamp: false, point: false },
    })
  }

  function applyCoupon() {
    if (!plan || guideFlow.applied.coupon) return
    createCoupon({ ...plan.coupon, id: `c-${Date.now()}` }, true)
    patchGuide({ applied: { ...guideFlow.applied, coupon: true } })
  }

  function applyStamp() {
    if (!plan || guideFlow.applied.stamp || stampBlocked) return
    createStamp({ ...plan.stamp, id: `s-${Date.now()}` }, true)
    patchGuide({ applied: { ...guideFlow.applied, stamp: true } })
  }

  function applyPoint() {
    if (!plan || guideFlow.applied.point) return
    createPoint({ ...plan.point, id: `p-${Date.now()}` }, true)
    patchGuide({ applied: { ...guideFlow.applied, point: true } })
  }

  const description =
    guideFlow.step === 'charge'
      ? '캠페인에 묶지 않고, 이번에 쓸 예산만 충전해요.'
      : guideFlow.step === 'ask'
        ? '고른 고민에 맞춰 쿠폰, 스탬프, 포인트 리워드를 추천해요.'
        : `충전한 ${formatPoint(guideFlow.charged)} 안에서 바로 쓸 캠페인을 골라 뒀어요.`

  return (
    <Modal title="퀵가이드" description={description} onClose={closeGuide} roomy>
      <ol className="guide-steps">
        {STEPS.map((step, index) => (
          <li key={step.id} className={guideFlow.step === step.id ? 'on' : undefined}>
            <span>{index + 1}</span>
            {step.label}
          </li>
        ))}
      </ol>

      {guideFlow.step === 'charge' ? (
        <section className="guide-charge">
          <h3 className="guide-block-title">비용만 충전</h3>
          <p className="field-hint flat">캠페인에 묶지 않고 보유 예산만 늘려요. 이 금액으로 다음 추천 규모가 정해져요.</p>
          <p className="modal-balance">
            보유 예산 <strong className="num">{formatPoint(balance)}</strong>
          </p>
          <label className="field-label" htmlFor="guide-amount">
            충전 포인트
          </label>
          <NumberField id="guide-amount" label="충전 포인트" digits={digits} onDigits={setDigits} formatted suffix="P" placeholder="0" />
          <div className="presets" role="group" aria-label="충전 금액 빠르게 선택">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={amount === preset ? 'preset on' : 'preset'}
                onClick={() => setDigits(String(preset))}
              >
                {preset >= 10_000 ? `${preset / 10_000}만` : preset.toLocaleString('ko-KR')}
              </button>
            ))}
          </div>
          <p className="modal-after">
            충전 후 <strong className="num">{formatPoint(balance + amount)}</strong>
          </p>
          <div className="modal-actions">
            <Button variant="weak" onClick={closeGuide}>
              닫기
            </Button>
            <Button onClick={chargeAndNext} disabled={amount <= 0}>
              다음
            </Button>
          </div>
        </section>
      ) : null}

      {guideFlow.step === 'ask' ? (
        <div className="question-list" role="list">
          {GUIDE_GOALS.map((item) => (
            <button key={item.id} type="button" className="question-btn" onClick={() => choose(item.id)}>
              {item.question}
            </button>
          ))}
          <div className="modal-actions">
            <Button variant="weak" onClick={closeGuide}>
              닫기
            </Button>
          </div>
        </div>
      ) : null}

      {guideFlow.step === 'plan' && plan ? (
        <div className="guide-plans">
          <p className="guide-question">{GUIDE_GOALS.find((item) => item.id === plan.goal)?.question}</p>
          <button type="button" className="text-link" onClick={() => patchGuide({ step: 'ask', plan: null, goal: null })}>
            다른 질문 보기
          </button>

          <section className="section" aria-labelledby="guide-coupon">
            <div className="section-head">
              <h2 id="guide-coupon">쿠폰 캠페인</h2>
            </div>
            <article className="benefit">
              <div className="benefit-stripe" style={{ background: colorOf(plan.coupon.colorId).hex }} />
              <div className="benefit-body">
                <div className="benefit-top">
                  <h3 className="benefit-name">{plan.coupon.name}</h3>
                  <span className="badge badge-blue">추천</span>
                </div>
                <p className="guide-reason">{plan.reasons.coupon}</p>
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
                    <dt>할인</dt>
                    <dd>{discountLabel(plan.coupon.discountType, plan.coupon.discountValue)}</dd>
                  </div>
                  <div>
                    <dt>예산</dt>
                    <dd className="num">{formatPoint(plan.coupon.budget)}</dd>
                  </div>
                </dl>
                <div className="card-actions">
                  <Button variant="weak" onClick={() => editSuggestedCoupon(plan.coupon, 'guide')} disabled={guideFlow.applied.coupon}>
                    수정하기
                  </Button>
                  <Button onClick={applyCoupon} disabled={guideFlow.applied.coupon}>
                    {guideFlow.applied.coupon ? '적용됨' : '바로 적용하기'}
                  </Button>
                </div>
              </div>
            </article>
          </section>

          <section className="section" aria-labelledby="guide-stamp">
            <div className="section-head">
              <h2 id="guide-stamp">스탬프 캠페인</h2>
            </div>
            <article className="benefit stamp-card">
              <div className="benefit-stripe" style={{ background: colorOf(plan.stamp.colorId).hex }} />
              <div className="benefit-body">
                <div className="benefit-top">
                  <h3 className="benefit-name">{plan.stamp.name}</h3>
                  <span className="badge badge-blue">추천</span>
                </div>
                <p className="guide-reason">{plan.reasons.stamp}</p>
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
                    <dt>예산</dt>
                    <dd className="num">{formatPoint(plan.stamp.budget)}</dd>
                  </div>
                </dl>
                <StampSheet color={colorOf(plan.stamp.colorId).hex} mark={plan.stamp.markId} count={plan.stamp.stampCount} filled={3} />
                {plan.stamp.startDate > TODAY ? (
                  <p className="field-hint">진행 중인 스탬프와 겹치지 않게 다음 기간으로 잡았어요.</p>
                ) : null}
                {stampBlocked ? <p className="field-error">이 기간에는 다른 스탬프가 있어 바로 적용할 수 없어요.</p> : null}
                <div className="card-actions">
                  <Button variant="weak" onClick={() => editSuggestedStamp(plan.stamp, 'guide')} disabled={guideFlow.applied.stamp}>
                    수정하기
                  </Button>
                  <Button onClick={applyStamp} disabled={guideFlow.applied.stamp || stampBlocked}>
                    {guideFlow.applied.stamp ? '적용됨' : '바로 적용하기'}
                  </Button>
                </div>
              </div>
            </article>
          </section>

          <section className="section" aria-labelledby="guide-point">
            <div className="section-head">
              <h2 id="guide-point">포인트 리워드 캠페인</h2>
            </div>
            <article className="benefit">
              <div className="benefit-stripe" style={{ background: '#3182F6' }} />
              <div className="benefit-body">
                <div className="benefit-top">
                  <h3 className="benefit-name">{plan.point.name}</h3>
                  <span className="badge badge-blue">추천</span>
                </div>
                <p className="guide-reason">{plan.reasons.point}</p>
                <dl className="meta">
                  <div>
                    <dt>사용기간</dt>
                    <dd>{formatRange(plan.point.validStart, plan.point.validEnd)}</dd>
                  </div>
                  <div>
                    <dt>사용처</dt>
                    <dd>{pointStoreLabel(plan.point.storeScope, plan.point.stores)}</dd>
                  </div>
                  <div>
                    <dt>보상 규모(1인당)</dt>
                    <dd className="num">{formatPoint(plan.point.reward)}</dd>
                  </div>
                  <div>
                    <dt>인원</dt>
                    <dd className="num">{plan.point.headcount.toLocaleString('ko-KR')}명</dd>
                  </div>
                  <div>
                    <dt>총 진행 금액</dt>
                    <dd className="num">{formatPoint(plan.point.budget)}</dd>
                  </div>
                </dl>
                <div className="card-actions">
                  <Button variant="weak" onClick={() => editSuggestedPoint(plan.point, 'guide')} disabled={guideFlow.applied.point}>
                    수정하기
                  </Button>
                  <Button onClick={applyPoint} disabled={guideFlow.applied.point}>
                    {guideFlow.applied.point ? '적용됨' : '바로 적용하기'}
                  </Button>
                </div>
              </div>
            </article>
          </section>
          <div className="modal-actions">
            <Button variant="weak" onClick={closeGuide}>
              닫기
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
