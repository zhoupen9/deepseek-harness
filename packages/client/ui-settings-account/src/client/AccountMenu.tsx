/** Sidebar account launcher, its shell-owned application commands, and the locally authoritative sign-out action. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Toast, Menu, IconCloseOutlineMedium, IconDownloadOutlineMedium, IconEllipsisOutlineMedium, IconGlobeOutlineMedium,
  IconInfoOutlineMedium, IconPaperPlaneOutlineRegular, IconPlayOutlineMedium, IconRefreshOutlineMedium,
  IconSettingsOutlineRegular, IconUserOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { MenuEntry } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { AccountSectionInjected } from './AccountSection.tsx'
import { SignOutDialog } from './SignOutDialog.tsx'
import { SignInDialog } from './SignInDialog.tsx'
import { ConnectRemoteDialog } from './ConnectRemoteDialog.tsx'
import { LogoutIcon } from './LogoutIcon.tsx'
import { AccountAvatar } from './AccountAvatar.tsx'
import type {} from './account-ui.ts'
import css from './AccountMenu.module.css'

/**
 * Format the local build revision shown under the About row. Release builds
 * leave `DSH_CLIENT_REVISION_BADGE` unset, so their About row carries the label
 * alone; a local build that opts in reports the revision it was built from.
 * @returns `version[-commit]`, or undefined when revision display is off or the build carries no version.
 */
function buildRevision(): string | undefined {
  if (process.env.DSH_CLIENT_REVISION_BADGE !== 'true') return undefined
  const version = process.env.DSH_CLIENT_VERSION
  if (version === undefined) return undefined
  const commit = process.env.DSH_CLIENT_COMMIT_HASH
  return version + (commit === undefined ? '' : `-${commit}`)
}

/** Account launcher composed by the settings shell. */
export type AccountMenuProps = PropsRuntime<'settings.launcher'> & PropsLocale<'settings.account'> & InjectFace<AccountSectionInjected>

/** The signed-in label stays empty while the profile loads.
 * @param props - sidebar geometry, settings navigation and account operations.
 * @returns account menu launcher.
 */
export function AccountMenu({
  subscribeSessionExpired, subscribeModelSignInRequired, wide, settingsShortcut, openSettings, openOnboarding, settingsOpen,
  useAccount, useTheme, signOut, hasRunningAccountTasks, refreshAccount,
  contactUs, showLogin, start, cancel, application, avatarFailed, t,
}: AccountMenuProps) {
  // The launcher outlives the panel, so a false-to-true edge is one Settings entry:
  // re-renders, section switches and tab switches inside one open must not read again.
  const settingsWasOpen = useRef(false)
  useEffect(() => {
    if (settingsOpen && !settingsWasOpen.current) void refreshAccount()
    settingsWasOpen.current = settingsOpen
  }, [refreshAccount, settingsOpen])
  const account = useAccount(state => state)
  const colorScheme = useTheme(snapshot => snapshot.active.colorScheme)
  const signedIn = account.view?.status === 'credential-stored'
  const [signInNotice, setSignInNotice] = useState(0)
  useEffect(() => subscribeModelSignInRequired?.(() => { setSignInNotice(value => value + 1) }), [subscribeModelSignInRequired])
  const [expiryNotice, setExpiryNotice] = useState(false)
  useEffect(() => subscribeSessionExpired?.(() => { setExpiryNotice(true) }), [subscribeSessionExpired])
  const profile = account.details?.profile
  const label = profile === undefined ? null : profile.status === 'ready'
    ? profile.value.name ?? profile.value.contact ?? t('signedIn') : t('signedIn')
  const [open, setOpen] = useState(false)
  const [connectRemoteOpen, setConnectRemoteOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const [busy, setBusy] = useState(false)
  const [signOutImpact, setSignOutImpact] = useState<boolean | 'unknown'>()
  const requestSignOut = useCallback(async (): Promise<void> => {
    setBusy(true)
    try { setSignOutImpact(await hasRunningAccountTasks()); setOpen(false) }
    catch (_error) { setSignOutImpact('unknown'); setOpen(false) }
    finally { setBusy(false) }
  }, [hasRunningAccountTasks])
  // The plugin's start publishes `loginFailed` before it rejects, so the dialog owns the report.
  const beginSignIn = useCallback((): void => { setOpen(false); void start().catch(() => undefined) }, [start])
  // The shell's application menu, without the macOS-only window visibility
  // commands. Each registered row carries the command its id resolves to.
  // Rows and commands build together so a row never loses its command, and both
  // stay referentially stable while the shell command set does not change.
  const { applicationItems, applicationCommands } = useMemo(() => {
    const items: MenuEntry[] = []
    const commands = new Map<string, () => Promise<void>>()
    if (application === undefined) return { applicationItems: items, applicationCommands: commands }
    // The build revision rides the About row as a second line, so the row is
    // the one place a user can read which build they are running.
    const revision = buildRevision()
    items.push(
      {
        id: 'about',
        label: revision === undefined ? t('about') : (
          <span className={css.aboutItem}>
            <span>{t('about')}</span>
            <span className={css.aboutRevision}>{revision}</span>
          </span>
        ),
        icon: <IconInfoOutlineMedium size={16} />,
      },
      { id: 'updates', label: t('checkUpdates'), icon: <IconDownloadOutlineMedium size={16} /> },
    )
    commands.set('about', application.about)
    commands.set('updates', application.openUpdates)
    if (application.connectRemote !== undefined) {
      items.push({ id: 'remote', label: t('connectRemoteHarness'), icon: <IconGlobeOutlineMedium size={16} /> })
    }
    if (application.development) {
      items.push(
        { id: 'reload', label: t('reloadPage'), icon: <IconRefreshOutlineMedium size={16} /> },
        { id: 'restart', label: t('restartApplication'), icon: <IconPlayOutlineMedium size={16} /> },
      )
      commands.set('reload', application.reload)
      commands.set('restart', application.restart)
    }
    commands.set('quit', application.quit)
    return { applicationItems: items, applicationCommands: commands }
  }, [application, t])
  const items: MenuEntry[] = [
    ...applicationItems,
    ...applicationItems.length === 0 ? [] : [{ type: 'separator' as const, id: 'account' }],
    { id: 'settings', label: t('settings'), icon: <IconSettingsOutlineRegular size={14} />,
      ...(settingsShortcut === undefined ? {} : { shortcut: settingsShortcut }) },
    { id: 'contact', label: t('contactUs'), icon: <IconPaperPlaneOutlineRegular size={14} /> },
    ...(signedIn ? [{ id: 'signout', label: t('signOut'), icon: <LogoutIcon />, disabled: busy }]
      : [{ id: 'signin', label: t('signIn'), icon: <IconUserOutlineRegular size={14} /> }]),
    ...application === undefined ? [] : [
      { type: 'separator' as const, id: 'quit-command' },
      { id: 'quit', label: t('quitApplication'), icon: <IconCloseOutlineMedium size={16} /> },
    ],
  ]
  const dismissSignInNotice = useCallback((): void => { setSignInNotice(0) }, [])
  const dismissExpiryNotice = useCallback((): void => { setExpiryNotice(false) }, [])
  const closeSignIn = useCallback((): void => { showLogin(false) }, [showLogin])
  const signInWithApiKey = useCallback((): void => { showLogin(false); openOnboarding('deepseek-official') }, [openOnboarding, showLogin])
  const closeSignOut = useCallback((): void => { setSignOutImpact(undefined) }, [])
  const closeMenu = useCallback((): void => { setOpen(false) }, [])
  const closeConnectRemote = useCallback((): void => { setConnectRemoteOpen(false) }, [])
  const selectMenuItem = useCallback((id: string): void => {
    if (id === 'settings') { setOpen(false); trigger.current?.focus(); openSettings() }
    else if (id === 'contact') { setOpen(false); contactUs() }
    else if (id === 'signin') beginSignIn()
    else if (id === 'signout') void requestSignOut()
    else if (id === 'remote') { setOpen(false); setConnectRemoteOpen(true) }
    else {
      setOpen(false)
      const command = applicationCommands.get(id)
      /* v8 ignore next -- the Menu reports only rendered rows, and every application row registers its command above. */
      if (command === undefined) return
      // The native application menu has no failure surface for these shell
      // commands either, so a rejection reports to the console.
      void command().catch((error: unknown) => { console.error(error) })
    }
  }, [applicationCommands, beginSignIn, contactUs, openSettings, requestSignOut])
  return <div className={css.root} data-inset={signedIn && wide}>
    {signInNotice > 0 && <Toast key={signInNotice} text={t('modelSignInRequired')} onDone={dismissSignInNotice} />}
    {expiryNotice && <Toast text={t('sessionExpired')} onDone={dismissExpiryNotice} />}
    <Menu open={open} side="top" portal autoFocus className={css.anchor} listClassName={signedIn ? undefined : css.signedOutMenu}
      anchor={<button ref={trigger} type="button" className={css.trigger} data-collapsed={!wide} data-signed-out={!signedIn} aria-label={t('menu')}
        aria-haspopup="menu" aria-expanded={open} onClick={() => { setOpen(value => !value) }}>
        {signedIn
          ? <span className={css.avatar} data-avatar-status={account.avatar?.status}>
            <AccountAvatar avatar={account.avatar} avatarFailed={avatarFailed} />
          </span>
          : <IconEllipsisOutlineMedium size={14} />}
        {wide && <span className={css.label}>{signedIn ? label : t('more')}</span>}
      </button>}
      items={items}
      onClose={closeMenu}
      onSelect={selectMenuItem} />
    {account.loginVisible && !account.onboarding && <SignInDialog account={account} colorScheme={colorScheme}
      start={start} cancel={cancel} t={t}
      close={closeSignIn} useApiKey={signInWithApiKey} />}
    {signedIn && signOutImpact !== undefined && <SignOutDialog running={signOutImpact} signOut={signOut}
      close={closeSignOut} t={t} />}
    {connectRemoteOpen && application?.connectRemote !== undefined && <ConnectRemoteDialog
      connectRemote={application.connectRemote} close={closeConnectRemote} t={t} />}
  </div>
}
