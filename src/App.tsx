import { ChargeModal, LoggedOut, LogoutModal } from './dialogs'
import { Budget } from './pages/Budget'
import { Coupons } from './pages/Coupons'
import { CreateCoupon } from './pages/CreateCoupon'
import { Home } from './pages/Home'
import { Suggest } from './pages/Suggest'
import { Promote } from './pages/Promote'
import { StampManage } from './pages/StampManage'
import { Stamps } from './pages/Stamps'
import { Stats } from './pages/Stats'
import { Shell } from './shell'
import { useStore } from './state'
import { Toast } from './ui'

export function App() {
  const store = useStore()
  if (!store.loggedIn) return <LoggedOut />

  return (
    <Shell view={store.view} onNavigate={store.navigate} onLogout={store.askLogout}>
      {store.view === 'home' && <Home />}
      {store.view === 'suggest' && <Suggest />}
      {store.view === 'promote' && <Promote />}
      {store.view === 'stats' && <Stats />}
      {store.view === 'budget' && <Budget />}
      {store.view === 'coupons' && <Coupons />}
      {store.view === 'coupon' && <CreateCoupon key={store.editId ?? store.presetCoupon?.id ?? 'new'} />}
      {store.view === 'stamps' && <Stamps />}
      {store.view === 'stamp' && <StampManage key={store.editId ?? store.presetStamp?.id ?? 'new'} />}
      {store.chargeOpen ? <ChargeModal /> : null}
      {store.logoutOpen ? <LogoutModal /> : null}
      <Toast message={store.toast} />
    </Shell>
  )
}
