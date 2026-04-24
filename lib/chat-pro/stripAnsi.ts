/**
 * Strip ANSI Escape Codes
 * 
 * Remove ANSI color codes from strings
 */

const ANSI_REGEX = /[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g

export function stripAnsi(str: string): string {
  return str.replace(ANSI_REGEX, '')
}

