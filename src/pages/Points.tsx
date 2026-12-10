import {
  formatPoint,
  formatSlashRange,
  pointCase,
  pointCaseLabel,
  pointStoreLabel,
  remainingBudget,
  type BenefitCase,
} from '../model'
import { useStore } from '../state'
import { PageHead } from '../shell'
import { Button } from '../ui'

const TONE: Record<BenefitCase, string> = {
  running: 'badge-green',
  upcoming: 'badge-blue',
  ended: 'badge-grey',
}

export function Points() {
  const { points, navigate, highlightId } = useStore()
  const rows = [...points].sort((a, b) => b.validStart.localeCompare(a.validStart) || b.validEnd.localeCompare(a.validEnd))

  return (
    <>
      <PageHead
        title="포인트 관리"
        description="포인트 리워드 이력을 최신순으로 볼 수 있어요."
        aside={<Button onClick={() => navigate('point')}>포인트 리워드 만들기</Button>}
      />
      <section className="table-card">
        <h2>포인트 리워드 이력</h2>
        <div className="table-scroll">
          <table className="data-table">
            <caption className="sr-only">포인트 리워드 이력</caption>
            <thead>
              <tr>
                <th scope="col">이벤트명</th>
                <th scope="col">사용기간</th>
                <th scope="col">사용처</th>
                <th scope="col" className="num">보상 규모(1인당)</th>
                <th scope="col" className="num">잔여 예산</th>
                <th scope="col" className="num">할당된 예산</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((point) => {
                const status = pointCase(point)
                return (
                  <tr
                    key={point.id}
                    className={highlightId === point.id ? 'clickable flash' : 'clickable'}
                    role="link"
                    tabIndex={0}
                    aria-label={`${point.name} 상세`}
                    onClick={() => navigate('point', point.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') navigate('point', point.id)
                    }}
                  >
                    <td>
                      <span className="event-name">
                        <span className={`badge ${TONE[status]}`}>{pointCaseLabel(status)}</span>
                        {point.name}
                      </span>
                    </td>
                    <td>{formatSlashRange(point.validStart, point.validEnd)}</td>
                    <td>{pointStoreLabel(point.storeScope, point.stores)}</td>
                    <td className="num">{formatPoint(point.reward)}</td>
                    <td className="num">{formatPoint(remainingBudget(point.budget, point.spent))}</td>
                    <td className="num">{formatPoint(point.budget)}</td>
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
