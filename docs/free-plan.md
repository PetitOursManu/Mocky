# The plans: Free, Standard, Plus

Every account is on one of three plans. **Plus** is what every account was
before plans existed: the instance's own text model, its image and video
generators, paid for by whoever holds the keys. **Standard** is the same paid
tier one step down — an administrator tells the two apart by the models each is
offered and by what each may spend. **Free** costs the instance nothing but its
own hardware: its text goes to a model that costs nothing, its pictures and
footage come from the free libraries, and the paid generators are closed to it.

The free plan exists so an instance can open its sign-ups to people it does not
know without opening its wallet to them. New accounts start on the free plan by
default; an administrator moves an account to another plan in one click.

**Accounts that were "Standard" before Plus existed are Plus now**, with nothing
to do: an account with no plan written on it reads as Plus, which is what every
one of them has. A newcomers' setting saved as "standard" back then keeps
meaning what it meant, the paid tier — Plus.

## What a free account can do

| | Free plan | Standard and Plus plans |
|---|---|---|
| Write screens, edit them, polish them, fix their accessibility, fit a document | Yes, with the **free model** — or a model an administrator ticked for **Free** | Yes, with the instance's model, or one offered to the plan |
| Muse (art direction, dossier, live inspiration — on by default) | Yes, with the free model, and without the inspiration plate, which is a generated picture | Yes |
| Pictures in a screen | **Free photos** (Pexels, Pixabay) and your own uploads | Generated or free, your choice |
| Footage for a scroll sequence | **Free footage** and your own uploads | Generated or free |
| AI-generated images and clips, film variants | **No** — refused by the server | Yes |
| Films a model writes (the local render worker) | **Motion** — the page's photographs, animated — where the films' own access list allows (Admin → Motion Ultra). **Not** the Motion Ultra film, the entirely drawn one | Motion and Motion Ultra, as that list says |
| A daily limit | Yes, set by the administrator | No |
| Spending limits (a day, a week, a month) | If the administrator set some | If the administrator set some |

Everything the free plan keeps costs the server time and nothing else: a film is
rendered by the worker on the same machine, a live inspiration fetch runs the
local Chromium. Those features keep their own access lists.

## Setting it up

### 1. A model that costs nothing

**Admin → Text models → ③ Free plan.** It is a third profile beside
generation and Muse, with the same providers. Pick one of these:

- an **OpenRouter** model whose id ends in `:free`, with a key from an account
  that holds **no credit** — a key with nothing to spend cannot be billed. The
  free models share a small daily allowance per key: check OpenRouter's own page
  for the current numbers;
- a **Groq**, **Google Gemini** or **Cerebras** key from an account with **no
  payment method attached** — their free tiers are rate-limited rather than
  billed;
- a model running **on the server itself**, through Ollama or LM Studio
  ("Compatible OpenAI" with a `http://127.0.0.1:…` address): no key, no bill, but
  every generation takes the processor, and a CPU-only server writes slowly.

Mocky guarantees that a free account's call never reaches the **paid** profile.
Whether the key you put in the free profile can be charged is the provider's
business — which is why the advice above is always "an account with nothing to
spend".

**Left empty, the free profile borrows nothing.** Free accounts then use the
provider each person fills in under **Settings**, with their own key — which
costs the instance nothing either. They never fall back onto the paid model.

### 2. Which plan newcomers start on

**Admin → Access and plans → Free plan → Plan for new accounts:** Free, Standard or Plus. Free by default. It
applies to accounts created through "Sign in with Dashy" or Kosmy Board, and
to accounts an administrator creates (the creation form has a **Plan** field
that starts on this value). **A public sign-up is always a free account**,
whatever this says: open sign-ups are strangers, and the setting is for the
accounts somebody vouched for.

Changing it never moves an account that already exists, and every account
created before the plans existed is Plus. **An administrator stays on Plus** —
they are the one configuring the paid models — unless they try another plan on
their own account ([step 4](#4-testing-it-with-your-own-account)).

To move one account, open it in the account list (**Manage**) and pick its
**Plan**: Free, Standard or Plus. It takes effect on its next request.

### 3. The daily limit

**Admin → Access and plans → Free plan → Generations a day.** Twenty by default; `0` means
unlimited.

What counts as **one generation**: a new screen, an edit, a polish, an
accessibility fix, a fit to page — each thing a person asked for that rewrites a
screen. The calls that serve it (the planner, a repair, reading a screenshot,
choosing a photo, Muse's dossier) do not count, so one new screen costs one
generation, not four.

Three details:

- **Those other calls still have a ceiling** — twelve times the limit — so a
  browser that labelled every call as a planner call would still meet a wall.
  An honest account never does.
- **Once the generations are spent, every call is refused**, counted or not: a
  new screen's planner would otherwise run on the shared key only for the
  generation behind it to be refused.
- **The count resets at midnight, server time**, and it is kept on disk
  (`free-quota.json`), so a restart does not hand everyone a fresh day.

The limit only applies to calls that reach the instance's free model. A free
account using its own key (no free model configured, or its own chosen in
Settings over the free one) spends nobody's quota but its own.

### 4. Testing it with your own account

**Admin → Access and plans → Test with my account → My account behaves as: Free** (or Standard). Your
administrator account then gets exactly what a free account gets: the free model
writes your screens, the daily limit counts your generations, pictures come from
the free libraries, and the paid generators refuse you. It is how you judge a
free model before opening sign-ups, without a second account to sign in with.

- You keep administration. A **Testing: Free** badge sits in the masthead on every
  page, and Settings says it too: a forgotten switch must not pass for a broken
  instance.
- On Standard, you get that plan's models and spending limits — the way to check
  what a Standard account is offered.
- It is your account's switch only — nobody can turn it on for someone else, and
  moving an administrator to another plan is refused. Set it back to **Plus** in
  the same place.
- Each change is written to the audit log.

### 5. Which models each plan is offered

**Admin → Text models → Models to choose from.** Each model on the list (up to
eight) has a row of ticks — **Free**, **Standard**, **Plus** — and every account
on a plan ticked may pick it, in the composer and in Settings. Accounts can
still be named one by one beside the ticks, for the person who needs a model
their plan does not have. A model starts ticked for nobody: it bills the
instance.

The free plan is opened by its own tick and by nothing else: an account list, or
"everyone", never gives a paid model to a free account. Ticking **Free** says so
in the form, because it is the one setting that lets an account that pays
nothing reach a model that bills — the daily limit and the spending limits still
apply.

Each model also takes a **short comment**, shown beside its name to help people
choose: *Haiku 5.5 — Basic*, *Opus 5.5 — Ultra*. The instance's own models (the
generation profile and the free one) take a name and a comment too, so the menu
does not open on a technical id.

### 6. Spending limits

**Admin → Access and plans → Spending limits.** What one account may cost the
instance in a day, a week and a month, in dollars, for each plan — nine figures
in one table. An empty box, or 0, is no limit. Once a limit is reached, everything
billed to the instance is refused to that account until the next period — the
text models, generated pictures and clips — with a sentence that says which limit
and when it lifts.

- The limits are counted on the ledger of **Admin → Spending**, so the page and
  the refusals always agree. A call on a model with **no price** in that page's
  table counts for nothing — give your models a price (the page can fetch them).
- The day starts at midnight, the week on Monday, the month on the 1st, server time.
- A person's **own key** is never counted: it is not the instance's money.
- An account can have **its own limits** over its plan's: **Accounts → Manage →
  This account's spending limits**. An empty box follows the plan; 0 removes the
  limit for that account only.

## What a free account sees

- **Settings** opens on a **Free plan** card: what the plan includes, which
  model answers, and how many generations are left today — or, with no free
  model on the instance, a note asking for their own provider below.
- The composer's **Images** choice offers **Free** and **None** only: pictures
  come from the free libraries or not at all, and the AI door of a document's
  picture is closed.
- When the day is spent, a generation fails with: *"Daily limit reached: the
  free plan allows N generations a day. It resets at midnight."*
- Muse's **Video** choice and the Motion panel offer **Motion** and not
  **Motion Ultra**: of the two films a model writes, the free plan has the one
  made of the page's photographs.
- A paid generator reached anyway (the image picker, a film's variants) answers
  with a sentence saying it is not on the free plan.
- **At the first sign-in**, a short window says it is a free account and that
  **things may be slow**: the free model is shared, and a busy provider answers
  late or needs a second try. It also gives the day's limit and where pictures
  come from. It is shown once per account, not once per browser.

## What every account sees

- **Its plan, from the home page on**: a label beside the projects' title and in
  the top bar — *Free plan*, *Standard plan*, *Plus plan* — with what it means in
  its tooltip.
- **Settings** names the plan, and — where an administrator set a spending limit
  — what has been spent of it today, this week or this month. Only the periods
  that have a limit: an account with none is told nothing about what it costs.
- The **model menu** shows each model's name and comment (*Opus 5.5 — Ultra*).
- A spending limit reached answers with: *"Spending limit reached: your account
  may spend $5 a day. It starts over at midnight. An administrator can raise it."*

## How it is enforced

Everything is decided **on the server, from the account**, never from what the
browser says. The rules are written down as invariants
[F1 to F6](architecture/invariants.md#series-f-the-free-plan); in short:

- every route that resolves a text model for somebody goes through one function,
  `textTargetFor`, and on the free plan it answers the free profile or nothing;
- the paid generators (`/api/images/generate`, `/api/videos/generate`,
  `/api/video/variants`) refuse a free account at the door, with
  `code: "free-plan"`;
- the composition of a film (`/api/video/free/compose`) refuses it the drawn
  one (`look: "ultra"`) with the same code, and `/api/video/status` answers
  `ultraFilm: false` so no panel offers it. The door is the composition
  because it is the one call told which film to write: a scene already written
  does not say what it was asked to be;
- the limit answers `429` with `code: "free-quota"`;
- a spending limit answers `429` with `code: "spend-limit"` and the period, at
  the model proxy, in front of the paid generators and in front of the server's
  own model routes (Muse, films) — the latter only when the instance's model
  answers, never on the person's own key.

`server/plan-routes.test.js` proves it on a real server: two fake providers on
loopback, one standing for the paid model and one for the free model, and a count
of what each one received.

## Limits

- **In `npm run dev`, Vite serves the model proxy itself**, without accounts, so
  the plan does not apply to generations there. Check the free plan against a
  production build — the same caveat as [the admin dashboard](admin-dashboard.md).
- The plan does not make a key free. See [step 1](#1-a-model-that-costs-nothing).
- Open sign-ups invite people to make several accounts to get several days'
  worth. The limit is a fairness rule between honest accounts, not a wall
  against a determined one; closing sign-ups is.
