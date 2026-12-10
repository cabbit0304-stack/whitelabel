import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { CHANNELS, statusLabel, type BenefitStatus, type ChannelId, type StampMark } from './model'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'weak' | 'danger' | 'text'
  size?: 'medium' | 'large'
}

export function Button({
  variant = 'primary',
  size = 'medium',
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={['btn', `btn-${variant}`, `btn-${size}`, className].filter(Boolean).join(' ')}
      {...rest}
    />
  )
}

const STATUS_TONE: Record<BenefitStatus, 'green' | 'blue' | 'grey'> = {
  live: 'green',
  scheduled: 'blue',
  ended: 'grey',
  hidden: 'grey',
}

export function StatusBadge({ status }: { status: BenefitStatus }) {
  return <span className={`badge badge-${STATUS_TONE[status]}`}>{statusLabel(status)}</span>
}

export function ChannelChips({ channels }: { channels: ChannelId[] }) {
  if (channels.length === 0) return <span className="muted">채널을 아직 고르지 않았어요</span>
  return (
    <div className="chips">
      {channels.map((id) => (
        <span key={id} className="chip" data-channel={id}>
          {CHANNELS.find((channel) => channel.id === id)?.name ?? id}
        </span>
      ))}
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  label: string
}) {
  return (
    <div className="segment" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          className={value === option.value ? 'segment-btn on' : 'segment-btn'}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function NumberField({
  id,
  digits,
  onDigits,
  suffix,
  formatted = false,
  placeholder,
  invalid = false,
  label,
}: {
  id: string
  digits: string
  onDigits: (value: string) => void
  suffix?: string
  formatted?: boolean
  placeholder?: string
  invalid?: boolean
  label: string
}) {
  const shown = digits === '' ? '' : formatted ? Number(digits).toLocaleString('ko-KR') : digits
  return (
    <div className={invalid ? 'control-wrap invalid' : 'control-wrap'}>
      <input
        id={id}
        className="control"
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        placeholder={placeholder}
        value={shown}
        onChange={(event) => onDigits(event.target.value.replace(/[^\d]/g, ''))}
      />
      {suffix ? <span className="suffix">{suffix}</span> : null}
    </div>
  )
}

export function Modal({
  title,
  description,
  onClose,
  children,
  wide = false,
  roomy = false,
}: {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
  roomy?: boolean
}) {
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div className="modal-root" onMouseDown={onClose}>
      <div
        className={roomy ? 'modal roomy' : wide ? 'modal wide' : 'modal'}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 id="modal-title" className="modal-title">
          {title}
        </h2>
        {description ? <p className="modal-desc">{description}</p> : null}
        {children}
      </div>
    </div>
  )
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="toast" role="status" aria-live="polite">
      {message}
    </div>
  )
}

export function IconHome() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5.2v-6.2H10.2V21H5a1 1 0 0 1-1-1v-9.5Z" />
    </svg>
  )
}

export function IconMegaphone() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10.2v3.6a1 1 0 0 0 1 1h2.1l1.4 4.1a1 1 0 0 0 1 .7h.8a1 1 0 0 0 1-.7l.5-1.6 7.7 2.2a.8.8 0 0 0 1-.8V5.3a.8.8 0 0 0-1.1-.7L10.8 7.2H5a1 1 0 0 0-1 1v2Z" />
    </svg>
  )
}

export function IconChart() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19.2V5.5M5 19.2h14.2M9 16.2v-4.2M13 16.2V8.2M17 16.2v-6.4" />
    </svg>
  )
}

export function IconCoupon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 8.2A2.2 2.2 0 0 1 6.7 6h10.6A2.2 2.2 0 0 1 19.5 8.2V10a1.5 1.5 0 0 0 0 3v2.8a2.2 2.2 0 0 1-2.2 2.2H6.7a2.2 2.2 0 0 1-2.2-2.2V13a1.5 1.5 0 0 0 0-3V8.2Z" />
      <path d="M9.2 6.4v11.2" />
    </svg>
  )
}

export function IconStamp() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="10.5" r="5" />
      <path d="M8.4 14.6 7.2 19.5h9.6l-1.2-4.9" />
    </svg>
  )
}

export function StampGlyph({ mark }: { mark: StampMark }) {
  if (mark === 'star') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m12 3.2 2.2 4.8 5.2.6-3.9 3.5 1.1 5.2L12 14.8 7.4 17.3l1.1-5.2L4.6 8.6l5.2-.6L12 3.2Z" fill="currentColor" />
      </svg>
    )
  }
  if (mark === 'heart') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 19.2s-6.4-3.9-6.4-8.2A3.5 3.5 0 0 1 12 8.4a3.5 3.5 0 0 1 6.4 2.6c0 4.3-6.4 8.2-6.4 8.2Z" fill="currentColor" />
      </svg>
    )
  }
  if (mark === 'gift') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 11h14v8.2H5V11Zm0-3.2h14V11H5V7.8ZM12 7.8v11.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 7.8c-1.2-2.2-4.2-2.2-4.2 0 0 1.2 4.2 0 4.2 0Zm0 0c1.2-2.2 4.2-2.2 4.2 0 0 1.2-4.2 0-4.2 0Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    )
  }
  if (mark === 'check') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 12.4 10.2 16.6 18 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 9.2h8v8.2a4 4 0 0 1-8 0V9.2Z" fill="currentColor" />
      <path d="M9 7.2h6M10.2 5.2h3.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function StampSheet({
  color,
  mark,
  count,
  filled = 0,
}: {
  color: string
  mark: StampMark
  count: number
  filled?: number
}) {
  const total = Math.max(0, Math.min(count, 20))
  return (
    <div className="stamp-sheet" aria-hidden="true">
      {Array.from({ length: total }, (_, index) => {
        const on = index < filled
        return (
          <span
            key={index}
            className={on ? 'stamp-slot on' : 'stamp-slot'}
            style={on ? { background: color, borderColor: color } : { color, borderColor: color }}
          >
            {on ? <StampGlyph mark={mark} /> : <span className="stamp-num">{index + 1}</span>}
          </span>
        )
      })}
    </div>
  )
}

export function IconPoint() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="7.2" />
      <path d="M10.2 8.6h3.2a2.1 2.1 0 0 1 0 4.2H10.2V8.6Zm0 4.2h3.6" />
    </svg>
  )
}

export function IconGuide() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.5 14.2 8.8 19.8 9.2 15.5 13l1.4 5.5L12 15.8 7.1 18.5 8.5 13 4.2 9.2 9.8 8.8 12 3.5Z" />
    </svg>
  )
}

export function IconWallet() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 7.2A2.2 2.2 0 0 1 6.7 5h10.6A2.2 2.2 0 0 1 19.5 7.2V8H6.8a2.3 2.3 0 0 1-2.3-2.3V7.2Z" />
      <path d="M4.5 9.2h13.2A2.3 2.3 0 0 1 20 11.5v6.3A2.2 2.2 0 0 1 17.8 20H6.7a2.2 2.2 0 0 1-2.2-2.2V9.2Z" />
      <path d="M15.2 14.6h2.3" />
    </svg>
  )
}
