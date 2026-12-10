import { useState, type FormEvent } from 'react'
import {
  COUPON_COLORS,
  STORES,
  TODAY,
  colorOf,
  couponCase,
  formatCount,
  formatRange,
  type ColorId,
} from '../model'
import { useStore } from '../state'
import { PageHead } from '../shell'
import { Button, NumberField } from '../ui'

type MenuScope = 'all' | 'specific'
type StoreScope = 'all' | 'exclude'
type DiscountType = 'amount' | 'percent'

export function CreateCoupon() {
  const { coupons, createCoupon, updateCoupon, stopCoupon, navigate, resumeGuide, editId, presetCoupon, presetOrigin } = useStore()
  const existing = coupons.find((coupon) => coupon.id === editId) ?? null
  const source = existing ?? presetCoupon
  const status = existing ? couponCase(existing) : null
  const locked = status === 'running' || status === 'ended'
  const allDayInitial = source?.timeStart === '00:00' && source.timeEnd === '23:59'
  const [name, setName] = useState(source?.name ?? '')
  const [validStart, setValidStart] = useState(source?.validStart ?? TODAY)
  const [validEnd, setValidEnd] = useState(source?.validEnd ?? '2026-12-31')
  const [menuScope, setMenuScope] = useState<MenuScope>(source?.menuScope ?? 'all')
  const [product, setProduct] = useState(source?.product ?? '')
  const [storeScope, setStoreScope] = useState<StoreScope>(source?.storeScope ?? 'all')
  const [excluded, setExcluded] = useState<string[]>(source?.excludedStores ?? [])
  const [discountType, setDiscountType] = useState<DiscountType>(source?.discountType ?? 'amount')
  const [discountDigits, setDiscountDigits] = useState(source ? String(source.discountValue) : '')
  const [colorId, setColorId] = useState<ColorId>(source?.colorId ?? 'blue')
  const [allDay, setAllDay] = useState(allDayInitial)
  const [timeStart, setTimeStart] = useState(source && !allDayInitial ? source.timeStart : '10:00')
  const [timeEnd, setTimeEnd] = useState(source && !allDayInitial ? source.timeEnd : '22:00')
  const [budgetDigits, setBudgetDigits] = useState(source ? String(source.budget) : '')
  const [sk, setSk] = useState(source ? String(source.share.sk) : '')
  const [hq, setHq] = useState(source ? String(source.share.hq) : '')
  const [franchise, setFranchise] = useState(source ? String(source.share.franchise) : '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const discountValue = discountDigits ? Number(discountDigits) : 0
  const share = {
    sk: sk ? Number(sk) : 0,
    hq: hq ? Number(hq) : 0,
    franchise: franchise ? Number(franchise) : 0,
  }
  const shareSum = share.sk + share.hq + share.franchise
  const shareTarget = discountType === 'amount' ? discountValue : 100
  const shareOk =
    discountType === 'percent' ? shareSum === 100 : discountValue > 0 && shareSum === discountValue
  const unit = discountType === 'amount' ? '원' : '%'
  const color = colorOf(colorId)
  const budget = budgetDigits ? Number(budgetDigits) : 0
  const appliedStart = allDay ? '00:00' : timeStart
  const appliedEnd = allDay ? '23:59' : timeEnd

  function toggleStore(store: string) {
    setExcluded((current) =>
      current.includes(store) ? current.filter((item) => item !== store) : [...current, store],
    )
    setErrors((current) => ({ ...current, stores: '' }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (locked || (editId && !existing)) return
    const next: Record<string, string> = {}
    if (!validStart || !validEnd) next.period = '유효기간을 입력해 주세요.'
    else if (validEnd < validStart) next.period = '종료일이 시작일보다 빠를 수 없어요.'
    if (!allDay && (!timeStart || !timeEnd || timeEnd <= timeStart)) {
      next.time = '적용 시간대를 확인해 주세요. 종료 시간이 시작보다 늦어야 해요.'
    }
    if (budget <= 0) next.budget = '집행 예산을 입력해 주세요.'
    if (storeScope === 'exclude' && excluded.length === 0) {
      next.stores = '제외할 매장을 1개 이상 선택해 주세요.'
    }
    if (menuScope === 'specific' && !product.trim()) next.product = '적용 상품을 입력해 주세요.'
    if (!discountDigits || discountValue <= 0) next.discount = '할인 값을 입력해 주세요.'
    else if (discountType === 'percent' && discountValue > 100) {
      next.discount = '할인율은 100% 이하로 입력해 주세요.'
    }
    if (!name.trim()) next.name = '쿠폰명을 입력해 주세요.'
    if (!shareOk) {
      next.share =
        discountType === 'amount'
          ? '분담금 합계가 할인 금액과 같아야 해요.'
          : '분담 비율의 합이 100%가 되어야 해요.'
    }
    setErrors(next)
    const first = ['period', 'time', 'stores', 'product', 'discount', 'name', 'budget', 'share'].find((key) => next[key])
    if (first) {
      document.getElementById(`field-${first}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    const nextCoupon = {
      name: name.trim(),
      validStart,
      validEnd,
      timeStart: appliedStart,
      timeEnd: appliedEnd,
      budget,
      menuScope,
      product: menuScope === 'specific' ? product.trim() : '',
      storeScope,
      excludedStores: storeScope === 'exclude' ? excluded : [],
      discountType,
      discountValue,
      colorId,
      share,
    }
    if (existing) {
      updateCoupon({ ...existing, ...nextCoupon })
      return
    }
    createCoupon({
      ...nextCoupon,
      id: `c-${Date.now()}`,
      exposeStart: '',
      exposeEnd: '',
      spent: 0,
      channels: [],
      weight: 0,
      useRate: 0,
      stopped: false,
    })
  }

  if (editId && !existing) {
    return (
      <>
        <PageHead title="쿠폰 상세" back={{ label: '쿠폰 관리', onClick: () => navigate('coupons') }} />
        <div className="empty">쿠폰을 찾을 수 없어요.</div>
      </>
    )
  }

  const title = existing ? '쿠폰 상세' : '쿠폰 만들기'
  const description = presetCoupon && !existing
    ? '추천해 둔 조건을 고쳐 만들 수 있어요.'
    : !existing
    ? '매장에서 쓸 쿠폰을 등록해요. 채널 노출은 만든 뒤에 정해요.'
    : status === 'running'
      ? '진행 중인 쿠폰은 수정할 수 없어요. 필요하면 중지해 주세요.'
      : status === 'ended'
        ? '종료된 쿠폰은 수정할 수 없어요.'
        : '진행 전인 쿠폰이에요. 내용을 수정할 수 있어요.'

  return (
    <>
      <PageHead
        title={title}
        description={description}
        back={{
          label: presetCoupon && !existing ? (presetOrigin === 'guide' ? '퀵가이드' : '혜택 만들기') : '쿠폰 관리',
          onClick: () =>
            presetCoupon && !existing && presetOrigin === 'guide'
              ? resumeGuide()
              : navigate(presetCoupon && !existing ? 'suggest' : 'coupons'),
        }}
      />
      <form className="create-layout" onSubmit={submit}>
        <div>
          <fieldset className="plain-set" disabled={locked}>
          <section className="form-card" id="field-period">
            <h2>쿠폰 정보</h2>

            <div className="field">
              <label className="field-label" htmlFor="valid-start">
                유효기간
              </label>
              <div className="date-row">
                <input
                  id="valid-start"
                  type="date"
                  className={errors.period ? 'control invalid' : 'control'}
                  value={validStart}
                  onChange={(event) => setValidStart(event.target.value)}
                />
                <span className="tilde">~</span>
                <input
                  id="valid-end"
                  type="date"
                  className={errors.period ? 'control invalid' : 'control'}
                  aria-label="유효기간 종료일"
                  value={validEnd}
                  onChange={(event) => setValidEnd(event.target.value)}
                />
              </div>
              {errors.period ? <p className="field-error">{errors.period}</p> : null}
            </div>

            <div className="field" id="field-time">
              <p className="field-label">적용 시간대</p>
              <div className="segment" role="radiogroup" aria-label="적용 시간대">
                <button
                  type="button"
                  role="radio"
                  aria-checked={!allDay}
                  className={allDay ? 'segment-btn' : 'segment-btn on'}
                  onClick={() => setAllDay(false)}
                >
                  시간 지정
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={allDay}
                  className={allDay ? 'segment-btn on' : 'segment-btn'}
                  onClick={() => setAllDay(true)}
                >
                  상시
                </button>
              </div>
              {allDay ? (
                <p className="field-hint">하루 종일 사용할 수 있어요.</p>
              ) : (
                <div className="date-row time-row">
                  <input
                    type="time"
                    className={errors.time ? 'control invalid' : 'control'}
                    aria-label="적용 시작 시간"
                    value={timeStart}
                    onChange={(event) => setTimeStart(event.target.value)}
                  />
                  <span className="tilde">~</span>
                  <input
                    type="time"
                    className={errors.time ? 'control invalid' : 'control'}
                    aria-label="적용 종료 시간"
                    value={timeEnd}
                    onChange={(event) => setTimeEnd(event.target.value)}
                  />
                </div>
              )}
              {errors.time ? <p className="field-error">{errors.time}</p> : null}
            </div>

            <div className="field" id="field-stores">
              <p className="field-label">적용 매장</p>
              <div className="segment" role="radiogroup" aria-label="적용 매장">
                <button
                  type="button"
                  role="radio"
                  aria-checked={storeScope === 'all'}
                  className={storeScope === 'all' ? 'segment-btn on' : 'segment-btn'}
                  onClick={() => setStoreScope('all')}
                >
                  전체 매장
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={storeScope === 'exclude'}
                  className={storeScope === 'exclude' ? 'segment-btn on' : 'segment-btn'}
                  onClick={() => setStoreScope('exclude')}
                >
                  제외 매장 선택
                </button>
              </div>
              {storeScope === 'exclude' ? (
                <div className="store-list">
                  {STORES.map((store) => {
                    const on = excluded.includes(store)
                    return (
                      <button
                        key={store}
                        type="button"
                        className={on ? 'store-item on' : 'store-item'}
                        aria-pressed={on}
                        onClick={() => toggleStore(store)}
                      >
                        <span className="check" aria-hidden="true">
                          {on ? (
                            <svg viewBox="0 0 16 16" width="12" height="12">
                              <path
                                d="M3.2 8.2 6.4 11.4 12.8 4.8"
                                fill="none"
                                stroke="white"
                                strokeWidth="2"
                                strokeLinecap="round"
                              />
                            </svg>
                          ) : null}
                        </span>
                        {store}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <p className="field-hint">모든 매장에서 사용할 수 있어요.</p>
              )}
              {errors.stores ? <p className="field-error">{errors.stores}</p> : null}
            </div>

            <div className="field" id="field-product">
              <p className="field-label">쿠폰 유형</p>
              <div className="choices">
                <button
                  type="button"
                  className={menuScope === 'all' ? 'choice on' : 'choice'}
                  aria-pressed={menuScope === 'all'}
                  onClick={() => setMenuScope('all')}
                >
                  <span className="choice-title">전 메뉴 할인</span>
                  <span className="choice-desc">모든 메뉴에 같은 할인을 적용해요.</span>
                </button>
                <button
                  type="button"
                  className={menuScope === 'specific' ? 'choice on' : 'choice'}
                  aria-pressed={menuScope === 'specific'}
                  onClick={() => setMenuScope('specific')}
                >
                  <span className="choice-title">특정 메뉴 할인</span>
                  <span className="choice-desc">고른 상품에만 할인을 적용해요.</span>
                </button>
              </div>
              {menuScope === 'specific' ? (
                <>
                  <label className="field-label sub-label" htmlFor="product-name">
                    적용 상품
                  </label>
                  <input
                    id="product-name"
                    className={errors.product ? 'control invalid' : 'control'}
                    value={product}
                    placeholder="예: 아메리카노"
                    onChange={(event) => setProduct(event.target.value)}
                  />
                </>
              ) : null}
              {errors.product ? <p className="field-error">{errors.product}</p> : null}
            </div>

            <div className="field" id="field-discount">
              <p className="field-label">할인</p>
              <div className="segment" role="radiogroup" aria-label="할인 유형">
                <button
                  type="button"
                  role="radio"
                  aria-checked={discountType === 'amount'}
                  className={discountType === 'amount' ? 'segment-btn on' : 'segment-btn'}
                  onClick={() => setDiscountType('amount')}
                >
                  할인 금액
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={discountType === 'percent'}
                  className={discountType === 'percent' ? 'segment-btn on' : 'segment-btn'}
                  onClick={() => setDiscountType('percent')}
                >
                  할인 %
                </button>
              </div>
              <div className="discount-input">
                <NumberField
                  id="discount-value"
                  label={discountType === 'amount' ? '할인 금액' : '할인율'}
                  digits={discountDigits}
                  onDigits={setDiscountDigits}
                  formatted={discountType === 'amount'}
                  suffix={unit}
                  placeholder={discountType === 'amount' ? '1,000' : '15'}
                  invalid={Boolean(errors.discount)}
                />
              </div>
              {errors.discount ? <p className="field-error">{errors.discount}</p> : null}
            </div>

            <div className="field" id="field-name">
              <label className="field-label" htmlFor="coupon-name">
                쿠폰명
              </label>
              <input
                id="coupon-name"
                className={errors.name ? 'control invalid' : 'control'}
                value={name}
                placeholder="예: 아메리카노 1,000원 할인"
                onChange={(event) => setName(event.target.value)}
              />
              {errors.name ? <p className="field-error">{errors.name}</p> : null}
            </div>

            <div className="field">
              <p className="field-label">쿠폰 디자인</p>
              <div className="swatches" role="radiogroup" aria-label="쿠폰 디자인 색">
                {COUPON_COLORS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={colorId === item.id}
                    className={colorId === item.id ? 'swatch-col on' : 'swatch-col'}
                    onClick={() => setColorId(item.id)}
                  >
                    <span className="swatch" style={{ background: item.hex }} />
                    <span className="swatch-name">{item.name}</span>
                  </button>
                ))}
              </div>
              <p className="field-hint">정해진 5가지 색 중에서 골라요.</p>
            </div>
          </section>

          <section className="form-card" id="field-budget">
            <h2>집행 예산</h2>
            <p className="field-hint flat">이 쿠폰을 집행할 때 쓸 OK캐쉬백 포인트예요. 나중에 충전해서 더할 수 있어요.</p>
            <NumberField
              id="coupon-budget"
              label="집행 예산"
              digits={budgetDigits}
              onDigits={setBudgetDigits}
              formatted
              suffix="P"
              placeholder="500,000"
              invalid={Boolean(errors.budget)}
            />
            {errors.budget ? <p className="field-error">{errors.budget}</p> : null}
          </section>

          <section className="form-card" id="field-share">
            <h2>할인 분담금</h2>
            <p className="field-hint flat">
              {discountType === 'amount'
                ? '할인 금액을 SK플래닛, 본사, 가맹점이 얼마나 부담하는지 원 단위로 나눠 주세요.'
                : '할인율 할인은 주문마다 금액이 달라요. 부담 비율을 %로 나눠 주세요.'}
            </p>
            <div className="share-grid">
              <ShareField id="share-sk" label="SK플래닛" digits={sk} onDigits={setSk} suffix={unit} formatted={discountType === 'amount'} invalid={Boolean(errors.share)} />
              <ShareField id="share-hq" label="본사" digits={hq} onDigits={setHq} suffix={unit} formatted={discountType === 'amount'} invalid={Boolean(errors.share)} />
              <ShareField id="share-fr" label="가맹점" digits={franchise} onDigits={setFranchise} suffix={unit} formatted={discountType === 'amount'} invalid={Boolean(errors.share)} />
            </div>
            <p className={shareOk ? 'share-sum ok' : errors.share ? 'share-sum bad' : 'share-sum'}>
              합계 {discountType === 'amount' ? `${formatCount(shareSum)}원` : `${shareSum}%`}
              {shareOk
                ? ' · 합계가 맞아요'
                : discountType === 'amount'
                  ? ` · 할인 금액 ${formatCount(shareTarget)}원과 같아야 해요`
                  : ' · 100%가 되어야 해요'}
            </p>
            {errors.share ? <p className="field-error">{errors.share}</p> : null}
          </section>
          </fieldset>

          <div className="form-bar">
            <Button
              variant="weak"
              onClick={() => (presetCoupon && !existing && presetOrigin === 'guide' ? resumeGuide() : navigate('coupons'))}
            >
              {locked ? '목록으로' : '취소'}
            </Button>
            {status === 'running' && existing ? (
              <Button variant="danger" onClick={() => stopCoupon(existing.id)}>
                중지하기
              </Button>
            ) : null}
            {locked ? null : <Button type="submit">{existing ? '저장하기' : '쿠폰 만들기'}</Button>}
          </div>
        </div>

        <aside className="preview">
          <div className="form-card preview-card">
            <p className="preview-label">미리보기</p>
            <div className="ticket" style={{ background: color.hex }}>
              <span className="ticket-brand">WHITE LABEL</span>
              <strong className="ticket-name">{name.trim() || '쿠폰명'}</strong>
              <span className="ticket-value num">
                {discountType === 'percent' ? `${discountValue || 0}%` : `${formatCount(discountValue)}원`}
              </span>
              <span className="ticket-period">{formatRange(validStart, validEnd)}</span>
            </div>
            <dl className="preview-dl">
              <div>
                <dt>적용 상품</dt>
                <dd>{menuScope === 'all' ? '전 메뉴' : product.trim() || '특정 메뉴'}</dd>
              </div>
              <div>
                <dt>사용처</dt>
                <dd>
                  {storeScope === 'all' || excluded.length === 0
                    ? '전체 매장'
                    : `${excluded.join(', ')} 제외`}
                </dd>
              </div>
              <div>
                <dt>SK플래닛</dt>
                <dd>{formatShare(share.sk, unit)}</dd>
              </div>
              <div>
                <dt>본사</dt>
                <dd>{formatShare(share.hq, unit)}</dd>
              </div>
              <div>
                <dt>가맹점</dt>
                <dd>{formatShare(share.franchise, unit)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </form>
    </>
  )
}

function ShareField({
  id,
  label,
  digits,
  onDigits,
  suffix,
  formatted,
  invalid,
}: {
  id: string
  label: string
  digits: string
  onDigits: (value: string) => void
  suffix: string
  formatted: boolean
  invalid: boolean
}) {
  return (
    <div>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <NumberField
        id={id}
        label={label}
        digits={digits}
        onDigits={onDigits}
        suffix={suffix}
        formatted={formatted}
        placeholder="0"
        invalid={invalid}
      />
    </div>
  )
}

function formatShare(value: number, unit: string) {
  return unit === '원' ? `${formatCount(value)}원` : `${value}%`
}
