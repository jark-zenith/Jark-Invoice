import { useState } from 'react'
import { formatMoney } from './lib/money'

type Page = 'Overview' | 'Invoices' | 'Clients' | 'Business profile'

const navigation: { label: Page; icon: string }[] = [
  { label: 'Overview', icon: '◫' },
  { label: 'Invoices', icon: '▤' },
  { label: 'Clients', icon: '♙' },
  { label: 'Business profile', icon: '⚙' },
]

function App() {
  const [page, setPage] = useState<Page>('Overview')
  const [menuOpen, setMenuOpen] = useState(false)

  const goTo = (next: Page) => {
    setPage(next)
    setMenuOpen(false)
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); goTo('Overview') }}>
          <span className="brand-mark">J</span>
          <span className="brand-copy"><strong>jark<span>.</span></strong><small>INVOICE</small></span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace-card">
          <div className="workspace-avatar">J</div>
          <div className="workspace-copy"><strong>My business</strong><span>Personal workspace</span></div>
          <span className="workspace-chevron">⌄</span>
        </div>

        <div className="nav-label">MENU</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              className={`nav-item ${page === item.label ? 'active' : ''}`}
              key={item.label}
              onClick={() => goTo(item.label)}
              type="button"
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.label === 'Invoices' && <span className="nav-count">0</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">✳</div>
            <strong>A clearer way to bill.</strong>
            <p>Create professional invoices and keep every client record in one place.</p>
          </div>
          <div className="user-row">
            <div className="user-avatar">JP</div>
            <div className="user-copy"><strong>Jark workspace</strong><span>Account setup pending</span></div>
            <span className="user-menu">•••</span>
          </div>
        </div>
      </aside>

      {menuOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}>☰</button>
          <div className="breadcrumb">Workspace <span>/</span> <strong>{page}</strong></div>
          <div className="topbar-right">
            <span className="status-pill"><i /> Setup in progress</span>
            <button className="icon-button" aria-label="Help">?</button>
          </div>
        </header>

        <div className="page-content">
          {page === 'Overview' && <Overview onNavigate={goTo} />}
          {page === 'Invoices' && <EmptyPage title="Your invoices" eyebrow="BILLING" description="Every invoice you create will appear here. Start with a draft, review the details, then export a professional PDF." action="Create your first invoice" onAction={() => goTo('Business profile')} />}
          {page === 'Clients' && <EmptyPage title="Your clients" eyebrow="RELATIONSHIPS" description="Keep client names and billing details organised. You will be able to select a saved client when preparing an invoice." action="Set up your business first" onAction={() => goTo('Business profile')} />}
          {page === 'Business profile' && <BusinessSetup />}
        </div>
        <footer className="footer"><span>Jark-Invoice <span className="footer-dot">·</span> First release foundation</span><span>Built for clear, accurate billing.</span></footer>
      </main>
    </div>
  )
}

function Overview({ onNavigate }: { onNavigate: (page: Page) => void }) {
  return (
    <>
      <div className="welcome-row">
        <div>
          <div className="eyebrow">YOUR WORKSPACE</div>
          <h1>Good work deserves<br className="mobile-break" /> a clear invoice.</h1>
          <p className="page-lead">A simple place to create, manage, and keep track of your billing.</p>
        </div>
        <button className="primary-button" onClick={() => onNavigate('Business profile')}><span>＋</span> Set up your business</button>
      </div>

      <section className="setup-banner">
        <div className="setup-symbol">✦</div>
        <div className="setup-copy">
          <strong>Let's get your workspace ready</strong>
          <p>Add your business details first. They will appear automatically on the invoices you create.</p>
          <button className="text-link" onClick={() => onNavigate('Business profile')}>Complete business profile <span>→</span></button>
        </div>
        <div className="setup-progress"><span>0%</span><div><i /></div><small>0 of 4 steps</small></div>
      </section>

      <div className="section-heading"><div><h2>At a glance</h2><p>Your billing activity will appear here.</p></div><span className="period-label">ALL TIME <span>⌄</span></span></div>
      <section className="stats-grid">
        <StatCard label="Total invoiced" value={formatMoney(0)} note="Across all invoices" icon="↗" />
        <StatCard label="Outstanding" value={formatMoney(0)} note="Awaiting payment" icon="◷" />
        <StatCard label="Paid" value={formatMoney(0)} note="Payments received" icon="✓" />
        <StatCard label="Overdue" value="0" note="Invoices past due" icon="!" />
      </section>

      <section className="content-card">
        <div className="card-heading"><div><h2>Recent invoices</h2><p>Your latest billing activity.</p></div><button className="quiet-button" onClick={() => onNavigate('Invoices')}>View all <span>→</span></button></div>
        <div className="empty-state">
          <div className="empty-art"><div className="paper"><span /><span /><span /><b /></div><div className="empty-plus">＋</div></div>
          <strong>No invoices yet</strong>
          <p>Your invoices will show up here once you create the first one.</p>
          <button className="secondary-button" onClick={() => onNavigate('Business profile')}>Get started <span>→</span></button>
        </div>
      </section>
    </>
  )
}

function StatCard({ label, value, note, icon }: { label: string; value: string; note: string; icon: string }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{note}</small></article>
}

function EmptyPage({ title, eyebrow, description, action, onAction }: { title: string; eyebrow: string; description: string; action: string; onAction: () => void }) {
  return <div className="subpage"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p className="page-lead">{description}</p><div className="content-card subpage-card"><div className="empty-state"><div className="empty-art"><div className="paper"><span /><span /><span /><b /></div><div className="empty-plus">＋</div></div><strong>Nothing here yet</strong><p>This space will fill up as you use Jark-Invoice.</p><button className="secondary-button" onClick={onAction}>{action} <span>→</span></button></div></div></div>
}

function BusinessSetup() {
  return <div className="subpage"><div className="eyebrow">WORKSPACE SETTINGS</div><h1>Business profile</h1><p className="page-lead">These details will be used as the default sender information on your invoices.</p><div className="content-card setup-form-card"><div className="form-intro"><div className="form-icon">⌂</div><div><h2>Business details</h2><p>Business profile editing will be connected to your secure account in the next implementation step.</p></div></div><div className="notice"><span>i</span><p><strong>Setup foundation</strong><br />The database and authentication layer are not connected yet. No business information is being collected or saved on this screen.</p></div><div className="form-preview"><div><label>Business name</label><div className="field-placeholder">Your registered or trading name</div></div><div><label>Business email</label><div className="field-placeholder">name@business.com</div></div><div><label>Preferred currency</label><div className="field-placeholder">KES — Kenyan Shilling</div></div><div><label>Business address</label><div className="field-placeholder">Street, town, country</div></div></div><span className="disabled-note">Profile form unlocks after authentication is configured.</span></div></div>
}

export default App