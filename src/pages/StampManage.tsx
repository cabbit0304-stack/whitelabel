import { useState, type FormEvent } from 'react'
import {
  COUPON_COLORS,
  STORES,
  STAMP_MARKS,
  blockingStamp,
  colorOf,
  stampCase,
  type ColorId,
  type RewardSetting,
  type StampMark,
} from '../model'
import { useStore } from '../state'
import { PageHead } from '../shell'
import { Button, NumberField, StampGlyph, StampSheet } from '../ui'

type StoreScope = 'all' | 'exclude'
type EarnType = 'count' | 'amount'

const emptyReward = (): RewardSetting => ({ kind: 'point', points: 0, couponId: '' })

export function StampManage() {
  const { coupons, stamps, createStamp, updateStamp, stopStamp, navigate, resumeGuide, editId, presetStamp, presetOrigin } = useStore()
  const existing = stamps.find((stamp) => stamp.id === editId) ?? null
  const source = existing ?? presetStamp
  const status = existing ? stampCase(existing) : null
  const locked = status === 'running' || status === 'ended'
  const [name, setName] = useState(source?.name ?? '')
  const [startDate, setStartDate] = useState(source?.startDate ?? '2027-02-01')
  const [endDate, setEndDate] = useState(source?.endDate ?? '2027-02-28')
  const [storeScope, setStoreScope] = useState<StoreScope>(source?.storeScope ?? 'all')
  const [excluded, setExcluded] = useState<string[]>(source?.excludedStores ?? [])
  const [colorId, setColorId] = useState<ColorId>(source?.colorId ?? 'blue')
  const [markId, setMarkId] = useState<StampMark>(source?.markId ?? 'cup')
  const [countDigits, setCountDigits] = useState(source ? String(source.stampCount) : '10')
  const [earnType, setEarnType] = useState<EarnType>(source?.earnType ?? 'amount')
  const [everyDigits, setEveryDigits] = useState(source ? String(source.earnEvery) : '1')
  const [amountDigits, setAmountDigits] = useState(source ? String(source.earnAmount || 10000) : '10000')
  const [perStamp, setPerStamp] = useState<RewardSetting>(
    source?.perStamp ?? { kind: 'point', points: 100, couponId: coupons[0]?.id ?? '' },
  )
  const [complete, setComplete] = useState<RewardSetting>(source?.complete ?? emptyReward())
  const [budgetDigits, setBudgetDigits] = useState(source && source.budget > 0 ? String(source.budget) : '')
  const [sk, setSk] = useState(source ? String(source.share.sk) : '30')
  const [hq, setHq] = useState(source ? String(source.share.hq) : '40')
  const [franchise, setFranchise] = useState(source ? String(source.share.franchise) : '30')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const count = countDigits ? Number(countDigits) : 0
  const every = everyDigits ? Number(everyDigits) : 0
  const amount = amountDigits ? Number(amountDigits) : 0
  const budget = budgetDigits ? Number(budgetDigits) : 0
  const shareSum = Number(sk || 0) + Number(hq || 0) + Number(franchise || 0)
  const shareOk = shareSum === 100
  const color = colorOf(colorId)

  function toggleStore(store: string) {
    setExcluded((current) => (current.includes(store) ? current.filter((item) => item !== store) : [...current, store]))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (locked || (editId && !existing)) return
    const next: Record<string, string> = {}
    if (!name.trim()) next.name = '스탬프명을 입력해 주세요.'
    if (!startDate || !endDate) next.period = '기간을 입력해 주세요.'
    else if (endDate < startDate) next.period = '종료일이 시작일보다 빠를 수 없어요.'
    else {
      const conflict = blockingStamp(stamps, startDate, endDate, existing?.id)
      if (conflict) {
        next.period = `‘${conflict.name}’ 기간과 겹쳐요. 진행 중이거나 예정인 기간은 피해서 만들어 주세요.`
      }
    }
    if (storeScope === 'exclude' && excluded.length === 0) next.stores = '제외할 매장을 1개 이상 선택해 주세요.'
    if (count < 1 || count > 20) next.count = '스탬프 개수는 1개에서 20개까지예요.'
    if (earnType === 'count' && every < 1) next.earn = '몇 건마다 찍을지 1 이상으로 입력해 주세요.'
    if (earnType === 'amount' && amount <= 0) next.earn = '기준 주문 금액을 입력해 주세요.'
    const perError = rewardError(perStamp, '찍을 때마다 주는 보상')
    const doneError = rewardError(complete, '다 찍으면 주는 보상')
    if (perError) next.per = perError
    if (doneError) next.done = doneError
    if (budget <= 0) next.budget = '집행 예산을 입력해 주세요.'
    if (!shareOk) next.share = '분담 비율 합계가 100%가 되어야 해요.'
    setErrors(next)
    if (Object.keys(next).length > 0) {
      document.getElementById(`field-${Object.keys(next)[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    const nextStamp = {
      name: name.trim(),
      startDate,
      endDate,
      storeScope,
      excludedStores: storeScope === 'exclude' ? excluded : [],
      colorId,
      markId,
      stampCount: count,
      earnType,
      earnEvery: earnType === 'count' ? every : 1,
      earnAmount: earnType === 'amount' ? amount : 0,
      perStamp: normalizeReward(perStamp),
      complete: normalizeReward(complete),
      budget,
      share: { sk: Number(sk || 0), hq: Number(hq || 0), franchise: Number(franchise || 0) },
    }
    if (existing) {
      updateStamp({ ...existing, ...nextStamp })
      return
    }
    createStamp({
      ...nextStamp,
      id: `s-${Date.now()}`,
      exposeStart: '',
      exposeEnd: '',
      channels: [],
      weight: 0,
      useRate: 0,
      spent: 0,
      stopped: false,
    })
  }

  if (editId && !existing) {
    return (
      <>
        <PageHead title="스탬프 상세" back={{ label: '스탬프 관리', onClick: () => navigate('stamps') }} />
        <div className="empty">스탬프를 찾을 수 없어요.</div>
      </>
    )
  }

  const title = existing ? '스탬프 상세' : '스탬프 만들기'
  const description = presetStamp && !existing
    ? '추천해 둔 조건을 고쳐 만들 수 있어요.'
    : !existing
    ? '진행 중인 기간과 겹치지 않으면, 다음 스탬프를 미리 만들 수 있어요.'
    : status === 'running'
      ? '진행 중인 스탬프는 수정할 수 없어요. 필요하면 중지해 주세요.'
      : status === 'ended'
        ? '종료된 스탬프는 수정할 수 없어요.'
        : '진행 예정인 스탬프예요. 내용을 수정할 수 있어요.'

  return (
    <>
      <PageHead
        title={title}
        description={description}
        back={{
          label: presetStamp && !existing ? (presetOrigin === 'guide' ? '퀵가이드' : '혜택 만들기') : '스탬프 관리',
          onClick: () =>
            presetStamp && !existing && presetOrigin === 'guide'
              ? resumeGuide()
              : navigate(presetStamp && !existing ? 'suggest' : 'stamps'),
        }}
      />
      <form className="create-layout" onSubmit={submit}>
        <div>
          <fieldset className="plain-set" disabled={locked}>
          <section className="form-card" id="field-name">
            <h2>스탬프 정보</h2>
            <div className="field">
              <label className="field-label" htmlFor="stamp-name">
                스탬프명
              </label>
              <input
                id="stamp-name"
                className={errors.name ? 'control invalid' : 'control'}
                value={name}
                placeholder="예: 1월 아메리카노 스탬프"
                onChange={(event) => setName(event.target.value)}
              />
              {errors.name ? <p className="field-error">{errors.name}</p> : null}
            </div>
            <div className="field" id="field-period">
              <label className="field-label" htmlFor="stamp-start">
                기간
              </label>
              <div className="date-row">
                <input
                  id="stamp-start"
                  type="date"
                  className={errors.period ? 'control invalid' : 'control'}
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                />
                <span className="tilde">~</span>
                <input
                  type="date"
                  className={errors.period ? 'control invalid' : 'control'}
                  aria-label="스탬프 종료일"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </div>
              {errors.period ? <p className="field-error">{errors.period}</p> : null}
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
                          {on ? '✓' : ''}
                        </span>
                        {store}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <p className="field-hint">모든 매장에서 적립할 수 있어요.</p>
              )}
              {errors.stores ? <p className="field-error">{errors.stores}</p> : null}
            </div>
          </section>

          <section className="form-card" id="field-count">
            <h2>스탬프 디자인</h2>
            <div className="field">
              <p className="field-label">스탬프 컬러</p>
              <div className="swatches" role="radiogroup" aria-label="스탬프 컬러">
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
            </div>
            <div className="field">
              <p className="field-label">도장 찍힌 이미지</p>
              <div className="mark-row" role="radiogroup" aria-label="도장 이미지">
                {STAMP_MARKS.map((mark) => (
                  <button
                    key={mark.id}
                    type="button"
                    role="radio"
                    aria-checked={markId === mark.id}
                    className={markId === mark.id ? 'mark-btn on' : 'mark-btn'}
                    onClick={() => setMarkId(mark.id)}
                  >
                    <span className="mark-preview" style={{ background: color.hex }}>
                      <StampGlyph mark={mark.id} />
                    </span>
                    {mark.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="stamp-count">
                스탬프 개수
              </label>
              <NumberField
                id="stamp-count"
                label="스탬프 개수"
                digits={countDigits}
                onDigits={setCountDigits}
                suffix="개"
                placeholder="10"
                invalid={Boolean(errors.count)}
              />
              {errors.count ? <p className="field-error">{errors.count}</p> : <p className="field-hint">1개에서 20개까지 정할 수 있어요.</p>}
            </div>
          </section>

          <section className="form-card" id="field-earn">
            <h2>적립 조건</h2>
            <div className="segment" role="radiogroup" aria-label="적립 기준">
              <button
                type="button"
                role="radio"
                aria-checked={earnType === 'count'}
                className={earnType === 'count' ? 'segment-btn on' : 'segment-btn'}
                onClick={() => setEarnType('count')}
              >
                주문 건수
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={earnType === 'amount'}
                className={earnType === 'amount' ? 'segment-btn on' : 'segment-btn'}
                onClick={() => setEarnType('amount')}
              >
                주문 금액
              </button>
            </div>
            {earnType === 'count' ? (
              <div className="field">
                <label className="field-label" htmlFor="earn-every">
                  몇 건마다 찍을지
                </label>
                <NumberField
                  id="earn-every"
                  label="주문 건수"
                  digits={everyDigits}
                  onDigits={setEveryDigits}
                  suffix="건마다"
                  placeholder="1"
                  invalid={Boolean(errors.earn)}
                />
              </div>
            ) : (
              <div className="field">
                <label className="field-label" htmlFor="earn-amount">
                  기준 주문 금액
                </label>
                <NumberField
                  id="earn-amount"
                  label="기준 주문 금액"
                  digits={amountDigits}
                  onDigits={setAmountDigits}
                  formatted
                  suffix="원 이상"
                  placeholder="10,000"
                  invalid={Boolean(errors.earn)}
                />
              </div>
            )}
            {errors.earn ? <p className="field-error">{errors.earn}</p> : null}
          </section>

          <section className="form-card" id="field-per">
            <h2>보상</h2>
            <RewardFields
              title="스탬프를 찍을 때마다"
              reward={perStamp}
              onChange={setPerStamp}
              error={errors.per}
              coupons={coupons}
            />
            <div id="field-done">
              <RewardFields
                title="스탬프를 다 찍으면"
                reward={complete}
                onChange={setComplete}
                error={errors.done}
                coupons={coupons}
              />
            </div>
          </section>

          <section className="form-card" id="field-budget">
            <h2>집행 예산</h2>
            <p className="field-hint flat">이 스탬프를 집행할 때 쓸 OK캐쉬백 포인트예요. 나중에 충전해서 더할 수 있어요.</p>
            <NumberField
              id="stamp-budget"
              label="집행 예산"
              digits={budgetDigits}
              onDigits={setBudgetDigits}
              formatted
              suffix="P"
              placeholder="100,000"
              invalid={Boolean(errors.budget)}
            />
            {errors.budget ? <p className="field-error">{errors.budget}</p> : null}
          </section>

          <section className="form-card" id="field-share">
            <h2>할인 분담금</h2>
            <p className="field-hint flat">스탬프 보상 부담을 SK플래닛, 본사, 가맹점이 나누는 비율이에요.</p>
            <div className="share-grid">
              <ShareField id="stamp-sk" label="SK플래닛" digits={sk} onDigits={setSk} invalid={Boolean(errors.share)} />
              <ShareField id="stamp-hq" label="본사" digits={hq} onDigits={setHq} invalid={Boolean(errors.share)} />
              <ShareField id="stamp-fr" label="가맹점" digits={franchise} onDigits={setFranchise} invalid={Boolean(errors.share)} />
            </div>
            <p className={shareOk ? 'share-sum ok' : errors.share ? 'share-sum bad' : 'share-sum'}>
              합계 {shareSum}%{shareOk ? ' · 합계가 맞아요' : ' · 100%가 되어야 해요'}
            </p>
            {errors.share ? <p className="field-error">{errors.share}</p> : null}
          </section>

          </fieldset>
          <div className="form-bar">
            <Button
              variant="weak"
              onClick={() => (presetStamp && !existing && presetOrigin === 'guide' ? resumeGuide() : navigate('stamps'))}
            >
              {locked ? '목록으로' : '취소'}
            </Button>
            {status === 'running' && existing ? (
              <Button variant="danger" onClick={() => stopStamp(existing.id)}>
                중지하기
              </Button>
            ) : null}
            {locked ? null : <Button type="submit">{existing ? '저장하기' : '스탬프 만들기'}</Button>}
          </div>
        </div>
        <aside className="preview">
          <div className="form-card preview-card">
            <p className="preview-label">도장 시안</p>
            <StampSheet color={color.hex} mark={markId} count={count || 0} filled={Math.min(3, count || 0)} />
            <p className="field-hint">색과 찍힌 이미지, 칸 수를 미리 볼 수 있어요.</p>
          </div>
        </aside>
      </form>
    </>
  )
}

function RewardFields({
  title,
  reward,
  onChange,
  error,
  coupons,
}: {
  title: string
  reward: RewardSetting
  onChange: (reward: RewardSetting) => void
  error?: string
  coupons: ReturnType<typeof useStore>['coupons']
}) {
  return (
    <div className="field">
      <p className="field-label">{title}</p>
      <div className="segment" role="radiogroup" aria-label={title}>
        <button
          type="button"
          role="radio"
          aria-checked={reward.kind === 'point'}
          className={reward.kind === 'point' ? 'segment-btn on' : 'segment-btn'}
          onClick={() => onChange({ ...reward, kind: 'point' })}
        >
          포인트
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={reward.kind === 'coupon'}
          className={reward.kind === 'coupon' ? 'segment-btn on' : 'segment-btn'}
          onClick={() => onChange({ ...reward, kind: 'coupon', couponId: reward.couponId || coupons[0]?.id || '' })}
        >
          쿠폰
        </button>
      </div>
      {reward.kind === 'point' ? (
        <div className="discount-input">
          <NumberField
            id={`${title}-points`}
            label={`${title} 포인트`}
            digits={reward.points ? String(reward.points) : ''}
            onDigits={(value) => onChange({ ...reward, points: value ? Number(value) : 0 })}
            formatted
            suffix="P"
            placeholder="100"
            invalid={Boolean(error)}
          />
        </div>
      ) : (
        <div className="discount-input">
          <label className="sr-only" htmlFor={`${title}-coupon`}>
            보상 쿠폰
          </label>
          <select
            id={`${title}-coupon`}
            className={error ? 'control invalid' : 'control'}
            value={reward.couponId}
            onChange={(event) => onChange({ ...reward, couponId: event.target.value })}
          >
            <option value="">쿠폰을 선택해 주세요</option>
            {coupons.map((coupon) => (
              <option key={coupon.id} value={coupon.id}>
                {coupon.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  )
}

function ShareField({
  id,
  label,
  digits,
  onDigits,
  invalid,
}: {
  id: string
  label: string
  digits: string
  onDigits: (value: string) => void
  invalid: boolean
}) {
  return (
    <div>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <NumberField id={id} label={label} digits={digits} onDigits={onDigits} suffix="%" placeholder="0" invalid={invalid} />
    </div>
  )
}

function rewardError(reward: RewardSetting, label: string) {
  if (reward.kind === 'point' && reward.points <= 0) return `${label} 포인트를 입력해 주세요.`
  if (reward.kind === 'coupon' && !reward.couponId) return `${label}으로 줄 쿠폰을 선택해 주세요.`
  return ''
}

function normalizeReward(reward: RewardSetting): RewardSetting {
  if (reward.kind === 'point') return { kind: 'point', points: reward.points, couponId: '' }
  return { kind: 'coupon', points: 0, couponId: reward.couponId }
}
