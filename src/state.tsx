import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  addDays,
  buildLedger,
  seedCoupons,
  seedPoints,
  seedStamps,
  TODAY,
  type ChannelId,
  type Coupon,
  type GuideFlow,
  type PointReward,
  type Stamp,
} from './model'

export type View =
  | 'home'
  | 'promote'
  | 'coupons'
  | 'coupon'
  | 'points'
  | 'point'
  | 'stamps'
  | 'stamp'
  | 'budget'
  | 'stats'
  | 'suggest'

const HASH: Record<View, string> = {
  home: '#/',
  promote: '#/promote',
  coupons: '#/coupons',
  coupon: '#/coupons/new',
  points: '#/points',
  point: '#/points/new',
  stamps: '#/stamps',
  stamp: '#/stamps/new',
  budget: '#/budget',
  stats: '#/stats',
  suggest: '#/suggest',
}

const GUIDE_SEEN = 'wl-guide-seen'

export function emptyGuide(): GuideFlow {
  return { step: 'charge', charged: 0, goal: null, plan: null, applied: { coupon: false, stamp: false, point: false } }
}

export type BenefitKind = 'coupon' | 'stamp' | 'point'

export type ChargeTarget =
  | { kind: BenefitKind; id: string }
  | { kind: 'promote'; benefit: BenefitKind; id: string; channels: ChannelId[] }
  | { kind: 'balance' }

function locationFromHash(): { view: View; editId: string | null } {
  const hash = window.location.hash || '#/'
  const point = hash.match(/^#\/points\/(.+)$/)
  if (point && point[1] !== 'new') return { view: 'point', editId: decodeURIComponent(point[1]) }
  const stamp = hash.match(/^#\/stamps\/(.+)$/)
  if (stamp && stamp[1] !== 'new') return { view: 'stamp', editId: decodeURIComponent(stamp[1]) }
  const coupon = hash.match(/^#\/coupons\/(.+)$/)
  if (coupon && coupon[1] !== 'new') return { view: 'coupon', editId: decodeURIComponent(coupon[1]) }
  const found = (Object.entries(HASH) as [View, string][]).find(([, value]) => value === hash)
  return { view: found?.[0] ?? 'home', editId: null }
}

function routeHash(next: View, id?: string) {
  if (!id) return HASH[next]
  if (next === 'stamp') return `#/stamps/${encodeURIComponent(id)}`
  if (next === 'point') return `#/points/${encodeURIComponent(id)}`
  if (next === 'coupon') return `#/coupons/${encodeURIComponent(id)}`
  return HASH[next]
}

type Store = {
  view: View
  loggedIn: boolean
  balance: number
  coupons: Coupon[]
  stamps: Stamp[]
  points: PointReward[]
  ledger: ReturnType<typeof buildLedger>
  toast: string | null
  chargeOpen: boolean
  logoutOpen: boolean
  highlightId: string | null
  editId: string | null
  presetCoupon: Coupon | null
  presetStamp: Stamp | null
  presetPoint: PointReward | null
  presetOrigin: 'suggest' | 'guide' | null
  guideFlow: GuideFlow
  guideOpen: boolean
  navigate: (view: View, id?: string) => void
  openGuide: () => void
  closeGuide: () => void
  resumeGuide: () => void
  patchGuide: (patch: Partial<GuideFlow>) => void
  editSuggestedCoupon: (coupon: Coupon, origin?: 'suggest' | 'guide') => void
  editSuggestedStamp: (stamp: Stamp, origin?: 'suggest' | 'guide') => void
  editSuggestedPoint: (point: PointReward, origin?: 'suggest' | 'guide') => void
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
  createPoint: (point: PointReward, stay?: boolean) => void
  updatePoint: (point: PointReward) => void
  stopPoint: (id: string) => void
  stopStamp: (id: string) => void
  stopCoupon: (id: string) => void
  stopPromotion: (target: { kind: BenefitKind; id: string }) => void
  savePromotion: (
    target: { kind: BenefitKind; id: string },
    channels: ChannelId[],
    exposeStart: string,
    exposeEnd: string,
    cost: number,
  ) => boolean
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState(locationFromHash)
  const view = location.view
  const editId = location.editId
  const [presetCoupon, setPresetCoupon] = useState<Coupon | null>(null)
  const [presetStamp, setPresetStamp] = useState<Stamp | null>(null)
  const [presetPoint, setPresetPoint] = useState<PointReward | null>(null)
  const [presetOrigin, setPresetOrigin] = useState<'suggest' | 'guide' | null>(null)
  const [guideFlow, setGuideFlow] = useState<GuideFlow>(emptyGuide)
  const [guideOpen, setGuideOpen] = useState(false)
  const [guideHost, setGuideHost] = useState<View>('home')
  const [loggedIn, setLoggedIn] = useState(true)
  const [balance, setBalance] = useState(2_480_000)
  const [coupons, setCoupons] = useState<Coupon[]>(seedCoupons)
  const [stamps, setStamps] = useState<Stamp[]>(seedStamps)
  const [points, setPoints] = useState<PointReward[]>(seedPoints)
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
    if (!loggedIn || sessionStorage.getItem(GUIDE_SEEN) === '1') return
    sessionStorage.setItem(GUIDE_SEEN, '1')
    setGuideFlow(emptyGuide())
    setGuideOpen(true)
  }, [loggedIn])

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
    setGuideOpen(false)
    setPresetCoupon(null)
    setPresetStamp(null)
    setPresetPoint(null)
    setPresetOrigin(null)
    const hash = routeHash(next, id)
    if (window.location.hash !== hash) window.location.hash = hash
    else setLocation({ view: next, editId: id ?? null })
  }

  function openPreset(
    next: 'coupon' | 'stamp' | 'point',
    coupon: Coupon | null,
    stamp: Stamp | null,
    point: PointReward | null,
    origin: 'suggest' | 'guide',
  ) {
    setPresetCoupon(coupon)
    setPresetStamp(stamp)
    setPresetPoint(point)
    setPresetOrigin(origin)
    if (origin === 'guide') {
      setGuideHost(view)
      setGuideOpen(false)
    }
    const hash = HASH[next]
    if (window.location.hash !== hash) window.location.hash = hash
    else setLocation({ view: next, editId: null })
  }

  function addBudget<T extends { id: string; budget: number; channels?: ChannelId[] }>(
    items: T[],
    id: string,
    amount: number,
    channels?: ChannelId[],
  ) {
    return items.map((item) => {
      if (item.id !== id) return item
      const nextChannels = channels
        ? [...item.channels ?? [], ...channels.filter((channel) => !(item.channels ?? []).includes(channel))]
        : item.channels
      return { ...item, budget: item.budget + amount, ...(nextChannels ? { channels: nextChannels } : {}) }
    })
  }

  function charge(amount: number, target: ChargeTarget) {
    if (amount <= 0) return
    setBalance((current) => current + amount)
    if (target.kind === 'coupon') {
      setCoupons((current) => addBudget(current, target.id, amount))
    } else if (target.kind === 'stamp') {
      setStamps((current) => addBudget(current, target.id, amount))
    } else if (target.kind === 'point') {
      setPoints((current) => addBudget(current, target.id, amount))
    } else if (target.kind === 'promote') {
      if (target.benefit === 'coupon') setCoupons((current) => addBudget(current, target.id, amount, target.channels))
      if (target.benefit === 'stamp') setStamps((current) => addBudget(current, target.id, amount, target.channels))
      if (target.benefit === 'point') setPoints((current) => addBudget(current, target.id, amount, target.channels))
    }
    setChargeOpen(false)
    notify(
      target.kind === 'balance'
        ? `보유 예산에 ${amount.toLocaleString('ko-KR')}P를 충전했어요.`
        : `${amount.toLocaleString('ko-KR')}P를 충전했어요.`,
    )
  }

  const value: Store = {
    view,
    loggedIn,
    balance,
    coupons,
    stamps,
    points,
    ledger,
    toast,
    chargeOpen,
    logoutOpen,
    highlightId,
    editId,
    presetCoupon,
    presetStamp,
    presetPoint,
    presetOrigin,
    guideFlow,
    guideOpen,
    navigate,
    openGuide: () => {
      setGuideFlow(emptyGuide())
      setGuideOpen(true)
    },
    closeGuide: () => setGuideOpen(false),
    resumeGuide: () => {
      setPresetCoupon(null)
      setPresetStamp(null)
      setPresetPoint(null)
      setPresetOrigin(null)
      setGuideOpen(true)
      const hash = routeHash(guideHost)
      if (window.location.hash !== hash) window.location.hash = hash
      else setLocation({ view: guideHost, editId: null })
    },
    patchGuide: (patch) => setGuideFlow((current) => ({ ...current, ...patch })),
    editSuggestedCoupon: (coupon, origin = 'suggest') => openPreset('coupon', coupon, null, null, origin),
    editSuggestedStamp: (stamp, origin = 'suggest') => openPreset('stamp', null, stamp, null, origin),
    editSuggestedPoint: (point, origin = 'guide') => openPreset('point', null, null, point, origin),
    openCharge: () => setChargeOpen(true),
    closeCharge: () => setChargeOpen(false),
    charge,
    askLogout: () => setLogoutOpen(true),
    cancelLogout: () => setLogoutOpen(false),
    confirmLogout: () => {
      setLogoutOpen(false)
      setChargeOpen(false)
      setGuideOpen(false)
      setLoggedIn(false)
    },
    login: () => {
      setLoggedIn(true)
      const first = sessionStorage.getItem(GUIDE_SEEN) !== '1'
      if (first) {
        sessionStorage.setItem(GUIDE_SEEN, '1')
        setGuideFlow(emptyGuide())
      }
      setPresetCoupon(null)
      setPresetStamp(null)
      setPresetPoint(null)
      setPresetOrigin(null)
      setGuideOpen(first)
      const hash = HASH.home
      if (window.location.hash !== hash) window.location.hash = hash
      else setLocation({ view: 'home', editId: null })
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
    createPoint: (point, stay) => {
      setPoints((current) => [point, ...current])
      setHighlightId(point.id)
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current)
      highlightTimer.current = window.setTimeout(() => setHighlightId(null), 2400)
      notify(stay ? '포인트 리워드를 바로 적용했어요.' : '포인트 리워드를 만들었어요. 홍보하기에서 노출 채널을 정해 주세요.')
      if (!stay) navigate('points')
    },
    updatePoint: (point) => {
      setPoints((current) => current.map((item) => (item.id === point.id ? point : item)))
      setHighlightId(point.id)
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current)
      highlightTimer.current = window.setTimeout(() => setHighlightId(null), 2400)
      notify('포인트 리워드를 수정했어요.')
      navigate('points')
    },
    stopPoint: (id) => {
      setPoints((current) =>
        current.map((point) => {
          if (point.id !== id) return point
          const validEnd = point.validEnd < TODAY ? point.validEnd : TODAY
          return {
            ...point,
            stopped: true,
            validEnd,
            exposeStart: point.exposeStart && point.exposeStart > validEnd ? validEnd : point.exposeStart,
            exposeEnd: point.exposeEnd && point.exposeEnd > validEnd ? validEnd : point.exposeEnd,
          }
        }),
      )
      notify('포인트 리워드를 중지했어요.')
      navigate('points')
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
    stopPromotion: (target) => {
      const endDay = addDays(TODAY, -1)
      const patchOf = (start: string, end: string) => {
        const exposeEnd = end && end < endDay ? end : endDay
        const exposeStart = start && start > exposeEnd ? exposeEnd : start
        return { exposeStart, exposeEnd }
      }
      if (target.kind === 'coupon') {
        setCoupons((current) =>
          current.map((coupon) =>
            coupon.id === target.id ? { ...coupon, ...patchOf(coupon.exposeStart, coupon.exposeEnd) } : coupon,
          ),
        )
      } else if (target.kind === 'stamp') {
        setStamps((current) =>
          current.map((stamp) =>
            stamp.id === target.id ? { ...stamp, ...patchOf(stamp.exposeStart, stamp.exposeEnd) } : stamp,
          ),
        )
      } else {
        setPoints((current) =>
          current.map((point) =>
            point.id === target.id ? { ...point, ...patchOf(point.exposeStart, point.exposeEnd) } : point,
          ),
        )
      }
      notify('홍보를 중지했어요.')
    },
    savePromotion: (target, channels, exposeStart, exposeEnd, cost) => {
      if (cost > balance) {
        notify('보유 예산이 홍보 비용보다 적어요.')
        return false
      }
      if (cost > 0) setBalance((current) => current - cost)
      const patch = { channels, exposeStart, exposeEnd }
      if (target.kind === 'coupon') {
        setCoupons((current) => current.map((coupon) => (coupon.id === target.id ? { ...coupon, ...patch } : coupon)))
      } else if (target.kind === 'stamp') {
        setStamps((current) => current.map((stamp) => (stamp.id === target.id ? { ...stamp, ...patch } : stamp)))
      } else {
        setPoints((current) => current.map((point) => (point.id === target.id ? { ...point, ...patch } : point)))
      }
      notify(cost > 0 ? '홍보를 진행했어요.' : '노출 설정을 저장했어요.')
      return true
    },
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('StoreProvider가 필요해요.')
  return store
}
