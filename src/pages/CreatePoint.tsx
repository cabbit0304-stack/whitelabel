import { useState, type FormEvent } from 'react'
import { STORES, formatCount, formatPoint, pointCase, type Share } from '../model'
import { useStore } from '../state'
import { PageHead } from '../shell'
import { Button, NumberField } from '../ui'

export function CreatePoint() {
  const { points, balance, createPoint, updatePoint, stopPoint, navigate, resumeGuide, editId, presetPoint, presetOrigin } = useStore()
  const existing = points.find((point) => point.id === editId) ?? null
  const source = existing ?? presetPoint
  const status = existing ? pointCase(existing) : null
  const locked = status === 'running' || status === 'ended'
  const [validStart, setValidStart] = useState(source?.validStart ?? '2026-12-25')
  const [validEnd, setValidEnd] = useState(source?.validEnd ?? '2026-12-25')
  const [storeScope, setStoreScope] = useState<'all' | 'specific'>(source?.storeScope ?? 'specific')
  const [stores, setStores] = useState<string[]>(source?.stores ?? [])
  const [name, setName] = useState(source?.name ?? '')
  const [rewardDigits, setRewardDigits] = useState(source ? String(source.reward) : '2200')
  const [headcountDigits, setHeadcountDigits] = useState(source ? String(source.headcount) : '')
  const [sk, setSk] = useState(source ? String(source.share.sk) : '')
  const [hq, setHq] = useState(source ? String(source.share.hq) : '')
  const [franchise, setFranchise] = useState(source ? String(source.share.franchise) : '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const reward = rewardDigits ? Number(rewardDigits) : 0
  const headcount = headcountDigits ? Number(headcountDigits) : 0
  const budget = reward * headcount
  const shareSum = Number(sk || 0) + Number(hq || 0) + Number(franchise || 0)
  const shareOk = shareSum === 100

  function toggleStore(store: string) {
    setStores((current) => (current.includes(store) ? current.filter((item) => item !== store) : [...current, store]))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!validStart || !validEnd) next.period = '유효기간을 입력해 주세요.'
    else if (validEnd < validStart) next.period = '종료일이 시작일보다 빠를 수 없어요.'
    if (storeScope === 'specific' && stores.length === 0) next.stores = '적용할 매장을 1개 이상 선택해 주세요.'
    if (!name.trim()) next.name = '포인트 리워드 명을 입력해 주세요.'
    if (reward <= 0) next.reward = '1인당 보상 규모를 입력해 주세요.'
    if (headcount <= 0) next.budget = '인원수를 입력해 주세요.'
    else if (budget > balance) next.budget = `사용할 수 있는 최대 예산은 ${formatPoint(balance)}예요.`
    if (!shareOk) next.share = '분담 비율의 합이 100%가 되어야 해요.'
    setErrors(next)
    if (Object.keys(next).length > 0) {
      document.getElementById(`field-${Object.keys(next)[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    const share: Share = { sk: Number(sk), hq: Number(hq), franchise: Number(franchise) }
    const nextPoint = {
      name: name.trim(),
      validStart,
      validEnd,
      storeScope,
      stores: storeScope === 'specific' ? stores : [],
      reward,
      headcount,
      share,
      budget,
    }
    if (existing) {
      updatePoint({ ...existing, ...nextPoint })
      return
    }
    createPoint({
      ...nextPoint,
      id: `p-${Date.now()}`,
      channels: [],
      exposeStart: '',
      exposeEnd: '',
      weight: 0,
      useRate: 0,
      budget,
      spent: 0,
      stopped: false,
    })
  }

  if (editId && !existing) {
    return (
      <>
        <PageHead title="포인트 리워드 상세" back={{ label: '포인트 관리', onClick: () => navigate('points') }} />
        <div className="empty">포인트 리워드를 찾을 수 없어요.</div>
      </>
    )
  }

  const title = existing ? '포인트 리워드 상세' : '포인트 리워드 만들기'
  const description = presetPoint && !existing
    ? '추천해 둔 조건을 고쳐 만들 수 있어요.'
    : !existing
    ? '유효 기간과 매장, 보유 예산 안에서 포인트 리워드를 만들어요.'
    : status === 'running'
      ? '진행 중인 포인트 리워드는 수정할 수 없어요. 필요하면 중지해 주세요.'
      : status === 'ended'
        ? '종료된 포인트 리워드는 수정할 수 없어요.'
        : '진행 전인 포인트 리워드예요. 내용을 수정할 수 있어요.'

  return (
    <>
      <PageHead
        title={title}
        description={description}
        back={{
          label: presetPoint && !existing ? (presetOrigin === 'guide' ? '퀵가이드' : '포인트 관리') : '포인트 관리',
          onClick: () => (presetPoint && !existing && presetOrigin === 'guide' ? resumeGuide() : navigate('points')),
        }}
      />
      <form className="form-stack" onSubmit={submit}>
        <fieldset className="plain-set" disabled={locked}>
        <section className="form-card" id="field-period">
          <h2>유효기간</h2>
          <div className="date-row">
            <input
              type="date"
              className={errors.period ? 'control invalid' : 'control'}
              aria-label="유효기간 시작일"
              value={validStart}
              onChange={(event) => setValidStart(event.target.value)}
            />
            <span className="tilde">~</span>
            <input
              type="date"
              className={errors.period ? 'control invalid' : 'control'}
              aria-label="유효기간 종료일"
              value={validEnd}
              onChange={(event) => setValidEnd(event.target.value)}
            />
          </div>
          {errors.period ? <p className="field-error">{errors.period}</p> : null}
        </section>

        <section className="form-card" id="field-stores">
          <h2>적용 매장</h2>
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
              aria-checked={storeScope === 'specific'}
              className={storeScope === 'specific' ? 'segment-btn on' : 'segment-btn'}
              onClick={() => setStoreScope('specific')}
            >
              매장 선택
            </button>
          </div>
          {storeScope === 'specific' ? (
            <div className="store-list">
              {STORES.map((store) => {
                const on = stores.includes(store)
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
                    {store === '강남점' ? '컴포즈 커피 강남점' : `컴포즈 ${store}`}
                  </button>
                )
              })}
            </div>
          ) : null}
          {errors.stores ? <p className="field-error">{errors.stores}</p> : null}
        </section>

        <section className="form-card" id="field-name">
          <h2>포인트 리워드 명</h2>
          <input
            id="point-name"
            className={errors.name ? 'control invalid' : 'control'}
            value={name}
            placeholder="예: 이 달의 이벤트"
            aria-label="포인트 리워드 명"
            onChange={(event) => setName(event.target.value)}
          />
          {errors.name ? <p className="field-error">{errors.name}</p> : null}
          <div className="field" id="field-reward">
            <label className="field-label" htmlFor="point-reward">
              보상 규모(1인당)
            </label>
            <NumberField
              id="point-reward"
              label="보상 규모(1인당)"
              digits={rewardDigits}
              onDigits={setRewardDigits}
              formatted
              suffix="P"
              placeholder="2,200"
              invalid={Boolean(errors.reward)}
            />
            {errors.reward ? <p className="field-error">{errors.reward}</p> : null}
          </div>
        </section>

        <section className="form-card" id="field-budget">
          <h2>집행 예산</h2>
          <p className="field-hint flat">
            인원수를 입력하면 1인당 보상을 곱한 총 진행 금액이 잡힙니다. 지금 사용할 수 있는 최대 예산은{' '}
            <strong className="num">{formatPoint(balance)}</strong>예요.
          </p>
          <label className="field-label" htmlFor="point-headcount">
            인원수
          </label>
          <NumberField
            id="point-headcount"
            label="인원수"
            digits={headcountDigits}
            onDigits={setHeadcountDigits}
            formatted
            suffix="명"
            placeholder="0"
            invalid={Boolean(errors.budget)}
          />
          <p className={budget > 0 && budget <= balance ? 'share-sum ok' : errors.budget ? 'share-sum bad' : 'share-sum'}>
            총 진행 금액 {formatPoint(budget)}
            {reward > 0 && headcount > 0 ? ` · ${formatCount(reward)}P × ${formatCount(headcount)}명` : ''}
          </p>
          {errors.budget ? <p className="field-error">{errors.budget}</p> : null}
        </section>

        <section className="form-card" id="field-share">
          <h2>할인 분담금</h2>
          <p className="field-hint flat">1인당 보상 부담을 SK플래닛, 본사, 가맹점이 나누는 비율이에요.</p>
          <div className="share-grid">
            <ShareField id="point-sk" label="SK플래닛" digits={sk} onDigits={setSk} invalid={Boolean(errors.share)} />
            <ShareField id="point-hq" label="본사" digits={hq} onDigits={setHq} invalid={Boolean(errors.share)} />
            <ShareField id="point-fr" label="가맹점" digits={franchise} onDigits={setFranchise} invalid={Boolean(errors.share)} />
          </div>
          <p className={shareOk ? 'share-sum ok' : errors.share ? 'share-sum bad' : 'share-sum'}>
            합계 {shareSum}%{shareOk ? ' · 합계가 맞아요' : ' · 100%가 되어야 해요'}
          </p>
          {errors.share ? <p className="field-error">{errors.share}</p> : null}
        </section>
        </fieldset>

        <div className="form-bar">
          {status === 'running' && existing ? (
            <Button variant="danger" onClick={() => stopPoint(existing.id)}>
              중지하기
            </Button>
          ) : (
            <Button
              variant="weak"
              onClick={() => (presetPoint && !existing && presetOrigin === 'guide' ? resumeGuide() : navigate('points'))}
            >
              {locked ? '목록으로' : '취소'}
            </Button>
          )}
          {locked ? null : <Button type="submit">{existing ? '저장하기' : '포인트 리워드 만들기'}</Button>}
        </div>
      </form>
    </>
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
