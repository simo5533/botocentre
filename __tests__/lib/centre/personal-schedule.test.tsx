import React from "react"
import { render, screen, within } from "@testing-library/react"
import { PersonalSchedule } from "@/frontend/components/calendar/PersonalSchedule"
import type { PersonalScheduleSlot } from "@/lib/subjects/groups"

const maths: PersonalScheduleSlot = {
  id: 1,
  classId: 10,
  className: "Maths A",
  dayOfWeek: 0,
  startTime: "09:00",
  endTime: "10:00",
  subject: "Mathématiques",
  room: "Salle 1",
}

it("affiche chaque séance même en cas de chevauchement et respecte les horaires consécutifs", () => {
  const physics = { ...maths, id: 2, classId: 20, className: "Physique B", subject: "Physique", startTime: "09:30", room: "Salle 2" }
  const english = { ...maths, id: 3, classId: 30, className: "Anglais C", subject: "Anglais", startTime: "10:00", endTime: "11:00" }
  const saturday = { ...maths, id: 4, dayOfWeek: 5 }
  render(<PersonalSchedule slots={[saturday, english, physics, maths]} />)

  const sessions = within(screen.getByRole("list", { name: "Lundi" })).getAllByRole("listitem")
  expect(sessions).toHaveLength(3)
  expect(within(sessions[0]).getByText("Maths A · Salle 1")).toBeTruthy()
  expect(within(sessions[1]).getByText("Physique B · Salle 2")).toBeTruthy()
  expect(within(sessions[2]).getByText("Anglais")).toBeTruthy()
  expect(screen.getAllByText("Chevauchement horaire")).toHaveLength(2)
  expect(within(sessions[2]).queryByText("Chevauchement horaire")).toBeNull()
  expect(within(screen.getByRole("list", { name: "Samedi" })).getAllByRole("listitem")).toHaveLength(1)
})

it("indique quand aucune séance n'est programmée", () => {
  render(<PersonalSchedule slots={[]} />)
  expect(screen.getByText("Aucune séance programmée.")).toBeTruthy()
  expect(screen.queryByRole("list")).toBeNull()
})