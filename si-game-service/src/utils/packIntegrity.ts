import AdmZip from 'adm-zip'
import { createHash } from 'crypto'
import { readFile } from 'fs/promises'
import { promisify } from 'util'
import * as zlib from 'zlib'
import type { SIQ } from '../serverTypes'
import type { PackIntegrity } from '../types'
import { readContent } from './parseSIQ'
import { safeDecodeUriComponent } from './paths'
import { isAbsoluteUrl, isObject, isTrue, mediaRef, textOf, toArray } from './siqValue'

const STORED = 0
const DEFLATED = 8
const HTML = 'html'

const folders = new Map([
  ['image', 'Images'],
  ['audio', 'Audio'],
  ['voice', 'Audio'],
  ['video', 'Video'],
  [HTML, 'Html'],
])

const inflate = promisify<Buffer, { maxOutputLength: number }, Buffer>(zlib.inflateRaw)
const { crc32 } = zlib as unknown as { crc32: (data: Buffer) => number }

async function readEntry(entry: AdmZip.IZipEntry): Promise<Buffer> {
  const packed = entry.getCompressedData()
  const { method, size } = entry.header
  if (method === STORED || packed.length === 0) {
    return packed
  }

  if (method !== DEFLATED) {
    throw new Error(`Неизвестный способ сжатия: ${method}`)
  }

  return inflate(packed, { maxOutputLength: Math.max(1, size) })
}

type EntryProblem = 'damaged' | 'changed' | null

async function entryProblem(entry: AdmZip.IZipEntry, hash: string | undefined): Promise<EntryProblem> {
  try {
    const content = await readEntry(entry)
    if (crc32(content) !== entry.header.crc) {
      return 'damaged'
    }

    return hash && createHash('sha256').update(content).digest('hex') !== hash.toLowerCase() ? 'changed' : null
  } catch {
    return 'damaged'
  }
}

const nameKey = (name: string): string => safeDecodeUriComponent(name).normalize('NFC').toLowerCase()

type Param = SIQ.Content.Package.Round.Theme.Question.Param
type ContentItem = SIQ.Content.Package.Round.Theme.Question.ContentItem

const contentItems = (param: Param): ContentItem[] => [...toArray(param.item), ...toArray(param.param).flatMap(contentItems)]

function usedFiles(content: SIQ.Content): Map<string, string> {
  const files = new Map<string, string>()
  const add = (type: string | undefined, name: string | null, isPackFile: boolean) => {
    const folder = folders.get(type ?? '')
    if (folder && name && isPackFile && !isAbsoluteUrl(name)) {
      files.set(nameKey(`${folder}/${name}`), `${folder}/${name}`)
    }
  }

  const questions = toArray(content.package?.rounds?.round)
    .flatMap(round => toArray(round.themes?.theme))
    .flatMap(theme => toArray(theme.questions?.question))
  for (const question of questions) {
    for (const item of toArray(question.params?.param).flatMap(contentItems)) {
      const attributes = isObject(item) ? item.attributes : undefined
      if (attributes?.placement !== 'replic') {
        add(attributes?.type, textOf(item), attributes?.type !== HTML || isTrue(attributes.isRef))
      }
    }

    for (const atom of toArray(question.scenario?.atom)) {
      const type = isObject(atom) ? atom.attributes?.type : undefined
      const text = textOf(atom) ?? ''
      add(type, mediaRef(text), type !== HTML || text.startsWith('@'))
    }
  }

  return files
}

export async function checkPackFiles(filePath: string): Promise<PackIntegrity> {
  const zip = new AdmZip(await readFile(filePath))
  const content = readContent(zip, filePath)
  const entries = new Map(zip.getEntries().filter(entry => !entry.isDirectory).map(entry => [nameKey(entry.entryName), entry]))
  const hashes = new Map(toArray(content.package?.files?.file)
    .map(file => [nameKey(textOf(file.attributes?.name) ?? ''), textOf(file.attributes?.hash)?.trim()]))
  const files = usedFiles(content)
  const result: PackIntegrity = { total: files.size, missing: [], damaged: [], changed: [] }
  for (const [key, name] of files) {
    const entry = entries.get(key)
    if (!entry) {
      result.missing.push(name)
      continue
    }

    // eslint-disable-next-line no-await-in-loop
    const problem = await entryProblem(entry, hashes.get(key))
    if (problem) {
      result[problem].push(name)
    }
  }

  return result
}
