import { useState } from 'react'
import {
  CHANNELS,
  TODAY,
  formatPoint,
  formatWon,
  pointCase,
  promoCost,
  stampCase,
  type ChannelId,
} from './model'
import { useStore, type BenefitKind, type ChargeTarget } from './state'
import { Button, Modal, NumberField } from './ui'

const PRESETS = [100_000, 500_000, 1_000_000, 3_000_000]

const KINDS: { id: ChargeTarget['kind']; label: string }[] = [
  { id: 'coupon', label: '쿠폰' },
  { id: 'stamp', label: '스탬프' },
  { id: 'point', label: '포인트' },
  { id: 'promote', label: '홍보' },
  { id: 'balance', label: '비용만' },
]

type Campaign = { key: string; benefit: BenefitKind; id: string; name: string; remain: number }

export function ChargeModal() {
  const { balance, coupons, stamps, points, closeCharge, charge } = useStore()
  const [kind, setKind] = useState<ChargeTarget['kind']>('coupon')
  const [targetKey, setTargetKey] = useState('')
  const [channels, setChannels] = useState<ChannelId[]>([])
  const [digits, setDigits] = useState('500000')
  const amount = digits ? Number(digits) : 0
  const promoAmount = promoCost(channels)

  const campaigns: Campaign[] = [
    ...coupons
      .filter((coupon) => coupon.validEnd >= TODAY)
      .map((coupon) => ({
        key: `coupon:${coupon.id}`,
        benefit: 'coupon' as const,
        id: coupon.id,
        name: coupon.name,
        remain: Math.max(0, coupon.budget - coupon.spent),
      })),
    ...stamps
      .filter((stamp) => stampCase(stamp) !== 'ended')
      .map((stamp) => ({
        key: `stamp:${stamp.id}`,
        benefit: 'stamp' as const,
        id: stamp.id,
        name: stamp.name,
        remain: Math.max(0, stamp.budget - stamp.spent),
      })),
    ...points
      .filter((point) => pointCase(point) !== 'ended')
      .map((point) => ({
        key: `point:${point.id}`,
        benefit: 'point' as const,
        id: point.id,
        name: point.name,
        remain: Math.max(0, point.budget - point.spent),
      })),
  ]
  const options =
    kind === 'promote' ? campaigns : kind === 'balance' ? [] : campaigns.filter((item) => item.benefit === kind)
  const selected = options.find((item) => item.key === targetKey) ?? null

  function pickKind(next: ChargeTarget['kind']) {
    setKind(next)
    setTargetKey('')
    setChannels([])
  }

  function toggleChannel(id: ChannelId) {
    setChannels((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  function submit() {
    if (kind === 'balance') {
      if (amount > 0) charge(amount, { kind: 'balance' })
      return
    }
    if (!selected) return
    if (kind === 'promote') {
      if (promoAmount > 0) {
        charge(promoAmount, { kind: 'promote', benefit: selected.benefit, id: selected.id, channels })
      }
      return
    }
    if (amount > 0) charge(amount, { kind, id: selected.id })
  }

  const ready = kind === 'balance' ? amount > 0 : kind === 'promote' ? Boolean(selected) && promoAmount > 0 : Boolean(selected) && amount > 0
  const after = balance + (kind === 'promote' ? promoAmount : amount)

  return (
    <Modal
      wide
      title="예산 충전"
      description="쿠폰, 스탬프, 포인트, 홍보 중 어디에 쓸지 고르거나, 캠페인 없이 비용만 충전할 수 있어요."
      onClose={closeCharge}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <p className="modal-balance">
          보유 예산 <strong className="num">{formatPoint(balance)}</strong>
        </p>
        <p className="field-label">집행할 곳</p>
        <div className="kind-picks" role="radiogroup" aria-label="집행할 곳">
          {KINDS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={kind === item.id}
              className={kind === item.id ? 'channel-btn on' : 'channel-btn'}
              onClick={() => pickKind(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        {kind === 'balance' ? <p className="field-hint">캠페인에 묶지 않고 보유 예산만 늘려요.</p> : null}

        {kind !== 'balance' ? (
          <>
            <p className="field-label target-label">적용할 캠페인</p>
            <div className="target-list" role="radiogroup" aria-label="적용할 캠페인">
              {options.length === 0 ? (
                <p className="field-hint">선택할 수 있는 캠페인이 없어요.</p>
              ) : (
                options.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="radio"
                    aria-checked={selected?.key === item.key}
                    className={selected?.key === item.key ? 'target-item on' : 'target-item'}
                    onClick={() => setTargetKey(item.key)}
                  >
                    <span>
                      {kind === 'promote' ? <span className="kind">{labelOf(item.benefit)}</span> : null}
                      {item.name}
                    </span>
                    <span className="target-budget">잔여 {formatPoint(item.remain)}</span>
                  </button>
                ))
              )}
            </div>
          </>
        ) : null}

        {kind === 'promote' ? (
          <>
            <p className="field-label target-label">노출 채널</p>
            <div className="channel-picks" role="group" aria-label="노출 채널">
              {CHANNELS.map((channel) => {
                const on = channels.includes(channel.id)
                return (
                  <button
                    key={channel.id}
                    type="button"
                    className={on ? 'channel-btn on' : 'channel-btn'}
                    aria-pressed={on}
                    onClick={() => toggleChannel(channel.id)}
                  >
                    {channel.name} {formatWon(channel.promoCost)}
                  </button>
                )
              })}
            </div>
            <div className="cost-lines">
              <p className="field-label">충전 비용</p>
              {channels.length === 0 ? (
                <p>0원</p>
              ) : (
                channels.map((id) => {
                  const channel = CHANNELS.find((item) => item.id === id)
                  return (
                    <p key={id}>
                      {channel?.name}: {formatWon(channel?.promoCost ?? 0)}
                    </p>
                  )
                })
              )}
            </div>
            <p className="modal-after">
              충전 후 <strong className="num">{formatPoint(after)}</strong>
            </p>
          </>
        ) : (
          <>
            <label className="field-label" htmlFor="charge-amount">
              충전 포인트
            </label>
            <NumberField
              id="charge-amount"
              label="충전 포인트"
              digits={digits}
              onDigits={setDigits}
              formatted
              suffix="P"
              placeholder="0"
            />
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
          </>
        )}
        <div className="modal-actions">
          <Button variant="weak" onClick={closeCharge}>
            닫기
          </Button>
          <Button variant="primary" type="submit" disabled={!ready}>
            충전하기
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function labelOf(kind: BenefitKind) {
  if (kind === 'coupon') return '쿠폰'
  if (kind === 'stamp') return '스탬프'
  return '포인트'
}

export function LogoutModal() {
  const { cancelLogout, confirmLogout } = useStore()
  return (
    <Modal title="로그아웃할까요?" description="이엘리 님의 WHITE LABEL 세션을 종료해요." onClose={cancelLogout}>
      <div className="modal-actions">
        <Button variant="weak" onClick={cancelLogout}>
          닫기
        </Button>
        <Button variant="danger" onClick={confirmLogout}>
          로그아웃
        </Button>
      </div>
    </Modal>
  )
}

export function LoggedOut() {
  const { login } = useStore()
  return (
    <div className="gate">
      <div className="gate-card">
        <p className="brand-name">WHITE LABEL</p>
        <h1>로그아웃되었어요</h1>
        <p>다시 로그인하면 예산과 매장 혜택 관리를 이어갈 수 있어요.</p>
        <Button size="large" onClick={login}>
          다시 로그인
        </Button>
      </div>
    </div>
  )
}
