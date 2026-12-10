export default function Screen() {
  const [period, setPeriod] = useState('month')
  const stat = (n, l) => (
    <div className="flex-1 rounded-xl bg-white/[0.04] px-4 py-3 text-center">
      <p className="text-2xl font-semibold">{n}</p>
      <p className="mt-1 text-[11px] uppercase tracking-widest text-white/50">{l}</p>
    </div>
  )
  return (
    <main className="min-h-screen bg-[#0b0d10] font-sans text-white">
      <section className="mx-auto max-w-xl px-6 pt-16">
        <AnimatedTabs
          label="Project"
          tabs={[
            { id: 'overview', label: 'Overview', content: (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <h3 className="text-xl font-semibold">Overview</h3>
                <p className="mt-2 text-white/60">Track your project progress across all active workstreams and milestones.</p>
                <div className="mt-5 flex gap-3">{stat(12, 'Active')}{stat(84, 'Complete')}{stat('94%', 'Velocity')}</div>
              </div>) },
            { id: 'activity', label: 'Activity', content: (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <h3 className="text-xl font-semibold">Activity</h3>
                <ul className="mt-3 space-y-3 text-white/70">
                  <li>Léa merged “Checkout v2”</li><li>Tom commented on “Pricing page”</li>
                  <li>Deploy #482 succeeded</li><li>Ana opened “Onboarding emails”</li><li>Weekly report sent</li>
                </ul>
              </div>) },
            { id: 'settings', label: 'Settings', content: (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <h3 className="text-xl font-semibold">Settings</h3>
                <p className="mt-2 text-white/60">Configure notifications and access.</p>
              </div>) },
          ]}
          listClassName="w-full"
          tabClassName="flex-1 text-sm text-white/60"
          activeTabClassName="text-black"
          indicatorClassName="bg-white shadow-lg"
          panelClassName="mt-4"
        />
      </section>
      <section className="mx-auto mt-14 max-w-xl px-6">
        <AnimatedTabs indicator="underline" panel="fade" label="Docs" tabs={[
          { label: 'Install', content: <p className="pt-5 text-white/70">npm install mocky — one line and you are set.</p> },
          { label: 'Configure', content: <p className="pt-5 text-white/70">Point it at your model and choose a design direction. Everything else has a default.</p> },
          { label: 'Deploy', content: <p className="pt-5 text-white/70">Ship it behind your reverse proxy.</p> },
        ]} />
      </section>
      <section className="mx-auto mt-14 max-w-xl px-6 pb-20">
        <AnimatedTabs value={period} onChange={setPeriod} label="Period" tabs={[{ id: 'week', label: 'Week' }, { id: 'month', label: 'Month' }, { id: 'year', label: 'Year' }]} />
        <p id="period" className="mt-3 text-sm text-white/50">Showing: {period}</p>
      </section>
    </main>
  )
}
