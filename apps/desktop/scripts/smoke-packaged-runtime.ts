/** Validate the assembled application, including its physical payload and native Office conversion. */
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'
import { desktopArtifactOutput, resolveDesktopBuildTarget, resolveDesktopTargetBuildPaths, unpackedDesktopPaths } from './desktop-build-paths.mjs'
import { readDesktopRuntime, verifyDesktopRuntime } from '../src/runtime-tree.ts'
import { verifyWindowsCode } from './windows-runtime-signature.mjs'
import { smokePreparedRuntime } from './smoke-prepared-runtime.ts'
import { resolveDesktopPackageTarget } from './package-target.ts'

const paths = resolveDesktopTargetBuildPaths()
const { values } = parseArgs({ options: { unsigned: { type: 'boolean', default: false }, 'skip-notarization': { type: 'boolean', default: false } }, allowPositionals: false })
const target = resolveDesktopBuildTarget()
const windows = target.startsWith('win-')
const artifacts = desktopArtifactOutput(paths, { unsigned: values.unsigned, skipNotarization: values['skip-notarization'] }).directory
const { executable, resources } = unpackedDesktopPaths(artifacts, target)
const targetSpec = resolveDesktopPackageTarget(target)
const descriptor = await verifyDesktopRuntime(paths.dsh, readDesktopRuntime(paths.dsh).release.version, targetSpec)
if (windows && !values.unsigned) await verifyWindowsCode(dirname(executable))
// The resource copy carries the sealed descriptor, so verifying it against preparation proves the
// packaged payload is byte-identical to the tree the payload checks were recorded against.
const packaged = await verifyDesktopRuntime(join(resources, 'dsh'), descriptor.release.version, targetSpec)
if (JSON.stringify(packaged) !== JSON.stringify(descriptor)) {
  throw new Error('desktop runtime: packaged payload differs from preparation')
}
await smokePreparedRuntime(join(resources, 'dsh'), executable, join(resources, 'runtime'), descriptor)
