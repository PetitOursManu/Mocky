// Fails on purpose: the runner must exit 1 and print the frame's message.
export default function Screen() {
  const [open, setOpen] = useState(false)
  return (
    <main className="p-10">
      <button id="boom" onClick={() => setOpen(true)} className="rounded bg-black px-4 py-2 text-white">Break it</button>
      {open && <NotAKitComponent />}
    </main>
  )
}
