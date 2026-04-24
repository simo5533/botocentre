/**
 * Standardized API response format
 */

import { NextResponse } from 'next/server'
import { stripAnsi } from './strip-ansi'

export type ApiSuccessResponse<T> = {
  success: true
  data: T
  timestamp: string
}

export type ApiErrorResponse = {
  success: false
  error: string
  code?: string
  timestamp: string
  fields?: Record<string, string[]>
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse

/**
 * Creates a successful API response
 */
export function successResponse<T>(
  data: T,
  status: number = 200
): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json(
    {
      success: true as const,
      data,
      timestamp: new Date().toISOString(),
    },
    { status }
  )
}

/**
 * Creates an error API response
 */
export function errorResponse(
  error: string,
  status: number = 500,
  code?: string,
  fields?: Record<string, string[]>,
  headers?: Record<string, string>
): NextResponse<ApiErrorResponse> {
  // Strip ANSI codes from error message
  const cleanError = stripAnsi(error)
  
  return NextResponse.json(
    {
      success: false as const,
      error: cleanError,
      code,
      timestamp: new Date().toISOString(),
      ...(fields && { fields }),
    },
    { 
      status,
      headers: headers || {},
    }
  )
}

