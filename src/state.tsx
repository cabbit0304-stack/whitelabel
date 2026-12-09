import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  buildLedger,
  seedCoupons,
  seedStamps,
  TODAY,
  type ChannelId,
  type Coupon,
  type Stamp,
} from './model'

export type View = 'home' | 'promote' | 'coupons' | 'coupon' | 'stamps' | 'stamp' | 'budget' | 'stats' | 'suggest'

const HASH: Record<View, string> = {
  home: '#/',
  promote: '#/promote',
  coupons: '#/coupons',
  coupon: '#/coupons/new',
  stamps: '#/stamps',
  stamp: '#/stamps/new',
  budget: '#/budget',
  stats: '#/stats',
  suggest: '#/suggest',
}

export type ChargeTarget = { kind: 'coupon' | 'stamp'; id: string }

function locationFromHash(): { view: View; editId: string | null } {
  const hash = window.location.hash || '#/'
  const stamp = hash.match(/^#\/stamps\/(.+)$/)
  if (stamp && stamp[1] !== 'new') return { view: 'stamp', editId: decodeURIComponent(stamp[1]) }
  const coupon = hash.match(/^#\/coupons\/(.+)$/)
  if (coupon && coupon[1] !== 'new') return { view: 'coupon', editId: decodeURIComponent(coupon[1]) }
  const found = (Object.entries(HASH) as [View, string][]).find(([, value]) => value === hash)
  return { view: found?.[0] ?? 'home', editId: null }
}

type Store = {
  view: View
  loggedIn: boolean
  balance: number
  coupons: Coupon[]
  stamps: Stamp[]
  ledger: ReturnType<typeof buildLedger>
  toast: string | null
  chargeOpen: boolean
  logoutOpen: boolean
  highlightId: string | null
  editId: string | null
  presetCoupon: Coupon | null
  presetStamp: Stamp | null
  navigate: (view: View, id?: string) => void
  editSuggestedCoupon: (coupon: Coupon) => void
  editSuggestedStamp: (stamp: Stamp) => void
  openCharge: () => void
  closeCharge: () => void
  charge: (amount: number, target: ChargeTarget) => void
  askLogout: () => void
  cancelLogout: () => void
  confirmLogout: () => void
  login: () => void
  createCoupon: (coupon: Coupon, stay?: boolean) => void
  updateCoupon: (coupon: Coupon) => void
  createStamp: (stamp: Stamp, stay?: boolean) => void
  updateStamp: (stamp: Stamp) => void
  stopStamp: (id: string) => void
  stopCoupon: (id: string) => void
  savePromotion: (
    target: { kind: 'coupon' | 'stamp'; id: string },
    channels: ChannelId[],
    exposeStart: string,
    exposeEnd: string,
  ) => void
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState(locationFromHash)
  const view = location.view
  const editId = location.editId
  const [presetCoupon, setPresetCoupon] = useState<Coupon | null>(null)
  const [presetStamp, setPresetStamp] = useState<Stamp | null>(null)
  const [loggedIn, setLoggedIn] = useState(true)
  const [balance, setBalance] = useState(2_480_000)
  const [coupons, setCoupons] = useState<Coupon[]>(seedCoupons)
  const [stamps, setStamps] = useState<Stamp[]>(seedStamps)
  const [toast, setToast] = useState<string | null>(null)
  const [chargeOpen, setChargeOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const ledger = useMemo(() => buildLedger(), [])
  const toastTimer = useRef<number | null>(null)
  const highlightTimer = useRef<number | null>(null)

  useEffect(() => {
    const onHash = () => setLocation(locationFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view, editId])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current)
    }
  }, [])

  function notify(message: string) {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }

  function navigate(next: View, id?: string) {
    setPresetCoupon(null)
    setPresetStamp(null)
    const hash = id
      ? `#/${next === 'stamp' ? 'stamps' : 'coupons'}/${encodeURIComponent(id)}`
      : HASH[next]
    if (window.location.hash !== hash) window.location.hash = hash
    else setLocation({ view: next, editId: id ?? null })
  }

  function openPreset(next: 'coupon' | 'stamp', coupon: Coupon | null, stamp: Stamp | null) {
    setPresetCoupon(coupon)
    setPresetStamp(stamp)
    const hash = HASH[next]
    if (window.location.hash !== hash) window.location.hash = hash
    else setLocation({ view: next, editId: null })
  }

  function charge(amount: number, target: ChargeTarget) {
    if (amount <= 0) return
    setBalance((current) => current + amount)
    if (target.kind === 'coupon') {
      setCoupons((current) =>
        current.map((coupon) =>
          coupon.id === target.id ? { ...coupon, budget: coupon.budget + amount } : coupon,
        ),
      )
    } else {
      setStamps((current) =>
        current.map((stamp) => (stamp.id === target.id ? { ...stamp, budget: stamp.budget + amount } : stamp)),
      )
    }
    setChargeOpen(false)
    notify(`${amount.toLocaleString('ko-KR')}P를 충전했어요.`)
  }

  const value: Store = {
    view,
    loggedIn,
    balance,
    coupons,
    stamps,
    ledger,
    toast,
    chargeOpen,
    logoutOpen,
    highlightId,
    editId,
    presetCoupon,
    presetStamp,
    navigate,
    editSuggestedCoupon: (coupon) => openPreset('coupon', coupon, null),
    editSuggestedStamp: (stamp) => openPreset('stamp', null, stamp),
    openCharge: () => setChargeOpen(true),
    closeCharge: () => setChargeOpen(false),
    charge,
    askLogout: () => setLogoutOpen(true),
    cancelLogout: () => setLogoutOpen(false),
    confirmLogout: () => {
      setLogoutOpen(false)
      setChargeOpen(false)
      setLoggedIn(false)
    },
    login: () => {
      setLoggedIn(true)
      navigate('home')
    },
    createCoupon: (coupon, stay) => {
      setCoupons((current) => [coupon, ...current])
      setHighlightId(coupon.id)
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current)
      highlightTimer.current = window.setTimeout(() => setHighlightId(null), 2400)
      notify(stay ? '쿠폰을 바로 적용했어요.' : '쿠폰을 만들었어요. 홍보하기에서 노출 채널을 정해 주세요.')
      if (!stay) navigate('coupons')
    },
    updateCoupon: (coupon) => {
      setCoupons((current) => current.map((item) => (item.id === coupon.id ? coupon : item)))
      setHighlightId(coupon.id)
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current)
      highlightTimer.current = window.setTimeout(() => setHighlightId(null), 2400)
      notify('쿠폰을 수정했어요.')
      navigate('coupons')
    },
    createStamp: (stamp, stay) => {
      setStamps((current) => [stamp, ...current])
      setHighlightId(stamp.id)
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current)
      highlightTimer.current = window.setTimeout(() => setHighlightId(null), 2400)
      notify(stay ? '스탬프를 바로 적용했어요.' : '스탬프를 만들었어요. 진행 기간이 시작되면 혜택 현황에 나타나요.')
      if (!stay) navigate('stamps')
    },
    updateStamp: (stamp) => {
      setStamps((current) => current.map((item) => (item.id === stamp.id ? stamp : item)))
      setHighlightId(stamp.id)
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current)
      highlightTimer.current = window.setTimeout(() => setHighlightId(null), 2400)
      notify('스탬프를 수정했어요.')
      navigate('stamps')
    },
    stopStamp: (id) => {
      setStamps((current) =>
        current.map((stamp) => {
          if (stamp.id !== id) return stamp
          const endDate = stamp.endDate < TODAY ? stamp.endDate : TODAY
          return {
            ...stamp,
            stopped: true,
            endDate,
            exposeStart: stamp.exposeStart && stamp.exposeStart > endDate ? endDate : stamp.exposeStart,
            exposeEnd: stamp.exposeEnd && stamp.exposeEnd > endDate ? endDate : stamp.exposeEnd,
          }
        }),
      )
      notify('스탬프를 중지했어요.')
      navigate('stamps')
    },
    stopCoupon: (id) => {
      setCoupons((current) =>
        current.map((coupon) => {
          if (coupon.id !== id) return coupon
          const validEnd = coupon.validEnd < TODAY ? coupon.validEnd : TODAY
          return {
            ...coupon,
            stopped: true,
            validEnd,
            exposeStart: coupon.exposeStart && coupon.exposeStart > validEnd ? validEnd : coupon.exposeStart,
            exposeEnd: coupon.exposeEnd && coupon.exposeEnd > validEnd ? validEnd : coupon.exposeEnd,
          }
        }),
      )
      notify('쿠폰을 중지했어요.')
      navigate('coupons')
    },
    savePromotion: (target, channels, exposeStart, exposeEnd) => {
      if (target.kind === 'coupon') {
        setCoupons((current) =>
          current.map((coupon) =>
            coupon.id === target.id ? { ...coupon, channels, exposeStart, exposeEnd } : coupon,
          ),
        )
      } else {
        setStamps((current) =>
          current.map((stamp) =>
            stamp.id === target.id ? { ...stamp, channels, exposeStart, exposeEnd } : stamp,
          ),
        )
      }
      notify('노출 설정을 저장했어요.')
    },
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('StoreProvider가 필요해요.')
  return store
}
