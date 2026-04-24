/**
 * File upload validation utilities
 * Validates file types, sizes, and names
 */

export interface FileValidationResult {
  valid: boolean
  error?: string
}

/**
 * Allowed MIME types for file uploads
 */
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const

/**
 * Maximum file size (10MB)
 */
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

/**
 * Validates a file upload
 */
export function validateFileUpload(
  file: File | { name: string; size: number; type: string }
): FileValidationResult {
  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `Le fichier est trop volumineux. Taille maximale : ${MAX_FILE_SIZE / 1024 / 1024}MB`,
    }
  }

  // Check if file is empty
  if (file.size === 0) {
    return {
      valid: false,
      error: 'Le fichier est vide',
    }
  }

  // Check MIME type
  if (!ALLOWED_MIME_TYPES.includes(file.type as (typeof ALLOWED_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: `Type de fichier non autorisé. Types acceptés : PDF, images (JPEG, PNG, GIF), documents Word`,
    }
  }

  // Check file name
  if (!file.name || file.name.trim().length === 0) {
    return {
      valid: false,
      error: 'Le nom du fichier est requis',
    }
  }

  // Check for dangerous file extensions
  const dangerousExtensions = ['.exe', '.bat', '.sh', '.cmd', '.scr', '.vbs', '.js']
  const fileName = file.name.toLowerCase()
  const hasDangerousExtension = dangerousExtensions.some((ext) => fileName.endsWith(ext))

  if (hasDangerousExtension) {
    return {
      valid: false,
      error: 'Type de fichier dangereux non autorisé',
    }
  }

  // Also check MIME type for dangerous types
  const dangerousMimeTypes = [
    'application/x-msdownload',
    'application/x-executable',
    'application/x-sh',
    'application/javascript',
  ]
  if (dangerousMimeTypes.includes(file.type)) {
    return {
      valid: false,
      error: 'Type de fichier dangereux non autorisé',
    }
  }

  return { valid: true }
}

/**
 * Validates file name
 */
export function validateFileName(fileName: string): FileValidationResult {
  if (!fileName || fileName.trim().length === 0) {
    return {
      valid: false,
      error: 'Le nom du fichier est requis',
    }
  }

  if (fileName.length > 255) {
    return {
      valid: false,
      error: 'Le nom du fichier est trop long (max 255 caractères)',
    }
  }

  // Check for path traversal
  if (fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
    return {
      valid: false,
      error: 'Le nom du fichier contient des caractères non autorisés',
    }
  }

  return { valid: true }
}

/**
 * Gets file extension from file name
 */
export function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.')
  if (lastDot === -1) {
    return ''
  }
  return fileName.slice(lastDot + 1).toLowerCase()
}

/**
 * Checks if file extension is allowed
 */
export function isAllowedExtension(extension: string): boolean {
  const allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'doc', 'docx']
  return allowedExtensions.includes(extension.toLowerCase())
}

