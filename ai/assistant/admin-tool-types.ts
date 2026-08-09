export interface AdminToolDefinition {
  name: string
  description: string
  parameters: {
    type: "object"
    properties: Record<
      string,
      {
        type: string
        description: string
        enum?: string[]
      }
    >
    required?: string[]
  }
}

export interface AdminToolCall {
  name: string
  arguments: Record<string, unknown>
}

export interface AdminToolResult {
  success: boolean
  data?: unknown
  error?: string
}
