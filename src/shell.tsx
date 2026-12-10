import type { ReactNode } from 'react'
import type { View } from './state'
import { IconChart, IconCoupon, IconGuide, IconHome, IconMegaphone, IconPoint, IconStamp, IconWallet } from './ui'

const MENUS: { id: View; label: string; icon: ReactNode }[] = [
  { id: 'home', label: '홈', icon: <IconHome /> },
  { id: 'promote', label: '홍보하기', icon: <IconMegaphone /> },
  { id: 'coupons', label: '쿠폰 관리', icon: <IconCoupon /> },
  { id: 'points', label: '포인트 관리', icon: <IconPoint /> },
  { id: 'stamps', label: '스탬프 관리', icon: <IconStamp /> },
  { id: 'budget', label: '예산 관리', icon: <IconWallet /> },
  { id: 'stats', label: '통계', icon: <IconChart /> },
]

export function Shell({
  view,
  guideOpen,
  onNavigate,
  onLogout,
  onOpenGuide,
  children,
}: {
  view: View
  guideOpen: boolean
  onNavigate: (view: View) => void
  onLogout: () => void
  onOpenGuide: () => void
  children: ReactNode
}) {
  const section =
    view === 'coupon' ? 'coupons' : view === 'point' ? 'points' : view === 'stamp' ? 'stamps' : view === 'suggest' ? 'home' : view

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <span className="brand-name">WHITE LABEL</span>
        </div>
        <div className="header-tools">
          <button type="button" className={guideOpen ? 'guide-btn on' : 'guide-btn'} onClick={onOpenGuide}>
            <IconGuide />
            QUICK GUIDE
          </button>
          <div className="session" aria-label="로그인 정보">
          <span className="role">마케터</span>
          <span className="who">이엘리 님</span>
          <span className="session-divider" aria-hidden="true" />
          <button type="button" className="logout-btn" onClick={onLogout}>
            로그아웃
          </button>
          </div>
        </div>
      </header>
      <div className="shell">
        <nav className="lnb" aria-label="주요 메뉴">
          {MENUS.map((menu) => {
            const active = section === menu.id
            return (
              <button
                key={menu.id}
                type="button"
                className={active ? 'lnb-item active' : 'lnb-item'}
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(menu.id)}
              >
                <span className="lnb-icon">{menu.icon}</span>
                {menu.label}
              </button>
            )
          })}
        </nav>
        <main className="main">{children}</main>
      </div>
    </div>
  )
}

export function PageHead({
  title,
  description,
  back,
  aside,
}: {
  title: string
  description?: string
  back?: { label: string; onClick: () => void }
  aside?: ReactNode
}) {
  return (
    <header className="page-head">
      <div>
        {back ? (
          <button type="button" className="back-link" onClick={back.onClick}>
            〈 {back.label}
          </button>
        ) : null}
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {aside}
    </header>
  )
}

export function BudgetCard({ onCharge, balance }: { onCharge: () => void; balance: number }) {
  return (
    <section className="budget card" aria-label="보유 예산">
      <div className="budget-main">
        <p className="budget-label">보유 예산</p>
        <p className="budget-value num">
          {balance.toLocaleString('ko-KR')}
          <span className="budget-unit">P</span>
        </p>
        <p className="budget-hint">OK캐쉬백 포인트 · 충전한 포인트로 혜택 예산을 배분해요</p>
      </div>
      <button type="button" className="btn btn-primary btn-medium" onClick={onCharge}>
        충전하기
      </button>
    </section>
  )
}
