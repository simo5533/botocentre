/**
 * Strip ANSI escape codes from strings
 * Removes color codes and formatting sequences
 */

/**
 * Removes ANSI escape codes from a string
 */
export function stripAnsi(str: string): string {
  if (typeof str !== 'string') {
    return str
  }

  // ANSI escape code regex
  // Matches: \x1b[...m, \x1b[K, etc.
  return str
    .replace(/\x1b\[[0-9;]*m/g, '') // Color codes
    .replace(/\x1b\[[0-9;]*[A-Za-z]/g, '') // Cursor movement
    .replace(/\x1b\[K/g, '') // Clear line
    .replace(/\x1b\[2K/g, '') // Clear entire line
    .replace(/\x1b\[[0-9]*[A-Z]/g, '') // Cursor positioning
    .replace(/\x1b\[?[0-9;]*[hl]/g, '') // Cursor visibility
    .trim()
}

/**
 * Strips ANSI from error messages and objects
 */
export function stripAnsiFromError(error: unknown): string {
  if (error instanceof Error) {
    return stripAnsi(error.message)
  }
  if (typeof error === 'string') {
    return stripAnsi(error)
  }
  return stripAnsi(String(error))
}

