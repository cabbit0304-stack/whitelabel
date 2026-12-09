import { useState } from 'react'
import { CHANNELS, exposureStatus, formatRange, type ChannelId } from '../model'
import { useStore } from '../state'
import { PageHead } from '../shell'
import { Button, StatusBadge } from '../ui'

type Draft = { channels: ChannelId[]; exposeStart: string; exposeEnd: string }

function sameChannels(a: ChannelId[], b: ChannelId[]) {
  return a.length === b.length && a.every((id) => b.includes(id))
}

function ordered(channels: ChannelId[]) {
  return CHANNELS.map((channel) => channel.id).filter((id) => channels.includes(id))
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
  const { coupons, stamps, savePromotion, highlightId } = useStore()
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() => {
    const initial: Record<string, Draft> = {}
    for (const coupon of coupons) {
      initial[coupon.id] = {
        channels: coupon.channels,
        exposeStart: coupon.exposeStart,
        exposeEnd: coupon.exposeEnd,
      }
    }
    for (const stamp of stamps) {
      initial[stamp.id] = {
        channels: stamp.channels,
        exposeStart: stamp.exposeStart,
        exposeEnd: stamp.exposeEnd,
      }
    }
    return initial
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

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

  function saveCoupon(id: string, boundStart: string, boundEnd: string) {
    const message = validate(drafts[id], boundStart, boundEnd, '쿠폰 사용기간')
    if (message) {
      setErrors((current) => ({ ...current, [id]: message }))
      return
    }
    savePromotion({ kind: 'coupon', id }, ordered(drafts[id].channels), drafts[id].exposeStart, drafts[id].exposeEnd)
  }

  function saveStamp(id: string, boundStart: string, boundEnd: string) {
    const message = validate(drafts[id], boundStart, boundEnd, '스탬프 진행기간')
    if (message) {
      setErrors((current) => ({ ...current, [id]: message }))
      return
    }
    savePromotion({ kind: 'stamp', id }, ordered(drafts[id].channels), drafts[id].exposeStart, drafts[id].exposeEnd)
  }

  return (
    <>
      <PageHead
        title="홍보하기"
        description="만든 혜택마다 노출할 채널과 기간을 정해요. 제휴 채널이 늘면 선택지에 추가돼요."
      />
      <div className="promo-list">
        {coupons.map((coupon) => (
          <PromoCard
            key={coupon.id}
            id={coupon.id}
            kind="쿠폰"
            name={coupon.name}
            boundLabel={`사용기간 ${formatRange(coupon.validStart, coupon.validEnd)}`}
            saved={{
              channels: coupon.channels,
              exposeStart: coupon.exposeStart,
              exposeEnd: coupon.exposeEnd,
            }}
            draft={drafts[coupon.id]}
            error={errors[coupon.id] ?? ''}
            flash={highlightId === coupon.id}
            onToggle={(channel) => toggle(coupon.id, channel)}
            onDate={(key, value) => update(coupon.id, { [key]: value })}
            onSave={() => saveCoupon(coupon.id, coupon.validStart, coupon.validEnd)}
          />
        ))}
        {stamps.map((stamp) =>
          drafts[stamp.id] ? (
            <PromoCard
              key={stamp.id}
              id={stamp.id}
              kind="스탬프"
              name={stamp.name}
              boundLabel={`진행기간 ${formatRange(stamp.startDate, stamp.endDate)}`}
              saved={{
                channels: stamp.channels,
                exposeStart: stamp.exposeStart,
                exposeEnd: stamp.exposeEnd,
              }}
              draft={drafts[stamp.id]}
              error={errors[stamp.id] ?? ''}
              flash={highlightId === stamp.id}
              onToggle={(channel) => toggle(stamp.id, channel)}
              onDate={(key, value) => update(stamp.id, { [key]: value })}
              onSave={() => saveStamp(stamp.id, stamp.startDate, stamp.endDate)}
            />
          ) : null,
        )}
      </div>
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
}: {
  id: string
  kind: '쿠폰' | '스탬프'
  name: string
  boundLabel: string
  saved: Draft
  draft: Draft
  error: string
  flash: boolean
  onToggle: (channel: ChannelId) => void
  onDate: (key: 'exposeStart' | 'exposeEnd', value: string) => void
  onSave: () => void
}) {
  const dirty =
    !sameChannels(draft.channels, saved.channels) ||
    draft.exposeStart !== saved.exposeStart ||
    draft.exposeEnd !== saved.exposeEnd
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
              const on = draft.channels.includes(channel.id)
              return (
                <button
                  key={channel.id}
                  type="button"
                  className={on ? 'channel-btn on' : 'channel-btn'}
                  aria-pressed={on}
                  onClick={() => onToggle(channel.id)}
                >
                  {channel.name}
                </button>
              )
            })}
          </div>
          <p className="field-hint">채널을 고르지 않으면 노출되지 않아요.</p>
        </div>
        <div>
          <p className="field-label">노출 기간</p>
          <div className="date-row">
            <input
              type="date"
              className={error ? 'control invalid' : 'control'}
              aria-label={`${name} 노출 시작일`}
              value={draft.exposeStart}
              onChange={(event) => onDate('exposeStart', event.target.value)}
            />
            <span className="tilde">~</span>
            <input
              type="date"
              className={error ? 'control invalid' : 'control'}
              aria-label={`${name} 노출 종료일`}
              value={draft.exposeEnd}
              onChange={(event) => onDate('exposeEnd', event.target.value)}
            />
          </div>
          {error ? <p className="field-error">{error}</p> : <p className="field-hint">{boundLabel} 안에서 고를 수 있어요.</p>}
        </div>
      </div>
      <div className="promo-actions">
        <Button disabled={!dirty} onClick={onSave}>
          저장하기
        </Button>
      </div>
    </article>
  )
}
