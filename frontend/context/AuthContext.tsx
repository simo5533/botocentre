"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
import type { Student } from "@/lib/types"

// SECURITY: Removed localStorage - using HTTP-only cookies only
// localStorage is vulnerable to XSS attacks

type LoginResult = {
  success: boolean
  error?: string
  code?: string // Error code from API (e.g., 'ADMIN_ACCOUNT', 'RATE_LIMIT_EXCEEDED')
  student?: Student
}

type AuthContextType = {
  student: Student | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<LoginResult>
  logout: () => Promise<void>
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [student, setStudent] = useState<Student | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Check authentication on mount and when pathname changes
  useEffect(() => {
    const checkAuth = async () => {
      // Skip auth check for admin and secrétaire routes (they have their own auth)
      if (typeof window !== 'undefined') {
        const p = window.location.pathname
        if (p.startsWith('/admin') || p.startsWith('/secretaire')) {
          setIsLoading(false)
          return
        }
      }

      try {
        // SECURITY: Only use server-side verification via HTTP-only cookie
        // No localStorage for security (XSS protection)
        const res = await fetch("/api/auth/me", {
          method: "GET",
          credentials: 'include', // Important: include cookies
          cache: 'no-store', // Always check fresh session
        })

        if (res.ok) {
          const response = await res.json()
          // Handle both response formats: { success: true, data: { student } } or { student }
          const studentData = response.data?.student || response.student
          
          if (studentData) {
            setStudent(studentData)
            // SECURITY: No localStorage - data comes from secure HTTP-only cookie
            
            // If user is on login page but authenticated, redirect to dashboard
            if (typeof window !== 'undefined' && window.location.pathname === '/login') {
              window.location.assign('/dashboard')
            }
          } else {
            // No student data
            setStudent(null)
          }
        } else {
          // Not authenticated
          setStudent(null)
        }
      } catch (err) {
        // Silently fail for admin routes or other errors
        if (typeof window !== 'undefined') {
          const p = window.location.pathname
          if (!p.startsWith('/admin') && !p.startsWith('/secretaire')) console.log("[Auth] Not authenticated:", err)
        }
        setStudent(null)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
    
    // Also check auth when pathname changes (e.g., after navigation)
    const handlePathChange = () => {
      if (typeof window !== 'undefined') {
        const p = window.location.pathname
        if (!p.startsWith('/admin') && !p.startsWith('/secretaire')) checkAuth()
      }
    }
    
    // Listen for popstate (back/forward navigation)
    window.addEventListener('popstate', handlePathChange)
    
    return () => {
      window.removeEventListener('popstate', handlePathChange)
    }
  }, [])

  const login = async (email: string, password: string): Promise<LoginResult> => {
    setIsLoading(true)
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: 'include', // Important: include cookies
      })

      // Check if response is JSON before parsing
      let response: any
      const contentType = res.headers.get('content-type')
      
      if (contentType && contentType.includes('application/json')) {
        try {
          response = await res.json()
        } catch (parseError) {
          // If JSON parsing fails, return error result instead of throwing
          return {
            success: false,
            error: `Erreur serveur: ${res.status} ${res.statusText}`,
          }
        }
      } else {
        // If not JSON, return error result
        const text = await res.text()
        return {
          success: false,
          error: text || `Erreur serveur: ${res.status} ${res.statusText}`,
        }
      }
      
      if (!res.ok) {
        // Handle error response: { success: false, error: "message", fields?: {...} }
        let errorMessage = response?.error || response?.message || `Erreur serveur (${res.status})`
        
        // If there are validation fields, create a more detailed error message
        if (response?.fields && typeof response.fields === 'object') {
          const fieldErrors: string[] = []
          Object.entries(response.fields).forEach(([_field, messages]) => {
            if (Array.isArray(messages)) {
              fieldErrors.push(...messages)
            }
          })
          if (fieldErrors.length > 0) {
            errorMessage = fieldErrors.join('. ')
          }
        }
        
        return {
          success: false,
          error: errorMessage,
          code: response?.code, // Include error code from API
        }
      }

      // Handle success response: { success: true, data: { student } }
      // SECURITY: Token is in HTTP-only cookie, not in response
      if (!response.success || !response.data) {
        return {
          success: false,
          error: "Réponse invalide du serveur",
        }
      }
      
      const studentData = response.data.student
      
      if (!studentData) {
        return {
          success: false,
          error: "Données étudiant manquantes",
        }
      }
      
      setStudent(studentData)
      // SECURITY: No localStorage - authentication via HTTP-only cookie only
      
      // Verify the login worked by checking auth state
      console.log("[Auth] Login successful:", studentData.email)
      
      // Force a re-check of auth state to ensure session is properly set
      // This ensures the session is detected immediately after login
      setTimeout(async () => {
        try {
          const verifyRes = await fetch("/api/auth/me", {
            method: "GET",
            credentials: 'include',
            cache: 'no-store',
          })
          if (verifyRes.ok) {
            const verifyResponse = await verifyRes.json()
            const verifiedStudent = verifyResponse.data?.student || verifyResponse.student
            if (verifiedStudent) {
              setStudent(verifiedStudent)
            }
          }
        } catch (err) {
          // Silent fail - session will be checked on next page load
        }
      }, 100)
      
      return {
        success: true,
        student: studentData,
      }
    } catch (err) {
      setStudent(null)
      const errorMessage = err instanceof Error ? err.message : "Erreur lors de la connexion"
      console.error("[Auth] Login error:", err)
      
      return {
        success: false,
        error: errorMessage,
      }
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: 'include', // Important: include cookies for logout
      })
    } catch (err) {
      console.error("Logout error:", err)
    } finally {
      setStudent(null)
      // SECURITY: No localStorage to clear - cookie cleared by server
    }
  }

  return (
    <AuthContext.Provider
      value={{
        student,
        isLoading,
        login,
        logout,
        isAuthenticated: !!student,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return context
}
