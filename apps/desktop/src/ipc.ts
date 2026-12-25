import type { DesktopFileActions } from '@deepseek-ai/dsh-client-ui-file-actions/types'
/** Typed preload operations exposed only by the Electron shell. */

export type { DesktopChannelState, DesktopChannelChangeResult } from '@deepseek-ai/dsh-client-ui-settings-general/types'
import type { DesktopChannelBridge, DesktopChannelState } from '@deepseek-ai/dsh-client-ui-settings-general/types'
import type { DesktopKeyboardApi, DesktopShortcutsApi } from '@deepseek-ai/dsh-client-shortcuts/protocol'
import type { IpcMainInvokeEvent } from 'electron'
import type { DesktopBrowserBridge } from '@deepseek-ai/dsh-client-ui-sidebar-browser/types'
import type { DesktopFileDrag } from '@deepseek-ai/dsh-util-file-drag'
import type { SharedTextureClientExport } from '@deepseek-ai/dsh-shared-texture/types'

/** IPC channel names kept private to the desktop application bundle. */
export const DESKTOP_IPC = {
  applicationAbout: 'dsh-desktop:application-about',
  applicationQuit: 'dsh-desktop:application-quit',
  applicationReload: 'dsh-desktop:application-reload',
  applicationRestart: 'dsh-desktop:application-restart',
  remoteConnect: 'dsh-desktop:remote-connect',
  fileSave: 'dsh-desktop:file-save',
  clipboardImageRead: 'dsh-desktop:clipboard-image-read',
  shortcutsInput: 'dsh-desktop:shortcuts-input',
  shortcutsCloseWindow: 'dsh-desktop:shortcuts-close-window',
  shortcutsGet: 'dsh-desktop:shortcuts-get',
  shortcutsEdit: 'dsh-desktop:shortcuts-edit',
  shortcutsChanged: 'dsh-desktop:shortcuts-changed',
  shortcutsRecording: 'dsh-desktop:shortcuts-recording',
  boot: 'dsh-desktop:boot',
  enterWorkspace: 'dsh-desktop:enter-workspace',
  onboardingActive: 'dsh-desktop:onboarding-active',
  onboardingApiKey: 'dsh-desktop:onboarding-api-key',
  bootFailed: 'dsh-desktop:boot-failed',
  browserAcquire: 'dsh-desktop:browser-acquire',
  browserRelease: 'dsh-desktop:browser-release',
  browserOpenRequested: 'dsh-desktop:browser-open-requested',
  directoryPick: 'dsh-desktop:directory-pick',
  fileDragPrepare: 'dsh-desktop:file-drag-prepare',
  fileDragCancel: 'dsh-desktop:file-drag-cancel',
  fileDragStart: 'dsh-desktop:file-drag-start',
  fileDragRelease: 'dsh-desktop:file-drag-release',
  deviceInfo: 'dsh-desktop:device-info',
  localeBootstrap: 'dsh-desktop:locale-bootstrap',
  localeChanged: 'dsh-desktop:locale-changed',
  updatesChannelGet: 'dsh-desktop:updates-channel-get',
  updatesChannelSet: 'dsh-desktop:updates-channel-set',
  updatesChannelUnlock: 'dsh-desktop:updates-channel-unlock',
  updatesChannelChanged: 'dsh-desktop:updates-channel-changed',
  updatesStatus: 'dsh-desktop:updates-status',
  updatesOpen: 'dsh-desktop:updates-open',
  updatesPresentation: 'dsh-desktop:updates-presentation',
  nativeThemeSet: 'dsh-desktop:native-theme-set',
  windowFullscreen: 'dsh-desktop:window-fullscreen',
  windowsAppearance: 'dsh-desktop:windows-appearance',
  linuxMaximized: 'dsh-desktop:linux-maximized',
  linuxCaption: 'dsh-desktop:linux-caption',
  windowsMenu: 'dsh-desktop:windows-menu',
  notify: 'dsh-desktop:notify',
  terminalSelectAll: 'dsh-desktop:terminal-select-all',
  sharedTexture: 'dsh-desktop:shared-texture',
  sharedTextureImported: 'dsh-desktop:shared-texture-imported',
  sharedTextureReleased: 'dsh-desktop:shared-texture-released',
} as const

/**
 * Renderer argument marking a development shell. Reload and restart stay
 * development-only, so the preload exposes them from this marker and the main
 * process still rejects them in a packaged build.
 */
export const DESKTOP_DEVELOPMENT_ARGUMENT = '--dsh-desktop-development'

/**
 * Web UI attention discriminators the shell raises a native notification for.
 * The Web UI sends these through `window.dshNotify`.
 */
export type DesktopAttentionKind = 'approval' | 'question' | 'plan-review' | 'turn-complete'

/** Desktop release update state rendered by desktop-owned UI. */
export type DesktopUpdatePreparationFailureKind = 'stop-failed' | 'tasks-unavailable' | 'fullscreen-timeout'

export interface DesktopUpdateState {
  readonly phase: 'idle' | 'checking' | 'available' | 'downloading' | 'verifying' | 'installing' | 'ready' | 'error'
  readonly version?: string
  readonly message?: string
  /** Main-owned diagnostics without subprocess output or credentials; hidden until expanded. */
  readonly technicalDetails?: string
  readonly percent?: number
  readonly failedOperation?: 'check' | 'download' | 'install' | 'configuration'
  /** Main-owned preparation cause; UI wording is selected by the active locale. */
  readonly preparationFailure?: DesktopUpdatePreparationFailureKind
  /** Current filesystem failure, independent of previous cache cleanup attempts. */
  readonly downloadFailure?: 'space' | 'permission' | 'busy'
}

/** Classified failure copy selected by the Web locale without exposing raw updater diagnostics. */
export type DesktopUpdateFailureKind =
  | 'configuration'
  | 'check'
  | 'check-network'
  | 'download'
  | 'download-network'
  | 'download-space'
  | 'download-permission'
  | 'download-busy'
  | 'install'
  | 'install-network'
  | 'stop-failed'
  | 'tasks-unavailable'
  | 'fullscreen-timeout'

/** Semantic status content; actions open main-process confirmation dialogs only. */
export interface DesktopUpdatePresentation {
  readonly phase: DesktopUpdateState['phase']
  readonly version?: string
  readonly percent?: number
  readonly failure?: DesktopUpdateFailureKind
  readonly configurationError?: DesktopChannelState['error']
}

/** Failure codes for preparing a remote Harness connection; the UI localizes each. */
export type RemoteConnectionFailure =
  | 'invalid-url'
  | 'missing-token'
  | 'unreachable'
  | 'authentication'
  | 'no-injections'
  | 'version-mismatch'

/** Failure codes for one remote Harness connection attempt; the UI localizes each. */
export type DesktopRemoteFailure = RemoteConnectionFailure | 'local-host' | 'local-stop' | 'internal'

/** Settlement of one remote Harness connection request. */
export type DesktopRemoteConnectionResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly failure: DesktopRemoteFailure }

/** Application commands the Web UI requests; the shell performs every effect. */
export interface DshDesktopApplicationApi {
  /** Whether the shell exposes the development-only reload and restart commands. */
  readonly development: boolean
  /** Show the shell's About panel. */
  about(): Promise<void>
  /** Request the shell's ordered shutdown. */
  quit(): Promise<void>
  /** Reload the primary document. */
  reload(): Promise<void>
  /** Relaunch the application. */
  restart(): Promise<void>
  /**
   * Replace the local Harness with a remote Web Host for this run.
   * @param url - complete URL printed by the remote `dsh --profile web`, including its token.
   * @returns success, or the failure code the connect dialog localizes.
   */
  connectRemote(url: string): Promise<DesktopRemoteConnectionResult>
}

/** Product documents cannot supply update versions, package URLs, or installation authorization. */
export interface DshDesktopProductApi {
  readonly fileActions: DesktopFileActions
  readonly protocolVersion: 1
  readonly browser: DesktopBrowserBridge
  readonly application: DshDesktopApplicationApi
  readonly fileDrag: DesktopFileDrag
  readonly keyboard: DesktopKeyboardApi
  readonly shortcuts: DesktopShortcutsApi
  /**
   * Local machine description for the feedback questionnaire.
   * @returns `name=value` fields separated by `; `, with no hostname, user name, or serial number.
   */
  deviceInfo(): Promise<string>
  /**
   * Textures the Desktop Host presents in this window; see {@link SharedTextureClientExport}. Desktop-internal: frame
   * forwarding consumes it for the document's whole life, so plugins use frame forwarding instead.
   */
  readonly textures: SharedTextureClientExport
  readonly updates: {
    readonly channels: DesktopChannelBridge
    status(): Promise<DesktopUpdatePresentation>
    open(): Promise<void>
    subscribe(listener: (state: DesktopUpdatePresentation) => void): () => void
  }
}

/** Scheme of Desktop-owned application documents. */
export const SCHEME = 'dsh-app'

/**
 * Reject IPC outside the allowed Desktop document origins.
 * @param event - IPC caller whose frame URL supplies the origin.
 * @param hostnames - Desktop document hosts allowed for this operation.
 */
export function assertDesktopSender(event: IpcMainInvokeEvent, hostnames: readonly string[]): void {
  const senderFrame = event.senderFrame
  if (senderFrame === null) throw new Error('dsh desktop: rejected IPC without a sender frame')
  const url = new URL(senderFrame.url)
  if (url.protocol !== `${SCHEME}:` || !hostnames.includes(url.hostname)) {
    throw new Error('dsh desktop: rejected IPC from an unowned renderer')
  }
}
