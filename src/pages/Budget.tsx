import { useState } from 'react'
import { PERIODS, TODAY, formatDateWithDow, formatPoint, periodRange, type PeriodKey } from '../model'
import { useStore } from '../state'
import { BudgetCard, PageHead } from '../shell'
import { Segmented } from '../ui'

export function Budget() {
  const { balance, ledger, openCharge } = useStore()
  const [period, setPeriod] = useState<PeriodKey>('month')
  const range = periodRange(period)
  const rows = ledger.filter((row) => row.date >= range.start && row.date <= range.end).slice().reverse()
  const couponSum = rows.reduce((sum, row) => sum + row.coupon, 0)
  const stampSum = rows.reduce((sum, row) => sum + row.stamp, 0)
  const pointSum = rows.reduce((sum, row) => sum + row.point, 0)
  const total = couponSum + stampSum + pointSum
  const couponPct = total === 0 ? 0 : Math.round((couponSum / total) * 100)
  const stampPct = total === 0 ? 0 : Math.round((stampSum / total) * 100)
  const pointPct = total === 0 ? 0 : 100 - couponPct - stampPct

  return (
    <>
      <PageHead
        title="예산 관리"
        description="OK캐쉬백 포인트가 쿠폰, 스탬프, 포인트 리워드에 얼마나 쓰였는지 일자별로 볼 수 있어요."
        aside={
          <Segmented
            label="조회 기간"
            value={period}
            onChange={setPeriod}
            options={PERIODS.map((item) => ({ value: item.key, label: item.label }))}
          />
        }
      />
      <BudgetCard balance={balance} onCharge={openCharge} />

      <section className="table-card spend-card">
        <h2>집행 내역</h2>
        <p className="table-desc">{range.label} · 포인트 단위는 OK캐쉬백이에요.</p>
        <div className="split">
          <div className="split-head">
            <strong className="num">{formatPoint(total)}</strong>
            <span>기간 소진</span>
          </div>
          <div className="split-bar" aria-hidden="true">
            <span className="split-coupon" style={{ width: `${couponPct}%` }} />
            <span className="split-stamp" style={{ width: `${stampPct}%` }} />
            <span className="split-point" style={{ width: `${pointPct}%` }} />
          </div>
          <div className="legend">
            <span>
              <i className="dot coupon" />
              쿠폰 {formatPoint(couponSum)} · {couponPct}%
            </span>
            <span>
              <i className="dot stamp" />
              스탬프 {formatPoint(stampSum)} · {stampPct}%
            </span>
            <span>
              <i className="dot point" />
              포인트 리워드 {formatPoint(pointSum)} · {pointPct}%
            </span>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <caption className="sr-only">일자별 쿠폰·스탬프·포인트 리워드</caption>
            <thead>
              <tr>
                <th scope="col">날짜</th>
                <th scope="col" className="num">쿠폰</th>
                <th scope="col" className="num">스탬프</th>
                <th scope="col" className="num">포인트 리워드</th>
                <th scope="col" className="num">합계</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.date} className={row.date === TODAY ? 'is-today' : undefined}>
                  <td>
                    {formatDateWithDow(row.date)}
                    {row.date === TODAY ? <span className="today-tag">오늘</span> : null}
                  </td>
                  <td className="num">{formatPoint(row.coupon)}</td>
                  <td className="num">{formatPoint(row.stamp)}</td>
                  <td className="num">{formatPoint(row.point)}</td>
                  <td className="num">{formatPoint(row.coupon + row.stamp + row.point)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="total-row">
                <th scope="row">합계</th>
                <td className="num">{formatPoint(couponSum)}</td>
                <td className="num">{formatPoint(stampSum)}</td>
                <td className="num">{formatPoint(pointSum)}</td>
                <td className="num">{formatPoint(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </>
  )
}
