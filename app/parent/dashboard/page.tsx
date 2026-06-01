"use client"

import Link from "next/link"
import Image from "next/image"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Users, CalendarClock, MessageSquare, LogOut, ClipboardList, FileCheck, Download, Loader2, Bell, MailWarning, Bus, PackageSearch, Compass } from "lucide-react"
import { StaggerChildren, StaggerItem } from "@/frontend/components/motion/StaggerChildren"
import { PageEnter } from "@/frontend/components/motion/PageEnter"
import { SCHEDULE_DISPLAY_TIME_OPTIONS } from "@/lib/schedule-config"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"] as const
const TIME_OPTIONS = [...SCHEDULE_DISPLAY_TIME_OPTIONS] as string[]
function timeToRow(t: string): number {
  const i = TIME_OPTIONS.indexOf(t)
  return i >= 0 ? i : 0
}

interface Child {
  id: number
  firstName: string
  lastName: string
  email: string
  classId: number | null
  classe: { id: number; name: string } | null
}

interface Slot {
  id: number
  dayOfWeek: number
  startTime: string
  endTime: string
  subject: string
  room: string | null
}

interface ParentData {
  parent: { id: number; email: string; firstName: string | null; lastName: string | null }
  students: Child[]
}

export default function ParentDashboardPage() {
  const router = useRouter()
  const [parent, setParent] = useState<ParentData | null>(null)
  const [schedule, setSchedule] = useState<{ students: Child[]; slotsByClass: Record<number, Slot[]> } | null>(null)
  const [messages, setMessages] = useState<{
    students: Child[]
    messagesByClass: Record<number, Array<{ id: number; text: string; createdAt: string; senderLabel: string }>>
  } | null>(null)
  const [grades, setGrades] = useState<{
    children: Array<{
      studentId: number
      firstName: string
      lastName: string
      modules: Array<{ moduleName: string; grades: { gradeIndex: number; value: number }[]; average: number }>
      overallAverage?: number | null
    }>
  } | null>(null)
  const [pdfDownloadingId, setPdfDownloadingId] = useState<number | null>(null)
  const [notifications, setNotifications] = useState<{ unreadCount: number; list: Array<{ id: number; type: string; title: string; message: string | null; readAt: string | null; createdAt: string }> }>({ unreadCount: 0, list: [] })
  const [loading, setLoading] = useState(true)

  const parentAuthHeaders = (): HeadersInit => {
    if (typeof window === "undefined") return {}
    const token = sessionStorage.getItem("parent-token")
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  useEffect(() => {
    fetch("/api/parent/me", { credentials: "include", headers: parentAuthHeaders() })
      .then((r) => {
        if (!r.ok) throw new Error("Unauthorized")
        return r.json()
      })
      .then((d) => {
        if (d.success && d.data?.parent) {
          const p = d.data.parent
          setParent({
            parent: {
              id: p.id,
              email: p.email,
              firstName: p.firstName ?? null,
              lastName: p.lastName ?? null,
            },
            students: Array.isArray(p.students) ? p.students : [],
          })
        }
      })
      .catch(() => router.replace("/parent/login"))
      .finally(() => setLoading(false))
  }, [router])

  useEffect(() => {
    if (!parent) return
    fetch("/api/parent/schedule", { credentials: "include", headers: parentAuthHeaders() })
      .then((r) => r.json())
      .then((d) => { if (d.success && d.data) setSchedule(d.data) })
  }, [parent])

  useEffect(() => {
    if (!parent) return
    fetch("/api/parent/class-messages", { credentials: "include", headers: parentAuthHeaders() })
      .then((r) => r.json())
      .then((d) => { if (d.success && d.data) setMessages(d.data) })
  }, [parent])

  useEffect(() => {
    if (!parent) return
    fetch("/api/parent/grades", { credentials: "include", headers: parentAuthHeaders() })
      .then((r) => r.json())
      .then((d) => { if (d.success && d.data) setGrades(d.data) })
  }, [parent])

  useEffect(() => {
    if (!parent) return
    fetch("/api/parent/notifications", { credentials: "include", headers: parentAuthHeaders() })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) {
          setNotifications({
            unreadCount: d.data.unreadCount ?? 0,
            list: Array.isArray(d.data.notifications) ? d.data.notifications : [],
          })
        }
      })
  }, [parent])

  const markNotificationsRead = () => {
    fetch("/api/parent/notifications", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json", ...parentAuthHeaders() },
      body: JSON.stringify({ markAllRead: true }),
    })
      .then((r) => r.json())
      .then((d) => { if (d.success) setNotifications((prev) => ({ ...prev, unreadCount: 0, list: prev.list.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })) })) })
  }

  const handleLogout = () => {
    if (typeof window !== "undefined") sessionStorage.removeItem("parent-token")
    fetch("/api/parent/auth/logout", { method: "POST", credentials: "include" }).then(() =>
      router.replace("/parent/login")
    )
  }

  if (loading || !parent) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/20 to-slate-50">
        <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
        <p className="mt-4 text-slate-500">Chargement…</p>
      </div>
    )
  }

  const childrenWithClass = parent.students.filter((s) => s.classId != null)
  const displayName = [parent.parent.firstName, parent.parent.lastName].filter(Boolean).join(" ") || parent.parent.email

  return (
    <div className="min-h-dvh">
      <header className="admin-mobile-header safe-top sticky top-0 z-10">
        <div className="flex items-center gap-2 px-3 min-h-[52px] py-2 sm:px-4">
          <div className="flex min-w-0 flex-1 items-center justify-center sm:justify-start">
            <Link href="/parent/dashboard" className="flex flex-col items-center sm:flex-row sm:gap-3">
              <Image
                src="/botoschool-logo-wide-v1.png"
                alt="BoToSchool"
                width={480}
                height={144}
                className="h-8 w-auto max-w-[148px] object-contain sm:h-9"
              />
              <span className="mt-0.5 text-[10px] font-medium text-slate-500 sm:mt-0 sm:text-xs">
                L&apos;excellence en mouvement
              </span>
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <div className="admin-avatar-ring hidden sm:flex">
              <Users className="h-4 w-4" />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="min-h-9 rounded-lg border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden sm:inline">Déconnexion</span>
            </Button>
          </div>
        </div>
      </header>

      {notifications.unreadCount > 0 && (
        <div className="bg-amber-50 border-b border-amber-200/80">
          <div className="max-w-4xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-600 shrink-0" />
              <p className="text-sm text-amber-900">
                <strong>{notifications.unreadCount} absence(s)</strong> enregistrée(s) pour vos enfants.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="border-amber-300 text-amber-800 hover:bg-amber-100"
                onClick={markNotificationsRead}
              >
                Marquer comme lu
              </Button>
              <Link href="/parent/absences">
                <Button
                  size="sm"
                  className="bg-amber-600 hover:bg-amber-700 text-white"
                  onClick={markNotificationsRead}
                >
                  Consulter les absences
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      <main className="portal-mobile-main mx-auto max-w-4xl space-y-6 p-3 sm:p-6 lg:pb-6">
        <PageEnter>
        <section>
          <div className="portal-hero relative z-10 mb-6 animate-portal-fade-up">
            <p className="text-sm font-medium text-blue-100">Espace parent · BoToSchool</p>
            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
              Bonjour{displayName ? ` ${displayName}` : ""}
            </h2>
            <p className="mt-2 max-w-lg text-sm text-blue-100/90 sm:text-base">
              Accédez aux notes, absences, communication et services de l&apos;établissement en un clic.
            </p>
          </div>
          <StaggerChildren className="portal-mobile-grid">
            <StaggerItem>
              <a href="#notes-enfants" className="block h-full">
                <Card className="portal-service-card group h-full w-full min-w-0 cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="rounded-xl bg-amber-100 p-3 text-amber-600 transition-colors group-hover:bg-amber-200/80">
                      <FileCheck className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">Notes</p>
                      <p className="text-sm text-slate-500">Bulletin des enfants (notes validées)</p>
                    </div>
                  </CardContent>
                </Card>
              </a>
            </StaggerItem>
            <StaggerItem>
              <Link href="/parent/absences" className="block h-full">
                <Card className="portal-service-card group h-full w-full min-w-0 cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="rounded-xl bg-blue-100 p-3 text-blue-600 transition-colors group-hover:bg-blue-200/80">
                      <ClipboardList className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">Absences</p>
                      <p className="text-sm text-slate-500">Détail par enfant, justifiées / non justifiées</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </StaggerItem>
            <StaggerItem>
              <Link href="/parent/communication" className="block h-full">
                <Card className="portal-service-card group h-full w-full min-w-0 cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="rounded-xl bg-rose-100 p-3 text-rose-600 transition-colors group-hover:bg-rose-200/80">
                      <MailWarning className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">Communication</p>
                      <p className="text-sm text-slate-500">Échanger avec l&apos;école (e-mail + accusé de réception)</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </StaggerItem>
            <StaggerItem>
              <Link href="/parent/orientation" className="block h-full">
                <Card className="portal-service-card group h-full w-full min-w-0 cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="rounded-xl bg-violet-100 p-3 text-violet-700 transition-colors group-hover:bg-violet-200/80">
                      <Compass className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">Orientation & Concours</p>
                      <p className="text-sm text-slate-500">Concours, inscriptions et réunions d&apos;information</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </StaggerItem>
            <StaggerItem>
              <Link href="/parent/transport" className="block h-full">
                <Card className="portal-service-card group h-full w-full min-w-0 cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="rounded-xl bg-emerald-100 p-3 text-emerald-600 transition-colors group-hover:bg-emerald-200/80">
                      <Bus className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">Transport scolaire</p>
                      <p className="text-sm text-slate-500">Suivi du bus en temps réel</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </StaggerItem>
            <StaggerItem>
              <Link href="/parent/association" className="block h-full">
                <Card className="portal-service-card group h-full w-full min-w-0 cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="rounded-xl bg-blue-100 p-3 text-blue-600 transition-colors group-hover:bg-blue-200/80">
                      <Users className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">Association des parents</p>
                      <p className="text-sm text-slate-500">Réunions, événements et participation</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </StaggerItem>
            <StaggerItem>
              <Link href="/parent/objets-perdus" className="block h-full">
                <Card className="portal-service-card group h-full w-full min-w-0 cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="rounded-xl bg-amber-100 p-3 text-amber-700 transition-colors group-hover:bg-amber-200/80">
                      <PackageSearch className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">Objets perdus</p>
                      <p className="text-sm text-slate-500">Signaler ou consulter les objets trouvés</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </StaggerItem>
          </StaggerChildren>
        </section>

        <Card className="rounded-xl border-slate-200/80 shadow-sm overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-slate-100">
                <Users className="w-4 h-4 text-slate-600" />
              </span>
              Mes enfants
            </CardTitle>
          </CardHeader>
          <CardContent>
            {parent.students.length === 0 ? (
              <p className="text-sm text-slate-500 py-2">Aucun enfant rattaché à ce compte.</p>
            ) : (
              <ul className="space-y-2">
                {parent.students.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/50 px-4 py-3 text-sm"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-semibold">
                      {s.firstName.charAt(0)}{s.lastName.charAt(0)}
                    </span>
                    <div>
                      <span className="font-medium text-slate-900">{s.firstName} {s.lastName}</span>
                      <span className="text-slate-500">{s.classe ? ` · ${s.classe.name}` : " · Pas de classe"}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card id="notes-enfants" className="rounded-xl border-slate-200/80 shadow-sm overflow-hidden scroll-mt-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-100">
                <FileCheck className="w-4 h-4 text-amber-600" />
              </span>
              Notes de mes enfants
            </CardTitle>
            <CardDescription className="text-sm text-slate-500">
              Les notes s&apos;affichent après validation par l&apos;administration (bulletin).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!grades ? (
              <p className="text-sm text-slate-500 py-2">Chargement des notes…</p>
            ) : grades.children.length === 0 ? (
              <p className="text-sm text-slate-500 py-2">Aucun enfant rattaché.</p>
            ) : grades.children.every((c) => c.modules.length === 0) ? (
              <p className="text-sm text-slate-500 py-2">Aucune note validée pour le moment. Les bulletins apparaîtront ici après validation par l&apos;administration.</p>
            ) : (
              <div className="space-y-6">
                {grades.children.map((child) => (
                  <div key={child.studentId} className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-slate-700 flex items-center gap-2">
                        <span className="h-7 w-7 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-semibold">
                          {child.firstName.charAt(0)}{child.lastName.charAt(0)}
                        </span>
                        {child.firstName} {child.lastName}
                      </p>
                      {child.overallAverage != null && (
                        <span className="text-sm font-semibold text-slate-800">Moy. gén. {child.overallAverage.toFixed(2)} / 20</span>
                      )}
                      {child.modules.length > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="ml-auto"
                          disabled={pdfDownloadingId === child.studentId}
                          onClick={async () => {
                            setPdfDownloadingId(child.studentId)
                            try {
                              const res = await fetch(`/api/parent/bulletin/pdf?studentId=${child.studentId}`, {
                                credentials: "include",
                                headers: parentAuthHeaders(),
                              })
                              if (!res.ok) throw new Error("Erreur")
                              const blob = await res.blob()
                              const url = URL.createObjectURL(blob)
                              const a = document.createElement("a")
                              a.href = url
                              a.download = `bulletin-${child.firstName}-${child.lastName}-${new Date().toISOString().slice(0, 10)}.pdf`.replace(/\s+/g, "-")
                              a.click()
                              URL.revokeObjectURL(url)
                            } finally {
                              setPdfDownloadingId(null)
                            }
                          }}
                        >
                          {pdfDownloadingId === child.studentId ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Download className="h-4 w-4 mr-1" />}
                          Télécharger bulletin PDF
                        </Button>
                      )}
                    </div>
                    {child.modules.length === 0 ? (
                      <p className="text-sm text-slate-500 pl-9">Aucune note validée.</p>
                    ) : (
                      <div className="pl-9 grid gap-3 sm:grid-cols-2">
                        {child.modules.map((mod) => (
                          <div key={mod.moduleName} className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-sm">
                            <p className="font-medium text-slate-800">{mod.moduleName}</p>
                            <p className="text-slate-600 mt-1">
                              {mod.grades.map((g) => g.value).join(" · ")}
                              <span className="ml-2 font-semibold text-slate-700">→ Moy. {mod.average.toFixed(2)} / 20</span>
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {childrenWithClass.length > 0 && schedule && (
          <Card className="rounded-xl border-slate-200/80 shadow-sm overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-blue-100">
                  <CalendarClock className="w-4 h-4 text-blue-600" />
                </span>
                Emploi du temps
              </CardTitle>
            </CardHeader>
            <CardContent>
              {Object.keys(schedule.slotsByClass).length === 0 ? (
                <p className="text-sm text-slate-500 py-2">Aucun créneau défini pour les classes.</p>
              ) : (
                <div className="space-y-6">
                  {childrenWithClass.map((child) => {
                    const classId = child.classId!
                    const slots = schedule.slotsByClass[classId] ?? []
                    const classe = child.classe
                    if (slots.length === 0) return null
                    return (
                      <div key={child.id} className="space-y-2">
                        <p className="text-sm font-medium text-slate-700 flex items-center gap-2">
                          <span className="h-6 w-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold">
                            {child.firstName.charAt(0)}{child.lastName.charAt(0)}
                          </span>
                          {child.firstName} {child.lastName} — {classe?.name}
                        </p>
                        <div className="overflow-x-auto rounded-xl border border-slate-200/80 text-sm shadow-inner bg-white/50">
                          <table className="w-full border-collapse">
                            <thead>
                              <tr className="bg-slate-100/80">
                                <th className="w-14 border-b border-r border-slate-200 p-2 text-left text-slate-600 text-xs font-medium">Heure</th>
                                {DAYS.map((d) => (
                                  <th key={d} className="border-b border-slate-200 p-2 text-center text-slate-600 text-xs font-medium min-w-[4rem]">{d}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {TIME_OPTIONS.map((timeLabel, rowIndex) => (
                                <tr key={timeLabel} className="border-b border-slate-100 last:border-0">
                                  <td className="border-r border-slate-200 p-1.5 text-slate-500 w-14 text-xs">{timeLabel}</td>
                                  {DAYS.map((_d, dayIndex) => {
                                    const slot = slots.find(
                                      (s) =>
                                        s.dayOfWeek === dayIndex &&
                                        rowIndex >= timeToRow(s.startTime) &&
                                        rowIndex < timeToRow(s.endTime)
                                    )
                                    const isStart = slot && rowIndex === timeToRow(slot.startTime)
                                    if (slot && !isStart) return null
                                    if (slot && isStart) {
                                      const rowSpan = timeToRow(slot.endTime) - timeToRow(slot.startTime)
                                      return (
                                        <td key={dayIndex} rowSpan={rowSpan} className="border-r border-slate-200 p-1 align-top">
                                          <div className="rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 p-2 text-white text-xs shadow-sm">
                                            <span className="font-semibold block">{slot.subject}</span>
                                            {slot.room && <span className="block opacity-90 mt-0.5">{slot.room}</span>}
                                          </div>
                                        </td>
                                      )
                                    }
                                    return <td key={dayIndex} className="border-r border-slate-100 p-1 bg-slate-50/30" />
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {childrenWithClass.length > 0 && messages && (
          <Card className="rounded-xl border-slate-200/80 shadow-sm overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-blue-100">
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                </span>
                Messages de l&apos;administration
              </CardTitle>
            </CardHeader>
            <CardContent>
              {Object.keys(messages.messagesByClass).length === 0 ? (
                <p className="text-sm text-slate-500 py-2">Aucun message.</p>
              ) : (
                <div className="space-y-6">
                  {childrenWithClass.map((child) => {
                    const classId = child.classId!
                    const msgs = messages.messagesByClass[classId] ?? []
                    const classe = child.classe
                    if (msgs.length === 0) return null
                    return (
                      <div key={child.id} className="space-y-2">
                        <p className="text-sm font-medium text-slate-700 flex items-center gap-2">
                          <span className="h-6 w-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold">
                            {child.firstName.charAt(0)}{child.lastName.charAt(0)}
                          </span>
                          {child.firstName} {child.lastName} — {classe?.name}
                        </p>
                        <ul className="space-y-3">
                          {msgs.slice(0, 20).map((m) => (
                            <li key={m.id} className="rounded-xl border border-slate-200/80 bg-white p-4 text-sm shadow-sm">
                              <div className="flex justify-between items-center text-slate-500 mb-2 text-xs">
                                <span className="font-medium text-slate-600">{m.senderLabel}</span>
                                <span>{new Date(m.createdAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span>
                              </div>
                              <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{m.text}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}
        </PageEnter>
      </main>
    </div>
  )
}
