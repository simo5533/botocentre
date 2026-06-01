import { redirect } from "next/navigation"

/** Ancienne URL — redirection vers Communication */
export default function ParentReclamationRedirectPage() {
  redirect("/parent/communication")
}
