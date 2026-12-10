import { useState } from 'react'
import {
  CHANNELS,
  PERIODS,
  addPerf,
  emptyPerf,
  formatCount,
  formatPoint,
  performanceOf,
  periodRange,
  splitPerf,
  type ChannelId,
  type Perf,
  type PeriodKey,
} from '../model'
import { useStore } from '../state'
import { PageHead } from '../shell'
import { ChannelChips, Segmented } from '../ui'

export function Stats() {
  const { coupons, stamps, points, ledger } = useStore()
  const [period, setPeriod] = useState<PeriodKey>('today')
  const range = periodRange(period)

  const rows = [
    ...coupons.map((coupon) => ({
      id: coupon.id,
      name: coupon.name,
      kind: '쿠폰' as const,
      channels: coupon.channels,
      perf: performanceOf(
        coupon.id,
        coupon.weight,
        coupon.useRate,
        coupon.exposeStart,
        coupon.exposeEnd,
        range.start,
        range.end,
      ),
    })),
    ...stamps.map((stamp) => ({
      id: stamp.id,
      name: stamp.name,
      kind: '스탬프' as const,
      channels: stamp.channels,
      perf: performanceOf(
        stamp.id,
        stamp.weight,
        stamp.useRate,
        stamp.exposeStart,
        stamp.exposeEnd,
        range.start,
        range.end,
      ),
    })),
    ...points.map((point) => ({
      id: point.id,
      name: point.name,
      kind: '포인트' as const,
      channels: point.channels,
      perf: performanceOf(
        point.id,
        point.weight,
        point.useRate,
        point.exposeStart,
        point.exposeEnd,
        range.start,
        range.end,
      ),
    })),
  ]

  const total = rows.reduce((sum, row) => addPerf(sum, row.perf), emptyPerf())
  const byKind = (['쿠폰', '스탬프', '포인트'] as const).map((kind) => ({
    kind,
    perf: rows.filter((row) => row.kind === kind).reduce((sum, row) => addPerf(sum, row.perf), emptyPerf()),
  }))
  const byChannel = new Map<ChannelId, Perf>(CHANNELS.map((channel) => [channel.id, emptyPerf()]))
  for (const row of rows) {
    const split = splitPerf(row.perf, row.channels)
    for (const [id, perf] of split) byChannel.set(id, addPerf(byChannel.get(id) ?? emptyPerf(), perf))
  }

  const spend = ledger
    .filter((row) => row.date >= range.start && row.date <= range.end)
    .reduce((sum, row) => sum + row.coupon + row.stamp + row.point, 0)

  return (
    <>
      <PageHead
        title="통계"
        description="조회 기간의 노출, 발급, 사용과 포인트 소진을 확인해요."
        aside={
          <Segmented
            label="조회 기간"
            value={period}
            onChange={setPeriod}
            options={PERIODS.map((item) => ({ value: item.key, label: item.label }))}
          />
        }
      />

      <section className="metrics" aria-label="기간 요약">
        <Metric label="노출" value={formatCount(total.exposure)} hint="채널에 보인 횟수" />
        <Metric label="발급" value={formatCount(total.issued)} hint="쿠폰 발급 + 스탬프 적립 + 포인트 지급" />
        <Metric label="사용" value={formatCount(total.used)} hint="쿠폰 사용 + 스탬프 보상 + 포인트 사용" />
        <Metric label="소진 포인트" value={formatPoint(spend)} hint="기간 집행액" />
      </section>
      <p className="metrics-note">소진 포인트는 예산 관리의 일자별 집행 내역과 같은 기간이에요.</p>

      <section className="table-card">
        <h2>채널별</h2>
        <p className="table-desc">OK캐쉬백, T멤버십 기준으로 나눈 성과예요.</p>
        <div className="table-scroll">
          <table className="data-table">
            <caption className="sr-only">채널별 성과</caption>
            <thead>
              <tr>
                <th scope="col">채널</th>
                <th scope="col" className="num">노출</th>
                <th scope="col" className="num">발급</th>
                <th scope="col" className="num">사용·보상</th>
              </tr>
            </thead>
            <tbody>
              {CHANNELS.map((channel) => {
                const perf = byChannel.get(channel.id) ?? emptyPerf()
                return (
                  <tr key={channel.id}>
                    <td>
                      <span className="chip" data-channel={channel.id}>
                        {channel.name}
                      </span>
                    </td>
                    <td className="num">{formatCount(perf.exposure)}</td>
                    <td className="num">{formatCount(perf.issued)}</td>
                    <td className="num">{formatCount(perf.used)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="table-card">
        <h2>유형별 총량</h2>
        <p className="table-desc">쿠폰, 스탬프, 포인트 리워드의 발급 총량과 사용 총량이에요. 스탬프는 적립·보상, 포인트는 지급·사용이 포함돼요.</p>
        <div className="table-scroll">
          <table className="data-table">
            <caption className="sr-only">유형별 발급 총량과 사용 총량</caption>
            <thead>
              <tr>
                <th scope="col">유형</th>
                <th scope="col" className="num">발급 총량</th>
                <th scope="col" className="num">사용 총량</th>
              </tr>
            </thead>
            <tbody>
              {byKind.map((row) => (
                <tr key={row.kind}>
                  <td>{row.kind}</td>
                  <td className="num">
                    {formatCount(row.perf.issued)}
                    <span className="sub">{row.kind === '스탬프' ? '적립' : row.kind === '포인트' ? '지급' : '발급'}</span>
                  </td>
                  <td className="num">
                    {formatCount(row.perf.used)}
                    <span className="sub">{row.kind === '스탬프' ? '보상' : '사용'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="table-card">
        <h2>캠페인별</h2>
        <p className="table-desc">캠페인마다 이 기간에 쌓인 수치예요. 노출 전이면 0으로 보여요.</p>
        <div className="table-scroll">
          <table className="data-table">
            <caption className="sr-only">캠페인별 성과</caption>
            <thead>
              <tr>
                <th scope="col">캠페인</th>
                <th scope="col">유형</th>
                <th scope="col">노출 채널</th>
                <th scope="col" className="num">발급량</th>
                <th scope="col" className="num">사용·보상</th>
                <th scope="col" className="num">사용률</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const rate = row.perf.issued === 0 ? 0 : Math.round((row.perf.used / row.perf.issued) * 100)
                return (
                  <tr key={row.id}>
                    <td>{row.name}</td>
                    <td>{row.kind}</td>
                    <td>
                      <ChannelChips channels={row.channels} />
                    </td>
                    <td className="num">{formatCount(row.perf.issued)}</td>
                    <td className="num">
                      {formatCount(row.perf.used)}
                      <span className="sub">{row.kind === '스탬프' ? '보상' : '사용'}</span>
                    </td>
                    <td className="num">
                      <span className="usage">
                        <span className="bar">
                          <span style={{ width: `${rate}%` }} />
                        </span>
                        {rate}%
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="metric">
      <p className="metric-label">{label}</p>
      <p className="metric-value num">{value}</p>
      <p className="metric-hint">{hint}</p>
    </div>
  )
}
