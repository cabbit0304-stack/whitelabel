import { useState } from 'react'
import {
  CHANNELS,
  TODAY,
  channelName,
  exposureStatus,
  formatPoint,
  formatRange,
  formatWon,
  promoCost,
  type ChannelId,
} from '../model'
import { useStore, type BenefitKind } from '../state'
import { PageHead } from '../shell'
import { Button, Modal, Segmented, StatusBadge } from '../ui'

type PromoFilter = 'all' | BenefitKind

type Draft = { channels: ChannelId[]; exposeStart: string; exposeEnd: string }

type Pending = {
  id: string
  kind: BenefitKind
  channels: ChannelId[]
  exposeStart: string
  exposeEnd: string
  cost: number
}

function visibleCount(filter: PromoFilter, coupons: number, stamps: number, points: number) {
  if (filter === 'coupon') return coupons
  if (filter === 'stamp') return stamps
  if (filter === 'point') return points
  return coupons + stamps + points
}

function promoLocked(saved: Draft) {
  return saved.channels.length > 0 && Boolean(saved.exposeStart) && saved.exposeStart <= TODAY
}

function sameChannels(a: ChannelId[], b: ChannelId[]) {
  return a.length === b.length && a.every((id) => b.includes(id))
}

function monthsBetween(start: string, end: string) {
  if (!start || !end || start > end) return []
  const months: string[] = []
  let [year, month] = start.slice(0, 7).split('-').map(Number)
  const last = end.slice(0, 7)
  while (months.length < 36) {
    const key = `${year}-${String(month).padStart(2, '0')}`
    months.push(key)
    if (key >= last) break
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }
  return months
}

function inMonth(start: string, end: string, month: string) {
  return monthsBetween(start, end).includes(month)
}

function monthLabel(month: string) {
  const [year, value] = month.split('-')
  return `${year}년 ${Number(value)}월`
}

function validate(draft: Draft, boundStart: string, boundEnd: string, boundName: string) {
  if (draft.exposeStart && draft.exposeEnd && draft.exposeEnd < draft.exposeStart) {
    return '종료일이 시작일보다 빠를 수 없어요.'
  }
  if (draft.channels.length === 0) return null
  if (!draft.exposeStart || !draft.exposeEnd) return '노출 기간을 선택해 주세요.'
  if (draft.exposeStart < boundStart || draft.exposeEnd > boundEnd) {
    return `노출 기간은 ${boundName} 안으로 정해 주세요.`
  }
  return null
}

export function Promote() {
  const { coupons, stamps, points, savePromotion, stopPromotion, highlightId, balance } = useStore()
  const months = [...new Set([
    TODAY.slice(0, 7),
    ...coupons.flatMap((coupon) => monthsBetween(coupon.validStart, coupon.validEnd)),
    ...stamps.flatMap((stamp) => monthsBetween(stamp.startDate, stamp.endDate)),
    ...points.flatMap((point) => monthsBetween(point.validStart, point.validEnd)),
  ])].sort()
  const [month, setMonth] = useState(TODAY.slice(0, 7))
  const [filter, setFilter] = useState<PromoFilter>('all')
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() => {
    const initial: Record<string, Draft> = {}
    for (const coupon of coupons) {
      initial[coupon.id] = { channels: coupon.channels, exposeStart: coupon.exposeStart, exposeEnd: coupon.exposeEnd }
    }
    for (const stamp of stamps) {
      initial[stamp.id] = { channels: stamp.channels, exposeStart: stamp.exposeStart, exposeEnd: stamp.exposeEnd }
    }
    for (const point of points) {
      initial[point.id] = { channels: point.channels, exposeStart: point.exposeStart, exposeEnd: point.exposeEnd }
    }
    return initial
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState<Pending | null>(null)

  function update(id: string, patch: Partial<Draft>) {
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...patch } }))
    setErrors((current) => ({ ...current, [id]: '' }))
  }

  function toggle(id: string, channel: ChannelId) {
    const draft = drafts[id]
    const channels = draft.channels.includes(channel)
      ? draft.channels.filter((item) => item !== channel)
      : [...draft.channels, channel]
    update(id, { channels })
  }

  function requestSave(id: string, kind: BenefitKind, boundStart: string, boundEnd: string, boundName: string) {
    const draft = drafts[id]
    const message = validate(draft, boundStart, boundEnd, boundName)
    if (message) {
      setErrors((current) => ({ ...current, [id]: message }))
      return
    }
    if (draft.channels.length > 0) {
      setPending({
        id,
        kind,
        channels: draft.channels,
        exposeStart: draft.exposeStart,
        exposeEnd: draft.exposeEnd,
        cost: promoCost(draft.channels),
      })
      return
    }
    savePromotion({ kind, id }, draft.channels, draft.exposeStart, draft.exposeEnd, 0)
  }

  function confirmSave() {
    if (!pending) return
    const ok = savePromotion(
      { kind: pending.kind, id: pending.id },
      pending.channels,
      pending.exposeStart,
      pending.exposeEnd,
      pending.cost,
    )
    if (ok) setPending(null)
  }

  const monthCoupons = coupons.filter((coupon) => inMonth(coupon.validStart, coupon.validEnd, month))
  const monthStamps = stamps.filter((stamp) => inMonth(stamp.startDate, stamp.endDate, month))
  const monthPoints = points.filter((point) => inMonth(point.validStart, point.validEnd, month))

  return (
    <>
      <PageHead
        title="홍보하기"
        description="만든 혜택마다 노출할 채널과 기간을 정해요. 채널을 고르면 정해진 홍보 비용이 보여집니다."
      />
      <div className="promo-filter">
        <label className="month-field">
          <span className="field-label">조회 월</span>
          <select className="control" aria-label="조회 월" value={month} onChange={(event) => setMonth(event.target.value)}>
            {months.map((value) => (
              <option key={value} value={value}>
                {monthLabel(value)}
              </option>
            ))}
          </select>
        </label>
        <Segmented
          label="홍보 항목"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: '전체' },
            { value: 'coupon', label: '쿠폰' },
            { value: 'point', label: '포인트' },
            { value: 'stamp', label: '스탬프' },
          ]}
        />
      </div>
      <div className="promo-list">
        {visibleCount(filter, monthCoupons.length, monthStamps.length, monthPoints.length) === 0 ? (
          <div className="empty">이 달에 홍보할 혜택이 없어요.</div>
        ) : null}
        {(filter === 'all' || filter === 'coupon') &&
          monthCoupons.map((coupon) => (
          <PromoCard
            key={coupon.id}
            id={coupon.id}
            kind="쿠폰"
            name={coupon.name}
            boundLabel={`사용기간 ${formatRange(coupon.validStart, coupon.validEnd)}`}
            saved={{ channels: coupon.channels, exposeStart: coupon.exposeStart, exposeEnd: coupon.exposeEnd }}
            draft={drafts[coupon.id]}
            error={errors[coupon.id] ?? ''}
            flash={highlightId === coupon.id}
            onToggle={(channel) => toggle(coupon.id, channel)}
            onDate={(key, value) => update(coupon.id, { [key]: value })}
            onSave={() => requestSave(coupon.id, 'coupon', coupon.validStart, coupon.validEnd, '쿠폰 사용기간')}
            onStop={() => stopPromotion({ kind: 'coupon', id: coupon.id })}
          />
        ))}
        {(filter === 'all' || filter === 'stamp') &&
          monthStamps.map((stamp) =>
          drafts[stamp.id] ? (
            <PromoCard
              key={stamp.id}
              id={stamp.id}
              kind="스탬프"
              name={stamp.name}
              boundLabel={`진행기간 ${formatRange(stamp.startDate, stamp.endDate)}`}
              saved={{ channels: stamp.channels, exposeStart: stamp.exposeStart, exposeEnd: stamp.exposeEnd }}
              draft={drafts[stamp.id]}
              error={errors[stamp.id] ?? ''}
              flash={highlightId === stamp.id}
              onToggle={(channel) => toggle(stamp.id, channel)}
              onDate={(key, value) => update(stamp.id, { [key]: value })}
              onSave={() => requestSave(stamp.id, 'stamp', stamp.startDate, stamp.endDate, '스탬프 진행기간')}
              onStop={() => stopPromotion({ kind: 'stamp', id: stamp.id })}
            />
          ) : null,
        )}
        {(filter === 'all' || filter === 'point') &&
          monthPoints.map((point) =>
          drafts[point.id] ? (
            <PromoCard
              key={point.id}
              id={point.id}
              kind="포인트"
              name={point.name}
              boundLabel={`사용기간 ${formatRange(point.validStart, point.validEnd)}`}
              saved={{ channels: point.channels, exposeStart: point.exposeStart, exposeEnd: point.exposeEnd }}
              draft={drafts[point.id]}
              error={errors[point.id] ?? ''}
              flash={highlightId === point.id}
              onToggle={(channel) => toggle(point.id, channel)}
              onDate={(key, value) => update(point.id, { [key]: value })}
              onSave={() => requestSave(point.id, 'point', point.validStart, point.validEnd, '포인트 사용기간')}
              onStop={() => stopPromotion({ kind: 'point', id: point.id })}
            />
          ) : null,
        )}
      </div>
      {pending ? (
        <Modal
          title="홍보를 진행할까요?"
          description={`집행 시 홍보비용 ${formatWon(pending.cost)}이 소진됩니다. 홍보를 진행하시겠습니까?`}
          onClose={() => setPending(null)}
        >
          {balance < pending.cost ? (
            <p className="field-error">보유 예산 {formatPoint(balance)}보다 홍보 비용이 커요.</p>
          ) : null}
          <div className="modal-actions">
            <Button variant="weak" onClick={() => setPending(null)}>
              취소
            </Button>
            <Button onClick={confirmSave} disabled={balance < pending.cost}>
              확인
            </Button>
          </div>
        </Modal>
      ) : null}
    </>
  )
}

function PromoCard({
  id,
  kind,
  name,
  boundLabel,
  saved,
  draft,
  error,
  flash,
  onToggle,
  onDate,
  onSave,
  onStop,
}: {
  id: string
  kind: '쿠폰' | '스탬프' | '포인트'
  name: string
  boundLabel: string
  saved: Draft
  draft: Draft
  error: string
  flash: boolean
  onToggle: (channel: ChannelId) => void
  onDate: (key: 'exposeStart' | 'exposeEnd', value: string) => void
  onSave: () => void
  onStop: () => void
}) {
  const locked = promoLocked(saved)
  const shown = locked ? saved : draft
  const dirty =
    !locked &&
    (!sameChannels(draft.channels, saved.channels) ||
      draft.exposeStart !== saved.exposeStart ||
      draft.exposeEnd !== saved.exposeEnd)
  const status = exposureStatus(saved.exposeStart, saved.exposeEnd, saved.channels)

  return (
    <article className={flash ? 'promo-card flash' : 'promo-card'}>
      <div className="promo-top">
        <span className="kind">{kind}</span>
        <h2 className="promo-name">{name}</h2>
        <StatusBadge status={status} />
      </div>
      <p className="promo-sub">{boundLabel}</p>
      <div className="promo-grid">
        <div>
          <p className="field-label" id={`${id}-channels`}>
            노출 채널
          </p>
          <div className="channel-picks" role="group" aria-labelledby={`${id}-channels`}>
            {CHANNELS.map((channel) => {
              const on = shown.channels.includes(channel.id)
              return (
                <button
                  key={channel.id}
                  type="button"
                  className={on ? 'channel-btn on' : 'channel-btn'}
                  aria-pressed={on}
                  disabled={locked}
                  onClick={() => onToggle(channel.id)}
                >
                  {channel.name}
                </button>
              )
            })}
          </div>
          <div className="promo-cost">
            <p className="field-label">홍보 비용</p>
            {shown.channels.length === 0 ? (
              <p className="cost-line">0원</p>
            ) : (
              shown.channels.map((channelId) => (
                <p key={channelId} className="cost-line">
                  {channelName(channelId)}: {formatWon(CHANNELS.find((channel) => channel.id === channelId)?.promoCost ?? 0)}
                </p>
              ))
            )}
          </div>
          {locked && status === 'live' ? (
            <p className="field-hint">홍보 기간이 시작되어 수정할 수 없어요.</p>
          ) : null}
        </div>
        <div>
          <p className="field-label">노출 기간</p>
          <div className="date-row">
            <input
              type="date"
              className={error ? 'control invalid' : 'control'}
              aria-label={`${name} 노출 시작일`}
              value={shown.exposeStart}
              disabled={locked}
              onChange={(event) => onDate('exposeStart', event.target.value)}
            />
            <span className="tilde">~</span>
            <input
              type="date"
              className={error ? 'control invalid' : 'control'}
              aria-label={`${name} 노출 종료일`}
              value={shown.exposeEnd}
              disabled={locked}
              onChange={(event) => onDate('exposeEnd', event.target.value)}
            />
          </div>
          {error ? <p className="field-error">{error}</p> : <p className="field-hint">{boundLabel} 안에서 고를 수 있어요.</p>}
        </div>
      </div>
      <div className="promo-actions">
        {locked ? (
          status === 'live' ? (
            <Button variant="danger" onClick={onStop}>
              중지
            </Button>
          ) : null
        ) : (
          <Button disabled={!dirty} onClick={onSave}>
            저장하기
          </Button>
        )}
      </div>
    </article>
  )
}
