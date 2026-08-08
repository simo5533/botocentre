/**
 * Persistance PostgreSQL des confirmations agent (remplace Map process).
 */

import { createHash, randomUUID } from "crypto"
import { prisma } from "@/database/db"
import { agentConfig } from "./config"
import type { AgentRole, AgentRiskLevel } from "./types"

export type PendingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "EXECUTING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED"

export interface PersistedPendingAction {
  id: string
  conversationId: string
  userId: number
  schoolId: number
  role: AgentRole
  toolName: string
  arguments: Record<string, unknown>
  argumentsHash: string
  humanSummary: string
  riskLevel: AgentRiskLevel
  expiresAt: Date
  status: PendingStatus
  idempotencyKey: string
}

function hashArgs(args: Record<string, unknown>): string {
  return createHash("sha256").update(JSON.stringify(args)).digest("hex")
}

export function makeIdempotencyKey(parts: {
  userId: number
  conversationId: string
  pendingActionId: string
  toolName: string
}): string {
  return createHash("sha256")
    .update(`${parts.userId}|${parts.conversationId}|${parts.pendingActionId}|${parts.toolName}`)
    .digest("hex")
}

async function expireStale(): Promise<void> {
  await prisma.pendingAgentAction.updateMany({
    where: { status: "PENDING", expiresAt: { lt: new Date() } },
    data: { status: "EXPIRED" },
  })
}

export async function ensureConversation(input: {
  conversationId?: string
  userId: number
  schoolId: number
  role: AgentRole
  pathname?: string
}): Promise<string> {
  if (input.conversationId) {
    const existing = await prisma.agentConversation.findFirst({
      where: {
        id: input.conversationId,
        userId: input.userId,
        schoolId: input.schoolId,
      },
      select: { id: true },
    })
    if (existing) return existing.id
  }
  const created = await prisma.agentConversation.create({
    data: {
      id: input.conversationId || randomUUID(),
      userId: input.userId,
      schoolId: input.schoolId,
      role: input.role,
      pathname: input.pathname,
    },
  })
  return created.id
}

export async function appendAgentMessage(input: {
  conversationId: string
  role: "user" | "assistant" | "system"
  content: string
  meta?: Record<string, unknown>
}): Promise<void> {
  await prisma.agentMessage.create({
    data: {
      conversationId: input.conversationId,
      role: input.role,
      content: input.content,
      metaJson: input.meta ? JSON.stringify(input.meta) : null,
    },
  })
  await prisma.agentConversation.update({
    where: { id: input.conversationId },
    data: { updatedAt: new Date() },
  })
}

export async function createPendingAction(input: {
  conversationId: string
  userId: number
  schoolId: number
  role: AgentRole
  toolName: string
  arguments: Record<string, unknown>
  humanSummary: string
  riskLevel: AgentRiskLevel
}): Promise<PersistedPendingAction> {
  await expireStale()
  const id = randomUUID()
  const idempotencyKey = makeIdempotencyKey({
    userId: input.userId,
    conversationId: input.conversationId,
    pendingActionId: id,
    toolName: input.toolName,
  })
  const argumentsHash = hashArgs(input.arguments)
  const row = await prisma.pendingAgentAction.create({
    data: {
      id,
      conversationId: input.conversationId,
      userId: input.userId,
      schoolId: input.schoolId,
      role: input.role,
      toolName: input.toolName,
      argumentsJson: JSON.stringify(input.arguments),
      argumentsHash,
      humanSummary: input.humanSummary,
      riskLevel: input.riskLevel,
      status: "PENDING",
      expiresAt: new Date(Date.now() + agentConfig.confirmationTtlSeconds * 1000),
      idempotencyKey,
    },
  })
  return {
    id: row.id,
    conversationId: row.conversationId,
    userId: row.userId,
    schoolId: row.schoolId,
    role: row.role as AgentRole,
    toolName: row.toolName,
    arguments: JSON.parse(row.argumentsJson) as Record<string, unknown>,
    argumentsHash: row.argumentsHash,
    humanSummary: row.humanSummary,
    riskLevel: row.riskLevel as AgentRiskLevel,
    expiresAt: row.expiresAt,
    status: row.status as PendingStatus,
    idempotencyKey: row.idempotencyKey,
  }
}

export async function getPendingAction(id: string): Promise<PersistedPendingAction | null> {
  await expireStale()
  const row = await prisma.pendingAgentAction.findUnique({ where: { id } })
  if (!row) return null
  return {
    id: row.id,
    conversationId: row.conversationId,
    userId: row.userId,
    schoolId: row.schoolId,
    role: row.role as AgentRole,
    toolName: row.toolName,
    arguments: JSON.parse(row.argumentsJson) as Record<string, unknown>,
    argumentsHash: row.argumentsHash,
    humanSummary: row.humanSummary,
    riskLevel: row.riskLevel as AgentRiskLevel,
    expiresAt: row.expiresAt,
    status: row.status as PendingStatus,
    idempotencyKey: row.idempotencyKey,
  }
}

/** Passe PENDING → EXECUTING atomiquement ; retourne null si déjà pris / expiré. */
export async function claimPendingForExecution(id: string, userId: number, schoolId: number) {
  const updated = await prisma.pendingAgentAction.updateMany({
    where: {
      id,
      userId,
      schoolId,
      status: "PENDING",
      expiresAt: { gt: new Date() },
    },
    data: { status: "EXECUTING", confirmedAt: new Date() },
  })
  if (updated.count !== 1) return null
  return getPendingAction(id)
}

export async function completePending(
  id: string,
  status: "COMPLETED" | "FAILED",
  result?: unknown,
  errorCode?: string,
): Promise<void> {
  await prisma.pendingAgentAction.update({
    where: { id },
    data: {
      status,
      executedAt: new Date(),
      resultJson: result !== undefined ? JSON.stringify(result) : undefined,
      errorCode,
    },
  })
}

export async function cancelPending(id: string, userId: number, schoolId: number): Promise<boolean> {
  const updated = await prisma.pendingAgentAction.updateMany({
    where: { id, userId, schoolId, status: "PENDING" },
    data: { status: "CANCELLED" },
  })
  return updated.count === 1
}

export async function findIdempotency(key: string) {
  return prisma.agentIdempotencyRecord.findUnique({ where: { key } })
}

export async function saveIdempotency(input: {
  key: string
  schoolId: number
  userId: number
  toolName: string
  status: "SUCCESS" | "FAILED"
  result?: unknown
}): Promise<void> {
  await prisma.agentIdempotencyRecord.upsert({
    where: { key: input.key },
    create: {
      key: input.key,
      schoolId: input.schoolId,
      userId: input.userId,
      toolName: input.toolName,
      status: input.status,
      resultJson: input.result !== undefined ? JSON.stringify(input.result) : null,
    },
    update: {
      status: input.status,
      resultJson: input.result !== undefined ? JSON.stringify(input.result) : null,
    },
  })
}
