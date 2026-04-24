/**
 * Storage Service
 * 
 * Handles file storage for attestations
 * Supports local storage (development) and cloud storage (production)
 */

import { writeFile, mkdir, access, constants } from 'fs/promises'
import { join } from 'path'
import { logger } from './logger'

export interface StorageOptions {
  provider?: 'local' | 's3' | 'cloudflare-r2'
  bucket?: string
  region?: string
}

/**
 * Store file locally (development)
 */
async function storeLocal(
  filePath: string,
  data: Uint8Array | Buffer
): Promise<string> {
  try {
    const fullPath = join(process.cwd(), 'public', filePath)
    const dir = join(fullPath, '..')

    // Create directory if it doesn't exist
    try {
      await access(dir, constants.F_OK)
    } catch {
      await mkdir(dir, { recursive: true })
    }

    // Write file
    await writeFile(fullPath, data)

    logger.info(`[Storage] File stored locally: ${filePath}`)
    return filePath
  } catch (error) {
    logger.error('[Storage] Local storage failed', error)
    throw new Error('Failed to store file locally')
  }
}

/**
 * Store file in cloud (S3, R2, etc.)
 * TODO: Implement cloud storage providers
 */
async function storeCloud(
  filePath: string,
  data: Uint8Array | Buffer,
  options: StorageOptions
): Promise<string> {
  // TODO: Implement S3/R2 storage
  // For now, fallback to local
  logger.warn('[Storage] Cloud storage not implemented, using local storage')
  return storeLocal(filePath, data)
}

/**
 * Store file (local or cloud based on environment)
 */
export async function storeFile(
  filePath: string,
  data: Uint8Array | Buffer,
  options: StorageOptions = {}
): Promise<string> {
  const provider = options.provider || (process.env.NODE_ENV === 'production' ? 's3' : 'local')

  if (provider === 'local') {
    return storeLocal(filePath, data)
  } else {
    return storeCloud(filePath, data, options)
  }
}

/**
 * Get file URL (local or cloud)
 */
export function getFileUrl(filePath: string, options: StorageOptions = {}): string {
  const provider = options.provider || (process.env.NODE_ENV === 'production' ? 's3' : 'local')

  if (provider === 'local') {
    // Local file URL
    return filePath
  } else {
    // Cloud URL (S3, R2, etc.)
    // TODO: Generate cloud URL
    return filePath
  }
}

