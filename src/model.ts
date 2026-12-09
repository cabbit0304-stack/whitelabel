export type ChannelId = 'okcashbag' | 'tmembership'

export type Channel = {
  id: ChannelId
  name: string
}

/** 제휴 채널. 늘어나면 이 목록만 추가해도 홍보·통계에 같이 반영돼요. */
export const CHANNELS: Channel[] = [
  { id: 'okcashbag', name: 'OK캐쉬백' },
  { id: 'tmembership', name: 'T멤버십' },
]

export const STORES = ['강남점', '홍대점', '잠실점', '신촌점', '판교점', '광화문점', '부산서면점', '제주점']

export const COUPON_COLORS = [
  { id: 'blue', name: '블루', hex: '#3182F6' },
  { id: 'red', name: '레드', hex: '#F04452' },
  { id: 'orange', name: '오렌지', hex: '#FE9800' },
  { id: 'green', name: '그린', hex: '#03B26C' },
  { id: 'purple', name: '퍼플', hex: '#A234C7' },
] as const

export type ColorId = (typeof COUPON_COLORS)[number]['id']

export const TODAY = '2026-12-09'

export type BenefitStatus = 'live' | 'scheduled' | 'ended' | 'hidden'

export type Share = { sk: number; hq: number; franchise: number }

export type Coupon = {
  id: string
  name: string
  validStart: string
  validEnd: string
  exposeStart: string
  exposeEnd: string
  timeStart: string
  timeEnd: string
  menuScope: 'all' | 'specific'
  product: string
  storeScope: 'all' | 'exclude'
  excludedStores: string[]
  discountType: 'amount' | 'percent'
  discountValue: number
  colorId: ColorId
  share: Share
  channels: ChannelId[]
  weight: number
  useRate: number
  budget: number
  spent: number
  stopped: boolean
}

export type StampMark = 'cup' | 'star' | 'heart' | 'gift' | 'check'

export const STAMP_MARKS: { id: StampMark; name: string }[] = [
  { id: 'cup', name: '컵' },
  { id: 'star', name: '별' },
  { id: 'heart', name: '하트' },
  { id: 'gift', name: '선물' },
  { id: 'check', name: '체크' },
]

export type RewardSetting = {
  kind: 'point' | 'coupon'
  points: number
  couponId: string
}

export type Stamp = {
  id: string
  name: string
  startDate: string
  endDate: string
  exposeStart: string
  exposeEnd: string
  storeScope: 'all' | 'exclude'
  excludedStores: string[]
  colorId: ColorId
  markId: StampMark
  stampCount: number
  earnType: 'count' | 'amount'
  earnEvery: number
  earnAmount: number
  perStamp: RewardSetting
  complete: RewardSetting
  channels: ChannelId[]
  weight: number
  useRate: number
  budget: number
  spent: number
  stopped: boolean
}

export type BenefitCase = 'running' | 'upcoming' | 'ended'

export type LedgerRow = { date: string; coupon: number; stamp: number }

export type PeriodKey = 'today' | '7d' | 'month' | '30d'

export type Perf = { exposure: number; issued: number; used: number }

const WEEK = ['일', '월', '화', '수', '목', '금', '토']

export function addDays(iso: string, days: number) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(dt.getUTCDate()).padStart(2, '0')
  return `${dt.getUTCFullYear()}-${mm}-${dd}`
}

export function eachDate(start: string, end: string) {
  if (!start || !end || start > end) return []
  const out: string[] = []
  let cur = start
  while (cur <= end && out.length < 400) {
    out.push(cur)
    cur = addDays(cur, 1)
  }
  return out
}

export function utcDow(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

export function formatCount(n: number) {
  return Math.round(n).toLocaleString('ko-KR')
}

export function formatPoint(n: number) {
  return `${formatCount(n)}P`
}

export function formatDate(iso: string) {
  if (!iso) return '-'
  const [y, m, d] = iso.split('-')
  return `${y}.${m}.${d}`
}

export function formatDateWithDow(iso: string) {
  return `${formatDate(iso)} (${WEEK[utcDow(iso)]})`
}

export function formatRange(start: string, end: string) {
  if (!start || !end) return '기간 미설정'
  const [ys, ms, ds] = start.split('-')
  const [ye, me, de] = end.split('-')
  if (ys === ye) return `${ys}.${ms}.${ds} – ${me}.${de}`
  return `${formatDate(start)} – ${formatDate(end)}`
}

export function exposureStatus(start: string, end: string, channels: ChannelId[]): BenefitStatus {
  if (channels.length === 0 || !start || !end) return 'hidden'
  if (TODAY < start) return 'scheduled'
  if (TODAY > end) return 'ended'
  return 'live'
}

export function statusLabel(status: BenefitStatus) {
  if (status === 'live') return '노출중'
  if (status === 'scheduled') return '노출 예정'
  if (status === 'ended') return '노출 종료'
  return '미노출'
}

export function discountLabel(type: 'amount' | 'percent', value: number) {
  if (type === 'percent') return `비율 · ${value}%`
  return `금액 · ${formatCount(value)}원`
}

export function productLabel(menuScope: 'all' | 'specific', product: string) {
  return menuScope === 'all' ? '전 메뉴' : product || '특정 메뉴'
}

export function storeLabel(storeScope: 'all' | 'exclude', excludedStores: string[]) {
  if (storeScope === 'all' || excludedStores.length === 0) return '전체 매장'
  return `전체 매장 · ${excludedStores.join(', ')} 제외`
}

export function timeLabel(start: string, end: string) {
  if (!start || !end) return '시간 미설정'
  if (start === '00:00' && end === '23:59') return '상시'
  return `${start} – ${end}`
}

export function remainingBudget(budget: number, spent: number) {
  return Math.max(0, budget - spent)
}

export function couponCase(coupon: Coupon): BenefitCase {
  if (coupon.stopped || (coupon.validEnd && TODAY > coupon.validEnd)) return 'ended'
  const exposed = exposureStatus(coupon.exposeStart, coupon.exposeEnd, coupon.channels)
  if (exposed === 'live' && coupon.validStart <= TODAY && TODAY <= coupon.validEnd) return 'running'
  return 'upcoming'
}

export function stampCase(stamp: Stamp): BenefitCase {
  if (stamp.stopped || (stamp.endDate && TODAY > stamp.endDate)) return 'ended'
  if (stamp.startDate > TODAY) return 'upcoming'
  return 'running'
}

export function periodsOverlap(start: string, end: string, otherStart: string, otherEnd: string) {
  if (!start || !end || !otherStart || !otherEnd) return false
  return start <= otherEnd && otherStart <= end
}

export function blockingStamp(stamps: Stamp[], start: string, end: string, ignoreId?: string) {
  return stamps.find(
    (stamp) =>
      stamp.id !== ignoreId && stampCase(stamp) !== 'ended' && periodsOverlap(start, end, stamp.startDate, stamp.endDate),
  )
}

export function earnLabel(stamp: Pick<Stamp, 'earnType' | 'earnEvery' | 'earnAmount'>) {
  if (stamp.earnType === 'amount') return `${formatCount(stamp.earnAmount)}원 이상 결제 시 1개`
  const every = stamp.earnEvery || 1
  return every <= 1 ? '주문 1건마다 1개' : `주문 ${every}건마다 1개`
}

export function rewardText(reward: RewardSetting, coupons: Coupon[]) {
  if (reward.kind === 'point') return `${formatCount(reward.points)}P`
  return coupons.find((coupon) => coupon.id === reward.couponId)?.name ?? '쿠폰 미지정'
}

export function colorOf(id: ColorId) {
  return COUPON_COLORS.find((color) => color.id === id) ?? COUPON_COLORS[0]
}

export function channelName(id: ChannelId) {
  return CHANNELS.find((channel) => channel.id === id)?.name ?? id
}

export function periodRange(key: PeriodKey) {
  if (key === 'today') return { start: TODAY, end: TODAY, label: '오늘' }
  if (key === '7d') return { start: addDays(TODAY, -6), end: TODAY, label: '최근 7일' }
  if (key === 'month') return { start: '2026-12-01', end: TODAY, label: '이번 달' }
  return { start: addDays(TODAY, -29), end: TODAY, label: '최근 30일' }
}

export const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: 'today', label: '오늘' },
  { key: '7d', label: '최근 7일' },
  { key: 'month', label: '이번 달' },
  { key: '30d', label: '최근 30일' },
]

function dailyIssued(id: string, weight: number, date: string) {
  if (weight <= 0) return 0
  const day = Number(date.slice(-2))
  const salt = id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)
  const weekend = utcDow(date) === 0 || utcDow(date) === 6 ? 1.16 : 1
  const wave = 0.9 + ((day + salt) % 7) * 0.028
  return Math.round(weight * weekend * wave)
}

export function emptyPerf(): Perf {
  return { exposure: 0, issued: 0, used: 0 }
}

export function addPerf(a: Perf, b: Perf): Perf {
  return {
    exposure: a.exposure + b.exposure,
    issued: a.issued + b.issued,
    used: a.used + b.used,
  }
}

export function performanceOf(
  id: string,
  weight: number,
  useRate: number,
  activeStart: string,
  activeEnd: string,
  rangeStart: string,
  rangeEnd: string,
): Perf {
  if (!activeStart || !activeEnd || weight <= 0) return emptyPerf()
  const cappedEnd = activeEnd < TODAY ? activeEnd : TODAY
  const from = activeStart > rangeStart ? activeStart : rangeStart
  const to = cappedEnd < rangeEnd ? cappedEnd : rangeEnd
  let issued = 0
  for (const date of eachDate(from, to)) issued += dailyIssued(id, weight, date)
  return { exposure: issued * 8, issued, used: Math.round(issued * useRate) }
}

export function splitPerf(perf: Perf, channels: ChannelId[]) {
  const map = new Map<ChannelId, Perf>()
  for (const channel of CHANNELS) map.set(channel.id, emptyPerf())
  if (channels.length === 0 || perf.issued === 0) return map
  for (const key of ['exposure', 'issued', 'used'] as const) {
    const base = Math.floor(perf[key] / channels.length)
    let rest = perf[key] - base * channels.length
    for (const channel of channels) {
      const current = map.get(channel)!
      current[key] = base + (rest > 0 ? 1 : 0)
      if (rest > 0) rest -= 1
    }
  }
  return map
}

export function buildLedger(): LedgerRow[] {
  return eachDate(addDays(TODAY, -29), TODAY).map((date) => {
    const day = Number(date.slice(-2))
    const weekend = utcDow(date) === 0 || utcDow(date) === 6
    if (date === TODAY) return { date, coupon: 96000, stamp: 14000 }
    return {
      date,
      coupon: (weekend ? 248000 : 172000) + (day % 5) * 14000,
      stamp: (weekend ? 42000 : 22000) + (day % 4) * 3000,
    }
  })
}

export function seedCoupons(): Coupon[] {
  return [
    {
      id: 'c-americano',
      name: '아메리카노 1,000원 할인',
      validStart: '2026-12-01',
      validEnd: '2026-12-31',
      exposeStart: '2026-12-01',
      exposeEnd: '2026-12-31',
      menuScope: 'specific',
      product: '아메리카노',
      storeScope: 'all',
      excludedStores: [],
      discountType: 'amount',
      discountValue: 1000,
      colorId: 'blue',
      share: { sk: 300, hq: 400, franchise: 300 },
      channels: ['okcashbag', 'tmembership'],
      weight: 210,
      useRate: 0.4,
      budget: 800_000,
      spent: 486_000,
      stopped: false,
      timeStart: '09:00',
      timeEnd: '21:00',
    },
    {
      id: 'c-weekend',
      name: '주말 전 메뉴 15% 할인',
      validStart: '2026-12-06',
      validEnd: '2026-12-14',
      exposeStart: '2026-12-06',
      exposeEnd: '2026-12-14',
      menuScope: 'all',
      product: '',
      storeScope: 'exclude',
      excludedStores: ['제주점'],
      discountType: 'percent',
      discountValue: 15,
      colorId: 'orange',
      share: { sk: 30, hq: 40, franchise: 30 },
      channels: ['okcashbag'],
      weight: 160,
      useRate: 0.33,
      budget: 350_000,
      spent: 126_000,
      stopped: false,
      timeStart: '11:00',
      timeEnd: '15:00',
    },
    {
      id: 'c-dessert',
      name: '디저트 2,000원 할인',
      validStart: '2026-12-20',
      validEnd: '2026-12-31',
      exposeStart: '2026-12-20',
      exposeEnd: '2026-12-31',
      menuScope: 'specific',
      product: '디저트 세트',
      storeScope: 'all',
      excludedStores: [],
      discountType: 'amount',
      discountValue: 2000,
      colorId: 'red',
      share: { sk: 500, hq: 1000, franchise: 500 },
      channels: ['tmembership'],
      weight: 120,
      useRate: 0.35,
      budget: 200_000,
      spent: 0,
      stopped: false,
      timeStart: '12:00',
      timeEnd: '20:00',
    },
    {
      id: 'c-nov',
      name: '11월 런치 500원 할인',
      validStart: '2026-11-01',
      validEnd: '2026-11-30',
      exposeStart: '2026-11-01',
      exposeEnd: '2026-11-30',
      timeStart: '11:00',
      timeEnd: '14:00',
      menuScope: 'specific',
      product: '런치 세트',
      storeScope: 'all',
      excludedStores: [],
      discountType: 'amount',
      discountValue: 500,
      colorId: 'green',
      share: { sk: 150, hq: 200, franchise: 150 },
      channels: ['okcashbag'],
      weight: 90,
      useRate: 0.42,
      budget: 180_000,
      spent: 180_000,
      stopped: false,
    },
  ]
}

export function seedStamps(): Stamp[] {
  return [
    {
      id: 's-americano',
      name: '아메리카노 스탬프',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      exposeStart: '2026-12-01',
      exposeEnd: '2026-12-31',
      storeScope: 'all',
      excludedStores: [],
      colorId: 'blue',
      markId: 'cup',
      stampCount: 10,
      earnType: 'amount',
      earnEvery: 1,
      earnAmount: 10_000,
      perStamp: { kind: 'point', points: 100, couponId: '' },
      complete: { kind: 'coupon', points: 0, couponId: 'c-americano' },
      channels: ['okcashbag', 'tmembership'],
      weight: 72,
      useRate: 0.045,
      budget: 240_000,
      spent: 86_000,
      stopped: false,
    },
    {
      id: 's-january',
      name: '1월 디저트 스탬프',
      startDate: '2027-01-01',
      endDate: '2027-01-31',
      exposeStart: '2027-01-01',
      exposeEnd: '2027-01-31',
      storeScope: 'exclude',
      excludedStores: ['제주점'],
      colorId: 'orange',
      markId: 'star',
      stampCount: 8,
      earnType: 'count',
      earnEvery: 1,
      earnAmount: 0,
      perStamp: { kind: 'point', points: 200, couponId: '' },
      complete: { kind: 'coupon', points: 0, couponId: 'c-dessert' },
      channels: ['okcashbag'],
      weight: 0,
      useRate: 0,
      budget: 100_000,
      spent: 0,
      stopped: false,
    },
    {
      id: 's-november',
      name: '11월 스탬프',
      startDate: '2026-11-01',
      endDate: '2026-11-30',
      exposeStart: '2026-11-01',
      exposeEnd: '2026-11-30',
      storeScope: 'all',
      excludedStores: [],
      colorId: 'purple',
      markId: 'heart',
      stampCount: 5,
      earnType: 'count',
      earnEvery: 1,
      earnAmount: 0,
      perStamp: { kind: 'point', points: 50, couponId: '' },
      complete: { kind: 'point', points: 1_000, couponId: '' },
      channels: ['okcashbag', 'tmembership'],
      weight: 40,
      useRate: 0.05,
      budget: 120_000,
      spent: 120_000,
      stopped: false,
    },
  ]
}

function monthEnd(iso: string) {
  const [y, m] = iso.split('-').map(Number)
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${y}-${String(m).padStart(2, '0')}-${String(last).padStart(2, '0')}`
}

function allocateBudget(balance: number, ratio: number, cap: number) {
  if (balance < 10_000) return Math.max(0, balance)
  const stepped = Math.floor((balance * ratio) / 10_000) * 10_000
  return Math.min(cap, balance, Math.max(10_000, stepped))
}

/** 보유 예산과 지금 반응이 좋은 혜택을 기준으로, 바로 쓸 수 있는 쿠폰·스탬프를 고른다. */
export function suggestBenefits(balance: number, stamps: Stamp[], coupons: Coupon[]) {
  const favorite = [...coupons].sort((a, b) => b.weight - a.weight)[0]
  const product = favorite?.menuScope === 'specific' && favorite.product ? favorite.product : '아메리카노'
  const discountValue = favorite?.discountType === 'amount' && favorite.discountValue > 0 ? favorite.discountValue : 1_000
  const sk = Math.round(discountValue * 0.3)
  const hq = Math.round(discountValue * 0.4)
  const couponBudget = allocateBudget(balance, 0.25, 500_000)
  const stampBudget = allocateBudget(Math.max(0, balance - couponBudget), 0.2, 300_000)
  const validEnd = monthEnd(TODAY)

  let start = TODAY
  let end = monthEnd(TODAY)
  for (let i = 0; i < 18; i += 1) {
    if (!blockingStamp(stamps, start, end)) break
    start = addDays(end, 1)
    end = monthEnd(start)
  }
  const month = Number(start.slice(5, 7))

  const coupon: Coupon = {
    id: 'suggest-coupon',
    name: `점심 ${product} ${formatCount(discountValue)}원 할인`,
    validStart: TODAY,
    validEnd,
    exposeStart: TODAY,
    exposeEnd: validEnd,
    timeStart: '11:00',
    timeEnd: '14:00',
    menuScope: 'specific',
    product,
    storeScope: 'all',
    excludedStores: [],
    discountType: 'amount',
    discountValue,
    colorId: 'green',
    share: { sk, hq, franchise: discountValue - sk - hq },
    channels: ['okcashbag', 'tmembership'],
    weight: 0,
    useRate: 0,
    budget: couponBudget,
    spent: 0,
    stopped: false,
  }

  const stamp: Stamp = {
    id: 'suggest-stamp',
    name: `${month}월 ${product} 스탬프`,
    startDate: start,
    endDate: end,
    exposeStart: start,
    exposeEnd: end,
    storeScope: 'all',
    excludedStores: [],
    colorId: 'orange',
    markId: 'cup',
    stampCount: 10,
    earnType: 'amount',
    earnEvery: 1,
    earnAmount: 10_000,
    perStamp: { kind: 'point', points: 100, couponId: '' },
    complete: { kind: 'coupon', points: 0, couponId: favorite?.id ?? '' },
    channels: ['okcashbag', 'tmembership'],
    weight: 0,
    useRate: 0,
    budget: stampBudget,
    spent: 0,
    stopped: false,
  }

  return { coupon, stamp }
}
