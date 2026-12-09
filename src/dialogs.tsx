import { useState } from 'react'
import { TODAY, formatPoint, stampCase } from './model'
import { useStore, type ChargeTarget } from './state'
import { Button, Modal, NumberField } from './ui'

const PRESETS = [100_000, 500_000, 1_000_000, 3_000_000]

export function ChargeModal() {
  const { balance, coupons, stamps, closeCharge, charge } = useStore()
  const [kind, setKind] = useState<ChargeTarget['kind']>('coupon')
  const [targetId, setTargetId] = useState('')
  const [digits, setDigits] = useState('500000')
  const amount = digits ? Number(digits) : 0
  const couponOptions = coupons.filter((coupon) => coupon.validEnd >= TODAY)
  const stampOptions = stamps.filter((stamp) => stampCase(stamp) !== 'ended')
  const options = kind === 'coupon' ? couponOptions : stampOptions
  const selected = options.some((item) => item.id === targetId) ? targetId : ''

  return (
    <Modal
      title="예산 충전"
      description="집행할 쿠폰이나 스탬프를 고른 뒤 OK캐쉬백 포인트를 충전해요."
      onClose={closeCharge}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (amount > 0 && selected) charge(amount, { kind, id: selected })
        }}
      >
      <p className="modal-balance">
        보유 예산 <strong className="num">{formatPoint(balance)}</strong>
      </p>
      <p className="field-label">집행할 곳</p>
      <div className="segment" role="radiogroup" aria-label="집행할 곳">
        <button
          type="button"
          role="radio"
          aria-checked={kind === 'coupon'}
          className={kind === 'coupon' ? 'segment-btn on' : 'segment-btn'}
          onClick={() => {
            setKind('coupon')
            setTargetId('')
          }}
        >
          쿠폰
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={kind === 'stamp'}
          className={kind === 'stamp' ? 'segment-btn on' : 'segment-btn'}
          onClick={() => {
            setKind('stamp')
            setTargetId('')
          }}
        >
          스탬프
        </button>
      </div>
      <p className="field-label target-label">{kind === 'coupon' ? '적용할 쿠폰' : '적용할 스탬프'}</p>
      <div className="target-list" role="radiogroup" aria-label={kind === 'coupon' ? '적용할 쿠폰' : '적용할 스탬프'}>
        {options.length === 0 ? (
          <p className="field-hint">선택할 수 있는 {kind === 'coupon' ? '쿠폰' : '진행중·예정 스탬프'}이 없어요.</p>
        ) : (
          options.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={selected === item.id}
              className={selected === item.id ? 'target-item on' : 'target-item'}
              onClick={() => setTargetId(item.id)}
            >
              <span>{item.name}</span>
              <span className="target-budget">잔여 {formatPoint(Math.max(0, item.budget - item.spent))}</span>
            </button>
          ))
        )}
      </div>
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
      <div className="modal-actions">
        <Button variant="weak" onClick={closeCharge}>
          닫기
        </Button>
        <Button variant="primary" type="submit" disabled={amount <= 0 || !selected}>
          충전하기
        </Button>
      </div>
      </form>
    </Modal>
  )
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
