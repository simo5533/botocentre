import type { AgentRole, AgentToolDefinition } from "./types"

const tools = new Map<string, AgentToolDefinition>()

export function registerTool(tool: AgentToolDefinition): void {
  tools.set(tool.name, tool)
}

export function getTool(name: string): AgentToolDefinition | undefined {
  return tools.get(name)
}

export function listToolsForRole(role: AgentRole): AgentToolDefinition[] {
  return [...tools.values()].filter((t) => t.allowedRoles.includes(role))
}

export function toolCatalogForPrompt(role: AgentRole): string {
  return listToolsForRole(role)
    .map(
      (t) =>
        `- ${t.name} (risk ${t.riskLevel}): ${t.description}`,
    )
    .join("\n")
}
