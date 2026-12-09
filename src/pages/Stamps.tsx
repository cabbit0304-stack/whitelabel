import { colorOf, earnLabel, formatPoint, formatRange, remainingBudget, rewardText, stampCase, storeLabel, type Stamp } from '../model'
import { useStore } from '../state'
import { PageHead } from '../shell'
import { Button, ChannelChips, StampSheet } from '../ui'

export function Stamps() {
  const { stamps, coupons, navigate, highlightId } = useStore()
  const running = stamps.filter((stamp) => stampCase(stamp) === 'running')
  const upcoming = stamps.filter((stamp) => stampCase(stamp) === 'upcoming')
  const ended = stamps.filter((stamp) => stampCase(stamp) === 'ended')

  return (
    <>
      <PageHead
        title="스탬프 관리"
        description="만든 스탬프를 진행중과 종료로 나눠 볼 수 있어요."
        aside={<Button onClick={() => navigate('stamp')}>스탬프 만들기</Button>}
      />
      <div className="callout">
        스탬프는 동시에 하나만 진행할 수 있어요. 진행 중인 기간과 겹치지 않으면 다음 달 스탬프를 미리 만들 수 있어요.
      </div>
      <StampGroup title="진행중" stamps={running} coupons={coupons} highlightId={highlightId} onOpen={(id) => navigate('stamp', id)} />
      <StampGroup title="진행 예정" stamps={upcoming} coupons={coupons} highlightId={highlightId} onOpen={(id) => navigate('stamp', id)} />
      <StampGroup title="종료" stamps={ended} coupons={coupons} highlightId={highlightId} onOpen={(id) => navigate('stamp', id)} />
    </>
  )
}

function StampGroup({
  title,
  stamps,
  coupons,
  highlightId,
  onOpen,
}: {
  title: string
  stamps: Stamp[]
  coupons: ReturnType<typeof useStore>['coupons']
  highlightId: string | null
  onOpen: (id: string) => void
}) {
  if (stamps.length === 0) return null
  return (
    <section className="section">
      <h2 className="group-label">
        {title}
        <span className="count">{stamps.length}</span>
      </h2>
      <div className="coupon-grid">
        {stamps.map((stamp) => {
          const status = stampCase(stamp)
          const badge =
            status === 'running' ? '진행중' : status === 'upcoming' ? '진행 예정' : stamp.stopped ? '중지' : '종료'
          const tone = status === 'running' ? 'badge-green' : status === 'upcoming' ? 'badge-blue' : 'badge-grey'
          return (
            <article
              key={stamp.id}
              className={highlightId === stamp.id ? 'benefit clickable flash' : 'benefit clickable'}
              onClick={() => onOpen(stamp.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') onOpen(stamp.id)
              }}
              tabIndex={0}
              role="link"
              aria-label={`${stamp.name} 자세히 보기`}
            >
              <div className="benefit-stripe" style={{ background: colorOf(stamp.colorId).hex }} />
              <div className="benefit-body">
                <div className="benefit-top">
                  <h3 className="benefit-name">{stamp.name}</h3>
                  <span className={`badge ${tone}`}>{badge}</span>
                </div>
                <dl className="meta">
                  <div>
                    <dt>기간</dt>
                    <dd>{formatRange(stamp.startDate, stamp.endDate)}</dd>
                  </div>
                  <div>
                    <dt>적립 조건</dt>
                    <dd>{earnLabel(stamp)}</dd>
                  </div>
                  <div>
                    <dt>적용 매장</dt>
                    <dd>{storeLabel(stamp.storeScope, stamp.excludedStores)}</dd>
                  </div>
                  <div>
                    <dt>잔여 예산</dt>
                    <dd className="num">
                      {formatPoint(remainingBudget(stamp.budget, stamp.spent))}
                      <span className="sub">예산 {formatPoint(stamp.budget)}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>회당 보상</dt>
                    <dd>{rewardText(stamp.perStamp, coupons)}</dd>
                  </div>
                  <div>
                    <dt>완성 보상</dt>
                    <dd>{rewardText(stamp.complete, coupons)}</dd>
                  </div>
                </dl>
                <p className="sheet-label">도장 시안 · {stamp.stampCount}개</p>
                <StampSheet
                  color={colorOf(stamp.colorId).hex}
                  mark={stamp.markId}
                  count={stamp.stampCount}
                  filled={Math.min(3, stamp.stampCount)}
                />
                <ChannelChips channels={stamp.channels} />
                <div className="card-actions">
                  <Button
                    onClick={(event) => {
                      event.stopPropagation()
                      onOpen(stamp.id)
                    }}
                  >
                    자세히 보기
                  </Button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
