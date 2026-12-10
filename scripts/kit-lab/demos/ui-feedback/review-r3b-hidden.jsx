export default function Screen() {
  const [open, setOpen] = React.useState(false)
  return (
    <main className="min-h-screen bg-white p-10 text-zinc-900 font-sans">
      <button id="open" className="rounded border px-3 py-1" onClick={() => setOpen(true)}>Open dialog</button>
      <div className={open ? 'mt-6 block rounded-xl border p-6' : 'hidden'}>
        <p className="mb-4">Confirm your order</p>
        <div className="flex gap-3">
          <AnimatedStatusButton id="pay" className="bg-black text-white" onClick={() => new Promise(r => setTimeout(r, 800))}>Pay now</AnimatedStatusButton>
          <AnimatedCartButton target="#open">Add to cart</AnimatedCartButton>
          <AnimatedStatusButton copy="ABC">Copy code</AnimatedStatusButton>
        </div>
      </div>
    </main>
  )
}
