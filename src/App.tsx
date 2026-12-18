import { useEffect, useRef, useState } from 'react'
import { discardPendingSave, emptyProjectsToDelete, flushPendingSave, isEmptyProject, shownProjectName, useProjects } from './lib/project'
import { loadTheme, nextTheme, saveTheme, type Theme } from './lib/theme'
import { api, planOfAccount, type AuthUser } from './lib/api'
import { FreePlanWelcome, PlanBadge } from './components/PlanBadge'
import { buildFolderTree, placeOf } from './lib/folderTree'
import { autoFilingAvailable, fileProjects, foldersForFiling, projectForFiling } from './lib/projectFolders'
import { loadSettings } from './lib/settings'
import { enableSync, installUnloadGuard, pushNow, reconcileOnLogin } from './lib/sync'
import { forgetAccountData } from './lib/localOwner'
import { checkSsoReturn, cleanSsoQueryParams } from './lib/sso'
import { rememberLinkNotice, takeKosmyReturn } from './lib/kosmyBoard'
import { loadMuseConfig, setMuseVideoPin, type MuseVideoPin } from './lib/muse'
import { videoPosterUrl } from './lib/videoLibrary'
import ProjectsHome from './components/ProjectsHome'
import ProjectView from './components/ProjectView'
import SettingsPanel from './components/SettingsPanel'
import DesignPanel from './components/DesignPanel'
import AuthModal from './components/AuthModal'
import AdminDashboard from './components/admin/AdminDashboard'
import Bibliotheque from './components/Bibliotheque'
import { SaveTemplateDialog } from './components/DesignModels'
import { projectFromTemplate, type ProjectTemplate } from './lib/templates'
import type { DesignEntry } from './lib/design'
import SyncIndicator from './components/SyncIndicator'
import MaintenanceBanner from './components/MaintenanceBanner'
import AnnouncementBanner from './components/AnnouncementBanner'
import { beatNow, startPresence } from './lib/presence'
import SharedScreen from './components/SharedScreen'
import ReviewPage from './components/ReviewPage'
import ReviewStatusPill from './components/ReviewStatusPill'
import { reviewTokenFromLocation } from './lib/review'
import { useReviewState } from './lib/useReviewState'
import { shareTokenFromLocation } from './lib/share'
import { projectLinkFromLocation, rememberProjectLink, takeProjectLink } from './lib/projectLink'
import ConnectConsent, { connectIdFromLocation, peekConnect, rememberConnect, takeConnect } from './components/ConnectConsent'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Button, ButtonLink, Icon, IconButton, Modal } from './ui'
import { useT, type TranslationKey } from './i18n'
import { navigationHold } from './lib/navigationHold'
import { DOCS_URL } from './lib/docsUrl'

type Route = 'home' | 'project' | 'design' | 'settings' | 'admin' | 'media'

const ROUTES: readonly Route[] = ['home', 'project', 'design', 'settings', 'admin', 'media']

/** What Mocky keeps in `history.state`: where it was, and how deep in this tab. */
interface HistoryEntry {
  route: Route
  activeId: string | null
  /** 0 for the tab's first entry; the in-app Back steps history only above it. */
  idx: number
}

/**
 * Read an entry back, or null when the state is not ours. `history.state` is
 * whatever the last writer left — the SSO return clears it to `{}`, a project
 * link to `null` — so it is checked field by field rather than trusted.
 */
function readHistoryEntry(state: unknown): HistoryEntry | null {
  const m = (state as { mocky?: Partial<HistoryEntry> } | null)?.mocky
  if (!m || !ROUTES.includes(m.route as Route)) return null
  return {
    route: m.route as Route,
    activeId: typeof m.activeId === 'string' ? m.activeId : null,
    idx: typeof m.idx === 'number' && m.idx >= 0 ? m.idx : 0,
  }
}

/**
 * Marks that this tab has already reloaded to pick up a merge. Per-tab and
 * per-session, which is exactly the scope of the loop it guards against.
 */
const RECONCILE_RELOAD_KEY = 'mocky.reconcileReload.v1'

/**
 * Reload so the running stores pick up what `reconcileOnLogin` just merged into
 * localStorage — at most once, and never with a stale save still queued.
 *
 * Both precautions exist because this reload used to be unbounded. A save
 * queued by `useProjects` at mount still held the array as it was BEFORE the
 * merge, and its flush is registered on `beforeunload` with capture — so it ran
 * during this very reload and wrote the pre-merge array back over the merged
 * one. The next load then found the same difference and reloaded again, several
 * times a second, forever. A fresh origin hits it on the first visit: empty
 * localStorage on one side, every project the account owns on the other.
 */
function reloadForMergedData(): boolean {
  discardPendingSave()
  try {
    if (sessionStorage.getItem(RECONCILE_RELOAD_KEY)) {
      // We already reloaded once for this and it did not settle. Reloading
      // again would spin; the merged data is in localStorage either way, and
      // the next navigation picks it up.
      console.warn('[mocky] reconcile still reports changes after a reload — not reloading again')
      return false
    }
    sessionStorage.setItem(RECONCILE_RELOAD_KEY, '1')
  } catch {
    /* No sessionStorage (private mode). Reload anyway — the loop is the rarer risk. */
  }
  window.location.reload()
  return true
}

/**
 * The browser held ANOTHER account's copy, and `reconcileOnLogin` just forgot
 * it. The running stores still hold it, so this reload is not optional — the
 * once-per-session guard above does not apply: staying would let the next save
 * write the other account's projects back, into this one.
 */
function reloadForAnotherAccount(): void {
  discardPendingSave()
  clearReconcileReloadMark()
  window.location.reload()
}

/** Called once a load settles, so a genuine later merge can reload again. */
function clearReconcileReloadMark(): void {
  try {
    sessionStorage.removeItem(RECONCILE_RELOAD_KEY)
  } catch {
    /* ignore */
  }
}

export default function App() {
  /**
   * A share link short-circuits the whole application.
   *
   * Read once, before any hook that loads projects, opens the account modal or
   * arms the sync loop — none of which a phone scanning a QR code should
   * trigger. Computed at module scope of the render rather than in state: the
   * URL cannot change without a navigation, and a state round-trip would flash
   * the sign-in modal before the viewer appeared.
   */
  const shareToken = shareTokenFromLocation()
  if (shareToken) return <SharedScreen token={shareToken} />
  // A review link, for the same reasons: the client has no account (server/reviews.js).
  const reviewToken = reviewTokenFromLocation()
  if (reviewToken) return <ReviewPage token={reviewToken} />
  return <MockyApp />
}

function MockyApp() {
  const t = useT()
  const {
    projects,
    createProject,
    addProject,
    deleteProject,
    renameProject,
    folders,
    seedDefaultFolders,
    createFolder,
    moveFolder,
    moveProjects,
    deleteFolder,
    setProjectDesign,
    setProjectUltra,
    renameFolder,
    addScreen,
    updateScreen,
    removeScreen,
    setReferenceScreen,
    setProjectBranch,
    restoreProjectVersion,
    setProjectScenarios,
    setProjectCampaign,
    setProjectIllustration,
    setProjectPublication,
    setProjectUseBrand,
    setProjectCreative,
    setProjectCreations,
    setProjectTemplateLink,
    setProjectRules,
    setProjectAnalysis,
  } = useProjects()
  const [route, setRoute] = useState<Route>('home')
  /** DESIGN.md shown over the current project, without leaving it. */
  const [designOverlay, setDesignOverlay] = useState(false)
  /** Bumped on close so the project below re-reads the file it may have edited. */
  const [designNonce, setDesignNonce] = useState(0)
  const [activeId, setActiveId] = useState<string | null>(null)
  /*
   * A `/p/<project>?screen=<screen>` link (lib/projectLink.ts), lifted out of
   * the address bar on the first render and kept in this tab until the account
   * is known: signing in — through SSO or the first-load reload — would lose
   * the URL. The address goes back to `/` at once, so a later reload lands
   * where any other reload does instead of following the link a second time.
   */
  useState(() => {
    const link = projectLinkFromLocation()
    if (link) {
      rememberProjectLink(link)
      window.history.replaceState(null, '', '/')
    }
    return null
  })
  /** The account's projects are the merged ones: a link can be checked against them. */
  const [dataReady, setDataReady] = useState(false)
  /** The screen a link pointed at, for the project it pointed into. */
  const [linkFocus, setLinkFocus] = useState<{ projectId: string; screenId?: string } | null>(null)
  /** A link to a project this account does not have. */
  const [linkMissing, setLinkMissing] = useState(false)
  /*
   * An assistant asking to connect (`/connect/<id>`, components/ConnectConsent).
   * Lifted out of the address bar like a project link, and kept in this tab
   * until the person is signed in: SSO comes back on `/`.
   */
  const [connectId, setConnectId] = useState<string | null>(() => {
    const id = connectIdFromLocation()
    if (id) {
      rememberConnect(id)
      window.history.replaceState(null, '', '/')
      return id
    }
    return peekConnect()
  })
  const [editingName, setEditingName] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [theme, setThemeState] = useState<Theme>(() => loadTheme())
  const [account, setAccount] = useState<AuthUser | null>(null)
  /** Every project's approval status, for the cards and the project's badge. */
  const reviewStates = useReviewState(Boolean(account))
  const [authOpen, setAuthOpen] = useState(false)
  /** The folded masthead, below md. See the `md:hidden` nav further down. */
  const [menuOpen, setMenuOpen] = useState(false)
  /** The project whose "Save as template" dialog is open, from the home page. */
  const [templateFor, setTemplateFor] = useState<string | null>(null)
  const [ssoError, setSsoError] = useState<string | null>(null)
  /** The sequence Muse will use for the hero, mirrored from the Muse settings. */
  const [videoPin, setVideoPin] = useState<MuseVideoPin | null>(() => loadMuseConfig().videoPin)
  const authCheckedRef = useRef(false)

  // On startup: if we're returning from a Dashy SSO redirect, validate the
  // state, then restore the session (the backend just set the cookie) and
  // reconcile with the server. Otherwise just restore any existing session.
  useEffect(() => {
    const returned = checkSsoReturn()
    const hadSsoReturn = returned.ok || (!returned.ok && returned.error !== 'no-sso-param')
    if (hadSsoReturn) {
      if (!returned.ok) setSsoError(returned.error)
      cleanSsoQueryParams()
    }
    // Back from Kosmy Board (lib/kosmyBoard.ts): a refused sign-in is said in the
    // sign-in box, a link (or a refused one) in Settings, where it was asked for.
    const kosmy = takeKosmyReturn()
    if (kosmy?.kind === 'error') setSsoError(`kosmy:${kosmy.reason}`)
    if (kosmy && kosmy.kind !== 'error') rememberLinkNotice(kosmy)

    api
      .me()
      .then(async (user) => {
        setAccount(user)
        if (!user) {
          setAuthOpen(true)
        } else {
          // Signed in already, yet the Board's sign-in was refused (another
          // account, not linked…): the sign-in box is where that is explained.
          if (kosmy?.kind === 'error') setAuthOpen(true)
          if (kosmy && kosmy.kind !== 'error') navigate('settings')
          // Reconcile BEFORE arming sync, not after. Armed first, the empty
          // array `useProjects` reads at mount could be pushed to the server
          // before the server's own copy had even been read — and on a fresh
          // origin that means replacing every project the account owns with [].
          const changed = await reconcileOnLogin(user.id)
          if (changed === 'switched') return reloadForAnotherAccount()
          enableSync(true, user.id)
          if (!changed) clearReconcileReloadMark()
          if (!changed || !reloadForMergedData()) setDataReady(true)
        }
      })
      .catch(() => {
        setAccount(null)
        setAuthOpen(true)
        // SSO return but no session → surface the problem in the auth modal.
        if (hadSsoReturn) {
          if (returned.ok) setSsoError('session-not-set')
        }
      })
      .finally(() => {
        authCheckedRef.current = true
      })
  }, [])

  useEffect(() => installUnloadGuard(), [])

  /**
   * Admin → Activity's "who is here, and where". Beats only while signed in,
   * and reports the ROUTE, never what is open in it. A ref, so a navigation
   * does not restart the timer — it sends one beat instead, below.
   */
  const routeRef = useRef(route)
  routeRef.current = route
  const signedIn = account?.username ?? null
  useEffect(() => {
    if (!signedIn) return
    return startPresence(() => routeRef.current)
  }, [signedIn])
  useEffect(() => {
    beatNow()
  }, [route])

  /**
   * The browser's own ctrl/⌘+wheel page zoom, refused across the whole app.
   *
   * The canvas already cancels it over the grid, which left the worse half of
   * the problem: a pinch that starts a few pixels outside — over the composer,
   * the toolbar, a panel — silently rescales Mocky's entire interface instead.
   * The board then appears to have moved, because everything around it did, and
   * the only way back is the browser's own zoom reset, which most people do not
   * think to look for.
   *
   * Only the modified wheel is taken. A plain wheel still scrolls every panel,
   * list and dialog normally, which is why this cannot simply cancel `wheel`.
   * Keyboard zoom (ctrl+plus) is deliberately left alone: it is deliberate, it
   * is reversible by the same keys, and taking it would remove the browser
   * accessibility control rather than an accident.
   */
  useEffect(() => {
    function refusePageZoom(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) e.preventDefault()
    }
    window.addEventListener('wheel', refusePageZoom, { passive: false })
    return () => window.removeEventListener('wheel', refusePageZoom)
  }, [])

  /**
   * Sign out, and forget this browser's copy of the account (lib/localOwner.ts).
   * It used to stay — "your projects stay on this device" — and the next person
   * to sign in on the same computer had it merged into their own account.
   * What this tab has not pushed yet goes up first; the reload empties the
   * running stores, which still hold every project.
   */
  async function logout() {
    flushPendingSave()
    try {
      await pushNow()
    } catch {
      if (!confirm(t('account.signOutUnsynced'))) return
    }
    try {
      await api.logout()
    } catch {
      /* ignore */
    }
    enableSync(false)
    discardPendingSave()
    forgetAccountData()
    window.location.reload()
  }

  function toggleTheme() {
    const next: Theme = nextTheme(theme)
    setThemeState(next)
    saveTheme(next)
  }

  const activeProject = projects.find((p) => p.id === activeId) ?? null
  /**
   * Inside a project the bar becomes the reference's workspace bar: full width,
   * the wordmark as wide as the creation column under it, a breadcrumb, and the
   * project's own tools (portalled in by ProjectView) where the site navigation
   * was — the navigation is one click away, on the wordmark or "Projets".
   */
  const inProject = route === 'project' && !!activeProject

  /** The projects this tab has opened: an empty one among them is deleted as soon as it is left. */
  const openedHere = useRef(new Set<string>())
  function openProject(id: string) {
    openedHere.current.add(id)
    setActiveId(id)
    setRoute('project')
  }

  /**
   * The projects this tab created at the top of the shelf: the ones filed on
   * their own once their first screen exists (lib/projectFolders.ts). Not one
   * made inside a folder — its owner already said where it goes.
   */
  const toFile = useRef(new Set<string>())
  function newProject(folderId?: string | null) {
    const id = createProject(undefined, folderId)
    if (!folderId) toFile.current.add(id)
    openProject(id)
  }

  /**
   * The folder the projects page was last looking at, when it still exists —
   * where a project started from Media → Design goes. Read from the key
   * ProjectsHome keeps it under (`mocky.home.folder`, its CWD_KEY), per tab.
   */
  function homeFolder(): string | null {
    try {
      const id = sessionStorage.getItem('mocky.home.folder')
      return id && folders.some((f) => f.id === id) ? id : null
    } catch {
      return null
    }
  }

  /** Media → Design: a new project that starts under a saved direction. */
  function newProjectWithDirection(entry: DesignEntry) {
    const folderId = homeFolder()
    const id = createProject(undefined, folderId)
    if (!folderId) toFile.current.add(id)
    setProjectDesign(id, entry.markdown)
    openProject(id)
  }

  /** Media → Design: a new project made from a template (lib/templates.ts), opened. */
  function newProjectFromTemplate(template: ProjectTemplate) {
    const folderId = homeFolder()
    const project = projectFromTemplate(template, {
      folderId,
      folderLabel: folderId ? folders.find((f) => f.id === folderId)?.name : undefined,
    })
    addProject(project)
    openProject(project.id)
  }

  /**
   * Media → Design → Edit: the template opened as a project that remembers it
   * (`templateId`), where "Update the template" writes it back. The same
   * project again when one already edits it, so a second click does not leave
   * two drafts of one template to choose between.
   */
  function editTemplate(template: ProjectTemplate) {
    const open = projects.find((p) => p.templateId === template.id)
    if (open) return openProject(open.id)
    const folderId = homeFolder()
    const project = projectFromTemplate(template, {
      folderId,
      folderLabel: folderId ? folders.find((f) => f.id === folderId)?.name : undefined,
      editing: true,
    })
    addProject(project)
    openProject(project.id)
  }

  // Follow a waiting project link once the projects are the merged ones —
  // before that, a project that exists only on the server would read as absent.
  // Same words for "someone else's" and "no such project" (lib/projectLink.ts).
  useEffect(() => {
    if (!dataReady) return
    const link = takeProjectLink()
    if (!link) return
    if (projects.some((p) => p.id === link.projectId)) {
      setLinkFocus(link)
      openProject(link.projectId)
    } else {
      setLinkMissing(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataReady])

  /**
   * The one door every navigation goes through.
   *
   * There are nine `setRoute` calls in this file — the logo, five header tabs,
   * the folded mobile menu, the project's own Back button, and two that ENTER a
   * project. Guarding one of them (Back) left the other eight silently
   * discarding work in flight, which is exactly what happened: a Motion film
   * was composing, the user clicked the Mocky logo, and everything died with no
   * dialog.
   *
   * The hold lives in a module rather than here or in ProjectView, because the
   * work is started in one component and abandoned from another. See
   * `lib/navigationHold`.
   *
   * Only LEAVING asks. Entering a project, or clicking the tab you are already
   * on, cannot lose anything — and a dialog that fires when nothing is at stake
   * is how people learn to click through dialogs.
   */
  function navigate(next: Route) {
    if (next !== route) {
      const held = navigationHold()
      if (held && !window.confirm(t(held as TranslationKey))) return
    }
    setRoute(next)
  }

  function goHome() {
    navigate('home')
  }

  /*
   * Empty projects are deleted, not kept (lib/project.ts, `isEmptyProject`).
   * Run whenever the place changes: leaving a project that never got a screen
   * removes it at once; one left by another tab, another device or an
   * assistant is removed once nobody has touched it for an hour. A tombstone,
   * like every deletion — a screen written into it later, anywhere, is newer
   * and brings it back (lib/merge.ts).
   *
   * Only once the server's copy is in hand: before that, `projects` is what
   * this browser happened to remember.
   */
  useEffect(() => {
    if (!dataReady) return
    const gone = emptyProjectsToDelete(projects, {
      openId: route === 'project' ? activeId : null,
      openedHere: openedHere.current,
      now: Date.now(),
    })
    for (const id of gone) {
      openedHere.current.delete(id)
      deleteProject(id)
    }
    if (activeId && gone.includes(activeId)) setActiveId(null)
  }, [dataReady, route, activeId, projects, deleteProject])

  /*
   * The default folders — Social media, Work, Personal, in the reader's
   * language (lib/folderTree.ts) — given to an account that never had them,
   * once the server's copy is in hand: before that, this browser does not know
   * which ones its owner deleted elsewhere.
   */
  useEffect(() => {
    if (dataReady) seedDefaultFolders()
  }, [dataReady, seedDefaultFolders])

  /*
   * A new project files itself (server/decision/folders.js) once it has its
   * first screen — before, it has nothing to be judged on. Only on an account
   * with a decision model (`autoFilingAvailable`), asked once; and only once
   * per project, whatever the answer: "none" is an answer, and a project left
   * at the top is its owner's to file.
   */
  const [autoFiling, setAutoFiling] = useState(false)
  useEffect(() => {
    if (!dataReady) return
    const ac = new AbortController()
    autoFilingAvailable(ac.signal).then((ok) => !ac.signal.aborted && setAutoFiling(ok))
    return () => ac.abort()
  }, [dataReady])
  useEffect(() => {
    if (!autoFiling || !folders.length) return
    const ready = projects.filter((p) => toFile.current.has(p.id) && p.screens.length > 0)
    if (!ready.length) return
    const tree = buildFolderTree(folders)
    for (const p of ready) {
      toFile.current.delete(p.id)
      // Filed by hand meanwhile: its owner answered first.
      if (placeOf(p, tree)) continue
      fileProjects({ projects: [projectForFiling(p)], folders: foldersForFiling(tree), auto: true }, loadSettings())
        .then((filed) => {
          for (const f of filed) {
            // Still at the top when the answer comes back, or it is left alone.
            const now = projectsRef.current.find((x) => x.id === f.project)
            if (now && !placeOf(now, buildFolderTree(foldersRef.current))) moveProjects([f.project], f.folder)
          }
        })
        .catch(() => {
          /* unfiled is where it already is */
        })
    }
  }, [autoFiling, folders, projects, moveProjects])

  /**
   * "File automatically" on the projects page: the projects at the top, the
   * most recent first, asked on every account (the text model stands in for a
   * missing decision model). Answers how many were filed.
   */
  async function autoFileTop(): Promise<number> {
    const tree = buildFolderTree(folders)
    const top = projects
      .filter((p) => !placeOf(p, tree) && !isEmptyProject(p))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, 12)
    if (!top.length || !tree.all.length) return 0
    const filed = await fileProjects({ projects: top.map(projectForFiling), folders: foldersForFiling(tree), auto: false }, loadSettings())
    const byFolder = new Map<string, string[]>()
    for (const f of filed) byFolder.set(f.folder, [...(byFolder.get(f.folder) ?? []), f.project])
    for (const [folder, ids] of byFolder) moveProjects(ids, folder)
    return filed.length
  }

  /*
   * The browser's history, one entry per ROUTE.
   *
   * Mocky routes in state and the address stays `/`, so the history held one
   * entry for the whole app: on Android, the back gesture from Settings, Admin
   * or a project left Mocky for whatever page came before it — the one control
   * every phone has, and it did the one thing nobody meant. Now every route
   * change pushes an entry (the address unchanged, so a reload, `/r/<token>`
   * and `/connect/<id>` read exactly what they read before), and `popstate`
   * walks back through them.
   *
   * Pushed from an effect on the state rather than inside `navigate`, because
   * not every route change goes through `navigate` — entering a project, the
   * breadcrumb — and an entry missed is a back gesture that skips a page. A
   * change of `activeId` alone (deleting the open project from home) REPLACES:
   * an entry that looks identical to the one under it is a back that does
   * nothing visible. The effect compares against `history.state` first, which
   * is what stops a `popstate` from pushing the entry it just arrived at.
   *
   * Admin's panels and Settings' sections do not push. Eleven panels opened in
   * a row would be eleven backs to leave Admin, and the in-app Back button
   * below, which steps the same history, would then step panels too.
   */
  const activeIdRef = useRef(activeId)
  activeIdRef.current = activeId
  const projectsRef = useRef(projects)
  projectsRef.current = projects
  const foldersRef = useRef(folders)
  foldersRef.current = folders
  const historyMounted = useRef(false)
  useEffect(() => {
    const here = { route, activeId }
    const cur = readHistoryEntry(window.history.state)
    // The first run REPLACES whatever entry the tab is on: after a reload it
    // may still carry an entry from before, and pushing over it would put a
    // page the user already left one back gesture away.
    if (!historyMounted.current) {
      historyMounted.current = true
      window.history.replaceState({ mocky: { ...here, idx: cur?.idx ?? 0 } }, '')
      return
    }
    if (cur && cur.route === route && cur.activeId === activeId) return
    if (cur && cur.route !== route) {
      window.history.pushState({ mocky: { ...here, idx: cur.idx + 1 } }, '')
    } else {
      window.history.replaceState({ mocky: { ...here, idx: cur?.idx ?? 0 } }, '')
    }
  }, [route, activeId])

  useEffect(() => {
    function onPop(e: PopStateEvent) {
      const entry = readHistoryEntry(e.state)
      if (!entry) return
      const was = { route: routeRef.current, activeId: activeIdRef.current }
      if (entry.route === was.route && entry.activeId === was.activeId) return
      // The same question `navigate` asks, because a back gesture is a
      // navigation like any other — and the one most likely to be made without
      // looking. Refused, the browser has already stepped back, so the page we
      // stay on is put back on top of it.
      if (entry.route !== was.route) {
        const held = navigationHold()
        if (held && !window.confirm(t(held as TranslationKey))) {
          window.history.pushState({ mocky: { ...was, idx: entry.idx + 1 } }, '')
          return
        }
      }
      // A project deleted since its entry was pushed: home, rather than the
      // "no project selected" page with nothing to do on it.
      const gone = entry.route === 'project' && !projectsRef.current.some((p) => p.id === entry.activeId)
      setMenuOpen(false)
      setActiveId(entry.activeId)
      setRoute(gone ? 'home' : entry.route)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [t])

  /**
   * The in-app Back of Settings and Admin, below md.
   *
   * It steps the browser's history when there is an entry of ours behind this
   * one, so the button and the Android back gesture are the same action and
   * cannot disagree about where "back" is. With nothing behind (the tab was
   * opened on this page), it goes where back would most plausibly have led:
   * the open project, or the projects.
   */
  function goBack() {
    const cur = readHistoryEntry(window.history.state)
    if (cur && cur.idx > 0) window.history.back()
    else navigate(activeProject ? 'project' : 'home')
  }

  /**
   * Navigate from the folded masthead.
   *
   * Closing the sheet is not cosmetic: it is a `Modal`, so it holds the focus
   * trap and `body { overflow: hidden }` for as long as it is mounted. A menu
   * entry that changed the route and left itself open would hand the user a new
   * page they could neither scroll nor tab into.
   */
  function goRoute(next: Route) {
    // The sheet closes only if the navigation actually happened — leaving it
    // open over a page the user chose to stay on would be the same trap this
    // function's own comment describes, one refusal later.
    const was = route
    navigate(next)
    if (was !== next) setMenuOpen(false)
  }

  return (
    // Inside a project the window is the workspace: exactly one screen high,
    // the area under the bar taking the rest. It was `100vh - 57px` on the
    // project's side, and any banner or a bar a pixel taller than 57 put a
    // scrollbar on the whole page.
    //
    // The DYNAMIC viewport, not `100vh`. On Android Chrome `100vh` is the
    // viewport with the URL bar retracted, so while the bar is showing the
    // workspace is taller than the window: the first composer's scroll area
    // ended ~270px above the visible bottom, under a black band that never
    // moved — and opening the library or the keyboard made it worse. `dvh`
    // follows the bar; `h-screen` stays as the fallback for a browser without it.
    //
    // `overflow-x-clip` on Settings and Admin: a page wider than the screen is
    // what made Android zoom the whole document out, after which the folded
    // menu — `position: fixed`, laid out against that wider viewport — opened
    // half off screen and had to be pinched back. `clip` and not `hidden`
    // because `hidden` makes a scroll container, and the admin's sticky section
    // bar would then stick to nothing.
    <div
      className={`${
        inProject
          ? 'flex h-screen flex-col overflow-hidden supports-[height:100dvh]:h-dvh'
          : `min-h-screen supports-[height:100dvh]:min-h-dvh ${route === 'settings' || route === 'admin' ? 'overflow-x-clip' : ''}`
      } bg-sunken text-ink`}
    >
      {/* The top bar: the wordmark, the navigation, the account — then it gets
          out of the way. */}
      <header className="rule-double bg-surface">
        <div className={inProject ? 'flex items-center gap-3 px-4 py-2.5' : 'page flex items-center gap-3 py-2.5'}>
          <button
            type="button"
            onClick={goHome}
            // 284 = the 300px creation column less this bar's own 16px gutter,
            // so the breadcrumb starts where the canvas does. From xl only:
            // narrower, the project's tools need that room and the name went.
            className={`flex items-center gap-2.5 ${inProject ? 'xl:w-[284px] xl:shrink-0' : ''}`}
            title={t('nav.backHome')}
          >
            {/*
              The mark, beside the name.
              `alt=""` and aria-hidden on purpose: the wordmark next to it
              already says "Mocky" in text, and a screen reader announcing the
              name twice is worse than not announcing the image at all. The
              button carries its own title.

              28px, and no larger. This row overflowed by 260px at 390px until
              an hour ago and still has to hold seven nav entries at 768; the
              mark is 22kB of 128px artwork — the same file the documentation
              sidebar uses — so it is sized down here rather than shipped twice
              at two resolutions.

              `shrink-0` because it is the one item in this row that must never
              give way: a squashed logo reads as a rendering bug, whereas a
              truncated project name reads as a truncated project name.
            */}
            <img
              src="/logo.png"
              alt=""
              aria-hidden
              width={28}
              height={28}
              className="h-7 w-7 shrink-0"
            />
            {/* Baseline is restored INSIDE the text pair. The button itself now
                centres, because an image has no baseline worth aligning to —
                left on `items-baseline` the mark sat on the serif's baseline
                and hung a third of its height below the row. */}
            <span className="flex items-baseline gap-2.5">
              {/* Lower-case, as the reference draws it. */}
              <span className="masthead text-h2 leading-none">mocky</span>
              {/* `lg`, and the mark beside it is what moved this from `md`.
                  The tagline is 67px of brand that nothing needs; it was already
                  held back to `md` because restoring it at 640px made 640–740px
                  worse rather than better. At `md` exactly — where the seven-item
                  nav returns — the row now holds the mark as well and had 13px
                  left, which the project breadcrumb then truncated to almost
                  nothing. Between 768 and 1024 the logo says "Mocky" perfectly
                  well on its own, so the words wait for room that actually
                  exists. */}
              {!inProject && <span className="kicker hidden lg:inline">{t('nav.tagline')}</span>}
            </span>
          </button>

          {/* Project breadcrumb.
              `min-w-0` because a flex item refuses to shrink below its content
              by default: without it the project name pushed the nav off the
              right edge instead of giving way to it. */}
          {activeProject && (
            <div className="flex min-w-0 items-center gap-2">
              {inProject && (
                <button
                  type="button"
                  onClick={goHome}
                  className="hidden text-body text-ink-muted transition hover:text-ink xl:inline"
                >
                  {t('workspace.projects')}
                </button>
              )}
              <span className="text-ink-faint">/</span>
              {editingName ? (
                <input
                  autoFocus
                  className="input py-1 text-body"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onBlur={() => {
                    renameProject(activeProject.id, draftName)
                    setEditingName(false)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      renameProject(activeProject.id, draftName)
                      setEditingName(false)
                    }
                    if (e.key === 'Escape') setEditingName(false)
                  }}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (route !== 'project') setRoute('project')
                    else {
                      setDraftName(activeProject.name)
                      setEditingName(true)
                    }
                  }}
                  // The only uncapped variable-width string in the masthead, and
                  // the reason a project called anything longer than a word used
                  // to shove the whole nav sideways. `truncate` also sets
                  // `overflow: hidden`, which is what lets this shrink past its
                  // own text when 40vw is still too much.
                  className="max-w-[40vw] truncate text-body font-medium text-ink-muted transition hover:text-ink"
                  title={route === 'project' ? t('projects.rename') : t('app.backToProject')}
                >
                  {shownProjectName(activeProject.name, t('projects.untitled'))}
                </button>
              )}
              {/* Shown once the project has been sent: a draft shows nothing,
                  like on the project cards. Hidden on a phone, where the
                  masthead has no room for it. */}
              {reviewStates.states[activeProject.id] && reviewStates.states[activeProject.id].status !== 'draft' && (
                <span className="hidden sm:inline-flex">
                  <ReviewStatusPill
                    status={reviewStates.states[activeProject.id].status}
                    unread={reviewStates.states[activeProject.id].unread}
                  />
                </span>
              )}
            </div>
          )}

          {/* The full masthead, from md up.
              Below that it does not fit and never did: measured at 390px the
              row ran ~260px past the right edge, which put Réglages, Docs, the
              theme toggle and the entire account entry outside the document
              with nothing to scroll them back in. The breakpoint is md and not
              sm because the overflow is still real at 741px — sm would have
              declared the problem solved 100px early. */}
          <nav className="ml-auto hidden items-center gap-1 md:flex">
            <SyncIndicator />
            {/* ProjectView renders its tools here (createPortal). Present only
                inside a project, where it replaces the site navigation. */}
            {inProject && <div id="mocky-project-bar" className="ml-2 flex items-center" />}
            {!inProject && (
              <>
                <HeaderTab active={route === 'home'} onClick={goHome}>
                  {t('nav.home')}
                </HeaderTab>
                <HeaderTab active={route === 'design'} onClick={() => navigate('design')}>
                  {t('nav.design')}
                </HeaderTab>
                <HeaderTab active={route === 'media'} onClick={() => navigate('media')}>
                  {t('nav.media')}
                </HeaderTab>
                <HeaderTab active={route === 'settings'} onClick={() => navigate('settings')}>
                  {t('nav.settings')}
                </HeaderTab>
                {account?.role === 'admin' && (
                  <HeaderTab active={route === 'admin'} onClick={() => navigate('admin')}>
                    {t('nav.admin')}
                  </HeaderTab>
                )}
              </>
            )}
            {/* An administrator testing the free plan is told so on every page:
                a forgotten switch reads as a broken instance — a weaker model, a
                daily limit, no AI pictures — on the account that is meant to
                notice when something is broken. */}
            {account?.role === 'admin' && planOfAccount(account) !== 'plus' && (
              <span
                title={t('plan.testBadgeTitle')}
                className="ml-1 bg-ok/10 px-2 py-0.5 text-caption font-semibold uppercase text-ok"
              >
                {t('plan.testBadgeOf', { plan: t(`plan.${planOfAccount(account)}`) })}
              </span>
            )}
            {/* The account's plan, in sight from the home page on (PlanBadge
                says why). Not inside a project, where the bar belongs to the
                project's tools; not beside the test badge, which already names
                the plan an administrator is trying. */}
            {account && !inProject && !(account.role === 'admin' && planOfAccount(account) !== 'plus') && (
              <PlanBadge plan={planOfAccount(account)} className="ml-1" />
            )}
            {!inProject && (
              <HeaderLink href={DOCS_URL} title={t('nav.docsHint')}>
                {t('nav.docs')}
              </HeaderLink>
            )}
            <IconButton
              label={theme === 'dark' ? t('theme.toPaper') : t('theme.toInk')}
              variant="quiet"
              onClick={toggleTheme}
              className="ml-1"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </IconButton>
            {account ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (confirm(t('account.signOutConfirm', { name: account.username }))) logout()
                }}
                className="ml-1"
                title={t('account.signedInAs')}
              >
                {/* Square, like everything else here. `rounded-full` is the
                    design system's one exception and it is meant for status
                    dots — an avatar in a circle would be the only round thing
                    on a page built out of rules and rectangles. */}
                {api.avatarUrl(account) ? (
                  <img
                    src={api.avatarUrl(account) as string}
                    alt=""
                    className="h-5 w-5 shrink-0 border border-line-soft object-cover"
                  />
                ) : (
                  <Icon name="user" size={16} />
                )}
                {/* The name is the bar's last luxury: in a project the tools need the room. */}
                {!inProject && <span className="max-w-[100px] truncate">{account.username}</span>}
              </Button>
            ) : (
              <Button
                variant="quiet"
                size="sm"
                onClick={() => setAuthOpen(true)}
                className="ml-1"
                title={t('app.signInHint')}
              >
                {t('account.signIn')}
              </Button>
            )}
          </nav>

          {/* The folded masthead, below md.
              Three controls, no more: sync state (which shows itself only when
              something is wrong or in flight), the theme, and one way in to
              everything else. The two buttons are sized here rather than left
              to the primitive's 32px — a menu that hides seven destinations
              behind a target a finger cannot land on is the same bug moved.
              The `!` is load-bearing, not emphasis: Tailwind emits these
              utilities in LEXICOGRAPHIC order, so `.w-8` lands after `.w-11`
              and `.min-h-8` after `.min-h-11` in the stylesheet, and at equal
              specificity the primitive's own 32px would win. Read out of the
              built CSS rather than assumed — the plain classes were written
              first and measured 32px. `!px-0` inside IconButton is there for
              the same reason. */}
          <nav className="ml-auto flex items-center gap-1 md:hidden">
            <SyncIndicator />
            <IconButton
              label={theme === 'dark' ? t('theme.toPaper') : t('theme.toInk')}
              variant="quiet"
              onClick={toggleTheme}
              className="!min-h-11 !w-11"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </IconButton>
            <IconButton
              label={t('app.navMenu')}
              variant="quiet"
              onClick={() => setMenuOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              className="!min-h-11 !w-11"
            >
              <Icon name="more" />
            </IconButton>
          </nav>
        </div>
      </header>
      <MaintenanceBanner isAdmin={account?.role === 'admin'} />
      <AnnouncementBanner />

      {route === 'home' && linkMissing && (
        <div className="page pt-4" role="status">
          <p className="text-body text-ink-faint">
            {t('app.linkNotFound')}{' '}
            <button type="button" className="text-accent-ink hover:underline" onClick={() => setLinkMissing(false)}>
              {t('app.linkNotFoundDismiss')}
            </button>
          </p>
        </div>
      )}

      {route === 'home' && (
        <ProjectsHome
          // Never an empty one, even for the hour it may still be someone's.
          projects={projects.filter((p) => !isEmptyProject(p))}
          loading={!dataReady && Boolean(account)}
          onOpen={openProject}
          folders={folders}
          onCreate={newProject}
          onDelete={(id) => {
            deleteProject(id)
            if (id === activeId) setActiveId(null)
          }}
          onMoveProjects={moveProjects}
          onCreateFolder={createFolder}
          onRenameFolder={renameFolder}
          onMoveFolder={moveFolder}
          onDeleteFolder={deleteFolder}
          reviewStates={reviewStates.states}
          onSaveTemplate={setTemplateFor}
          plan={account ? planOfAccount(account) : undefined}
          onAutoFile={autoFileTop}
        />
      )}
      {/* The free plan's welcome, once per account — and not over a forced
          password change, which is the first thing that account has to do. */}
      {account?.freeNotice && !account.mustChangePassword && !authOpen && (
        <FreePlanWelcome
          onRead={() => {
            setAccount((a) => (a ? { ...a, freeNotice: false } : a))
            // Best effort: unsaved, it is simply said once more at the next load.
            api.freeNoticeSeen().catch(() => {})
          }}
        />
      )}
      {templateFor && projects.some((p) => p.id === templateFor) && (
        <SaveTemplateDialog
          project={projects.find((p) => p.id === templateFor) as (typeof projects)[number]}
          onClose={() => setTemplateFor(null)}
        />
      )}

      {route === 'project' && (
        // The rest of the window under the bar. It scrolls only for the first
        // composer of an empty project; the workspace itself never does.
        <div className="min-h-0 flex-1 overflow-y-auto">
        {activeProject ? (
          // Scoped boundary: a project whose data makes ProjectView throw must
          // not take the rest of the app down with it — you can still get back
          // to the other projects.
          <ErrorBoundary
            resetKey={activeProject.id}
            onReset={goHome}
            resetLabel={t('error.backToProjects')}
          >
          <ProjectView
            key={activeProject.id}
            project={activeProject}
            plan={planOfAccount(account)}
            libreAccess={account?.libre === true}
            onAddScreen={(screen, opts) => addScreen(activeProject.id, screen, opts)}
            onUpdateScreen={(sid, patch) => updateScreen(activeProject.id, sid, patch)}
            onRemoveScreen={(sid) => removeScreen(activeProject.id, sid)}
            onOpenSettings={() => navigate('settings')}
            onOpenDesign={() => setDesignOverlay(true)}
            designNonce={designNonce}
            onBack={goHome}
            onSetReference={(sid) => setReferenceScreen(activeProject.id, sid)}
            onRenameProject={(name) => renameProject(activeProject.id, name)}
            onSetDesign={(markdown, sync) => setProjectDesign(activeProject.id, markdown, sync)}
            onSetUltra={(ultra) => setProjectUltra(activeProject.id, ultra)}
            onRestoreVersion={(version) => restoreProjectVersion(activeProject.id, version)}
            onSetBranch={(branch) => setProjectBranch(activeProject.id, branch)}
            reviewState={reviewStates.states[activeProject.id]}
            onReviewChanged={() => void reviewStates.refresh()}
            onSetScenarios={(scenarios) => setProjectScenarios(activeProject.id, scenarios)}
            onSetCampaign={(campaign) => setProjectCampaign(activeProject.id, campaign)}
            onSetIllustration={(illustration) => setProjectIllustration(activeProject.id, illustration)}
            onSetPublication={(publication) => setProjectPublication(activeProject.id, publication)}
            onSetUseBrand={(on, brandId) => setProjectUseBrand(activeProject.id, on, brandId)}
            onSetCreative={(on) => setProjectCreative(activeProject.id, on)}
            onSetCreations={(on) => setProjectCreations(activeProject.id, on)}
            onSetTemplateLink={(templateId) => setProjectTemplateLink(activeProject.id, templateId)}
            onSetRules={(rules) => setProjectRules(activeProject.id, rules)}
            onSetAnalysis={(analysis) => setProjectAnalysis(activeProject.id, analysis)}
            allProjects={projects}
            onUpdateScreenIn={updateScreen}
            initialFocusScreenId={linkFocus?.projectId === activeProject.id ? linkFocus.screenId : undefined}
          />
          </ErrorBoundary>
        ) : (
          <div className="page py-16 text-center text-body text-ink-faint">
            {t('app.noProjectSelected')}{' '}
            <button type="button" className="text-accent-ink hover:underline" onClick={goHome}>
              {t('error.backToProjects')}
            </button>
          </div>
        )}
        </div>
      )}

      {route === 'design' && (
        <main className="page py-10">
          <DesignPanel />
        </main>
      )}

      {/* DESIGN.md over the project instead of instead of it.
          Opened from the composer chip, the design-system frame or a screen's
          menu — all three used to change route, which unmounts ProjectView and
          takes the canvas position, the selection, the composer's text and any
          generation in flight with it. The header tab still opens the full page
          for anyone who wants to sit and write in it. */}
      {designOverlay && (
        <Modal
          title="DESIGN.md"
          size="full"
          onClose={() => {
            setDesignOverlay(false)
            setDesignNonce((n) => n + 1)
          }}
        >
          <DesignPanel embedded />
        </Modal>
      )}
      {route === 'media' && (
        <Bibliotheque
          variant="page"
          onNewProjectWithDirection={newProjectWithDirection}
          onNewProjectFromTemplate={newProjectFromTemplate}
          onEditTemplate={editTemplate}
          projectId={activeProject?.id}
          projectNames={Object.fromEntries(projects.map((p) => [p.id, p.name]))}
          // Choosing a sequence here has no project to attach to, so it is
          // stored with the Muse settings: whichever project is opened next
          // finds it already chosen, and it survives a reload.
          pinnedVideo={videoPin}
          onPinVideo={(v) => {
            const pin: MuseVideoPin | null = v
              ? {
                  hash: v.hash,
                  frames: v.frames,
                  poster: videoPosterUrl(v.hash),
                  label: v.prompt.slice(0, 60),
                }
              : null
            setMuseVideoPin(pin)
            setVideoPin(pin)
          }}
        />
      )}
      {(route === 'settings' || route === 'admin') && <PageBack label={t('app.back')} onBack={goBack} />}
      {route === 'settings' && (
        // Tighter on a phone: 40px of air above a page whose first line is
        // already a heading is a third of the first screen spent on nothing.
        <main className="page py-4 md:py-10">
          <SettingsPanel />
        </main>
      )}
      {route === 'admin' &&
        (account?.role === 'admin' ? (
          <main className="page py-4 md:py-6">
            <AdminDashboard currentUsername={account.username} onAccountChange={setAccount} />
          </main>
        ) : (
          <div className="page py-16 text-center text-body text-ink-faint">{t('app.adminsOnly')}</div>
        ))}

      {/* Every masthead destination, as a list a thumb can hit.
          The account entry is not optional here. It is the only route back into
          an account — sign in when there is no session, sign out when there is —
          and a folded masthead that dropped it would leave anyone on a phone
          signed into a session they cannot leave, or out of one they cannot
          re-enter. It is last because it is the one that changes who you are,
          not where you are. */}
      {menuOpen && (
        <Modal title={t('app.navMenu')} size="sm" onClose={() => setMenuOpen(false)}>
          <nav className="flex flex-col gap-1">
            <MenuRow active={route === 'home'} onClick={() => goRoute('home')}>
              {t('nav.home')}
            </MenuRow>
            <MenuRow active={route === 'design'} onClick={() => goRoute('design')}>
              {t('nav.design')}
            </MenuRow>
            <MenuRow active={route === 'media'} onClick={() => goRoute('media')}>
              {t('nav.media')}
            </MenuRow>
            <MenuRow active={route === 'settings'} onClick={() => goRoute('settings')}>
              {t('nav.settings')}
            </MenuRow>
            {account?.role === 'admin' && (
              <MenuRow active={route === 'admin'} onClick={() => goRoute('admin')}>
                {t('nav.admin')}
                {planOfAccount(account) !== 'plus' && (
                  <span
                    title={t('plan.testBadgeTitle')}
                    className="ml-auto shrink-0 bg-ok/10 px-2 py-0.5 text-caption font-semibold uppercase text-ok"
                  >
                    {t('plan.testBadgeOf', { plan: t(`plan.${planOfAccount(account)}`) })}
                  </span>
                )}
              </MenuRow>
            )}
            {/* Still a real link, for the same reason HeaderLink is one: it
                leaves Mocky, and it can be long-pressed and opened in its own
                tab like anything else that does. */}
            <ButtonLink
              href={DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              variant="quiet"
              title={t('nav.docsHint')}
              className="!min-h-11 w-full !justify-start"
            >
              {t('nav.docs')}
            </ButtonLink>
            {account ? (
              <MenuRow
                title={t('account.signedInAs')}
                onClick={() => {
                  // Dismiss first: `confirm` blocks the main thread, and a
                  // native dialog stacked over our own reads as two questions.
                  setMenuOpen(false)
                  if (confirm(t('account.signOutConfirm', { name: account.username }))) logout()
                }}
              >
                {api.avatarUrl(account) ? (
                  <img
                    src={api.avatarUrl(account) as string}
                    alt=""
                    className="h-5 w-5 shrink-0 border border-line-soft object-cover"
                  />
                ) : (
                  <Icon name="user" size={16} />
                )}
                {/* Who you are and what tapping does, both stated. The masthead
                    button can lean on a `title` for the second half; a touch
                    target has no hover to reveal one. */}
                <span className="min-w-0 truncate">{account.username}</span>
                <span className="ml-auto shrink-0 text-ink-faint">{t('account.signOut')}</span>
              </MenuRow>
            ) : (
              <MenuRow
                title={t('app.signInHint')}
                onClick={() => {
                  setMenuOpen(false)
                  setAuthOpen(true)
                }}
              >
                <Icon name="user" size={16} />
                {t('account.signIn')}
              </MenuRow>
            )}
          </nav>
        </Modal>
      )}

      {account && connectId && (
        <ConnectConsent
          id={connectId}
          onDone={() => {
            takeConnect()
            setConnectId(null)
          }}
        />
      )}

      {authOpen && (
        <AuthModal
          initialError={ssoError}
          // Mocky requires an account: the server routes that hold projects,
          // images and Muse all need a session. The modal says so rather than
          // eating the click.
          dismissible={Boolean(account)}
          onClose={() => {
            setSsoError(null)
            if (account) setAuthOpen(false)
          }}
          onSignedIn={(user) => {
            setAccount(user)
            setAuthOpen(false)
            setSsoError(null)
            // Same ordering as the startup path above: merge first, arm sync
            // only once the server's copy is in hand. Off in between: the
            // session may be a DIFFERENT account than the one this tab synced.
            enableSync(false)
            reconcileOnLogin(user.id)
              .then((changed) => {
                if (changed === 'switched') return reloadForAnotherAccount()
                enableSync(true, user.id)
                if (!changed) clearReconcileReloadMark()
                if (!changed || !reloadForMergedData()) setDataReady(true)
              })
              .catch(() => {
                // Sync stays off rather than risking a push of a copy that was
                // never reconciled. The indicator already shows nothing is
                // syncing; a reload retries the whole sequence.
              })
          }}
        />
      )}
    </div>
  )
}

function HeaderTab({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  // Section labels of a paper: small caps, widely letterspaced, and the current
  // one marked by a rule under it rather than a filled pill.
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`kicker min-h-8 border-b-2 px-2.5 pt-1.5 transition ${
        active ? 'border-accent text-accent-ink' : 'border-transparent hover:text-ink'
      }`}
    >
      {children}
    </button>
  )
}

/**
 * One destination in the folded masthead.
 *
 * A row, not a dropdown line. {@link HeaderTab} is 32px tall, which is right for
 * a trackpad and eight pixels short of what a fingertip reliably lands on — so
 * rebuilding the same height inside a sheet would have moved the problem rather
 * than fixed it. `min-h-11` is that 44px floor, stated here rather than assumed,
 * because this menu is the only way to reach five of the app's six routes on a
 * phone and it cannot depend on a global rule staying in place.
 *
 * It wraps the primitive instead of hand-rolling a `<button>`: the variant, the
 * focus ring and any later touch-target floor all reach it that way. Both `!`
 * are load-bearing, and neither is emphasis. Tailwind emits `justify-center`
 * after `justify-start`, and `min-h-9` after `min-h-11` — it sorts these
 * lexicographically, not by value — so at equal specificity `Button`'s own
 * classes win, and this row was 36px tall and centred until the built CSS was
 * actually read.
 */
function MenuRow({
  active = false,
  onClick,
  title,
  children,
}: {
  active?: boolean
  onClick: () => void
  title?: string
  children: React.ReactNode
}) {
  return (
    <Button
      variant="quiet"
      active={active}
      // `active` alone would announce this as a pressed toggle. It is
      // navigation, and "current page" is the thing a screen reader is looking
      // for here — the same claim HeaderTab makes with the rule under it.
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      title={title}
      className="!min-h-11 w-full !justify-start"
    >
      {children}
    </Button>
  )
}

/**
 * "← Back", top left of Settings and Admin, below md only.
 *
 * On a desktop the masthead's tabs are always in view and the way back is the
 * tab you came from. On a phone those tabs are folded behind a menu, and the
 * two pages had no visible way out at all: the only exit was a sheet whose
 * entries do not say which one you came from. 44px for the same reason as
 * {@link MenuRow}; the `!` for the same lexicographic-order reason too.
 */
function PageBack({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <div className="page pt-3 md:hidden">
      <Button variant="quiet" size="sm" onClick={onBack} className="!min-h-11 -ml-2">
        <Icon name="chevronLeft" size={18} />
        {label}
      </Button>
    </div>
  )
}

/**
 * A masthead entry that leaves the app.
 *
 * The same section label as {@link HeaderTab}, but a real `<a>`: it can be
 * middle-clicked or copied, and a screen reader announces it as a link rather
 * than as a control that does something unstated. It never carries the active
 * rule, because it is never the page you are on.
 *
 * The small arrow is the one thing that distinguishes it from its neighbours,
 * and it earns its place: every other entry in this row switches a view inside
 * Mocky, this one opens another site in another tab.
 */
function HeaderLink({ href, title, children }: { href: string; title?: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      // Without `noopener`, the page opened here gets a handle on this window
      // through `window.opener`.
      rel="noopener noreferrer"
      title={title}
      className="kicker inline-flex min-h-8 items-center gap-1 border-b-2 border-transparent px-2.5 pt-1.5 transition hover:text-ink"
    >
      {children}
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        width="11"
        height="11"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="opacity-70"
      >
        <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
      </svg>
    </a>
  )
}
