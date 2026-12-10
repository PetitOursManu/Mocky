export default function Screen() {
  return (
    <main className="min-h-screen bg-stone-100 px-10 py-12 font-sans text-stone-900">
      <h1 className="text-4xl font-bold">Ship faster.</h1>
      <p className="mt-2 max-w-md text-stone-600">A dialog that grows out of the button that called it.</p>
      <div className="mt-8 flex gap-4">
        <AnimatedDialog trigger="Book a demo" triggerClassName="rounded-full bg-stone-900 px-6 py-3 font-medium text-white" title="Book a demo" description="Pick a time, we will send the link.">
          <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
            <input className="w-full rounded-xl border border-stone-300 px-4 py-2.5" placeholder="Work email" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" data-close className="rounded-full px-4 py-2 text-stone-600">Cancel</button>
              <button className="rounded-full bg-stone-900 px-5 py-2 text-white">Send</button>
            </div>
          </form>
        </AnimatedDialog>
        <AnimatedDialog trigger="Plain trigger" title="Terms">
          <p className="text-stone-600">Default trigger and default panel.</p>
        </AnimatedDialog>
      </div>
    </main>
  )
}
