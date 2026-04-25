# Diagramme de classes – Student Portal App

Diagrammes basés sur le modèle de données Prisma (`prisma/schema.prisma`). Le schéma étant volumineux, les classes sont regroupées en **plusieurs vues Mermaid** (domaines métier).

---

## 0. Image PNG (photo / export visuel)

Fichier image du projet : **`docs/diagramme-classes.png`** — vue synthèse des classes principales (lisible comme une « photo » du modèle). Les blocs Mermaid ci-dessous restent la source détaillée ; pour un autre rendu PNG, exportez depuis [mermaid.live](https://mermaid.live).

![Diagramme de classes – Student Portal (PNG)](diagramme-classes.png)

**Export rapide (photo synthèse étendue)** : `docs/diagramme-classes-rapide.png`

![Diagramme de classes – synthèse rapide](diagramme-classes-rapide.png)

---

## 1. Vue « Identité, classe, parents, association »

```mermaid
%%{init: {
  "theme": "base",
  "themeVariables": {
    "background": "#ffffff",
    "primaryTextColor": "#000000",
    "lineColor": "#000000",
    "classText": "#000000",
    "classBox": "#ffffff",
    "classBoxBorder": "#000000"
  }
}}%%
classDiagram
  direction TB

  class Student {
    +int id
    +string email
    +string firstName
    +string lastName
    +string filiere
    +string annee
    +int? classId
    +int? parentId
    +string financialStatus
    +bool isLoginBlocked
    +bool twoFactorEnabled
  }

  class Parent {
    +int id
    +string email
    +string? firstName
    +string? lastName
  }

  class Admin {
    +int id
    +string email
    +string role
    +bool isActive
    +string? phone
    +string? department
    +string? modules
  }

  class Classe {
    +int id
    +string name
    +string? filiere
    +string? annee
    +int capacity
  }

  class ClassMessage {
    +int id
    +int classId
    +int? adminId
    +int? senderId
    +string text
  }

  class ClassScheduleSlot {
    +int id
    +int classId
    +int dayOfWeek
    +string startTime
    +string endTime
    +string subject
    +int? professorId
  }

  class ClassAbsence {
    +int id
    +int classScheduleSlotId
    +int studentId
    +string date
    +bool? justified
  }

  class ParentAssociation {
    +int id
    +string nomAssociation
    +int presidentId
  }

  class AssociationMember {
    +int id
    +int parentId
    +int associationId
    +string role
  }

  class Meeting {
    +int id
    +int associationId
    +string titre
    +DateTime date
  }

  class AssociationEvent {
    +int id
    +int associationId
    +string nom
    +DateTime date
  }

  class AssociationEventRegistration {
    +int id
    +int eventId
    +int parentId
  }

  class ParentNotification {
    +int id
    +int parentId
    +string type
    +int? absenceId
  }

  Parent "1" --> "*" Student : enfants
  Classe "1" --> "*" Student : inscrits
  Classe "1" --> "*" ClassMessage
  Admin "0..1" --> "*" ClassMessage : envoi
  Student "0..1" --> "*" ClassMessage : sender legacy
  Classe "1" --> "*" ClassScheduleSlot
  Admin "0..1" --> "*" ClassScheduleSlot : professeur
  ClassScheduleSlot "1" --> "*" ClassAbsence
  Student "1" --> "*" ClassAbsence
  Parent "1" --> "*" ParentNotification
  Parent "1" --> "*" ParentAssociation : président
  ParentAssociation "1" --> "*" AssociationMember
  Parent "1" --> "*" AssociationMember
  ParentAssociation "1" --> "*" Meeting
  ParentAssociation "1" --> "*" AssociationEvent
  AssociationEvent "1" --> "*" AssociationEventRegistration
  Parent "1" --> "*" AssociationEventRegistration
```

---

## 2. Vue « Notes, modules, décisions d’année, notifications admin »

```mermaid
%%{init: {
  "theme": "base",
  "themeVariables": {
    "background": "#ffffff",
    "primaryTextColor": "#000000",
    "lineColor": "#000000",
    "classText": "#000000",
    "classBox": "#ffffff",
    "classBoxBorder": "#000000"
  }
}}%%
classDiagram
  direction TB

  class Student {
    +int id
  }

  class Admin {
    +int id
  }

  class StudentGrade {
    +int id
    +int studentId
    +int professorId
    +string moduleName
    +int semester
    +int gradeIndex
    +float value
    +DateTime? validatedAt
  }

  class ModuleGradeConfig {
    +int id
    +int professorId
    +int classId
    +string moduleName
    +int numGrades
  }

  class ProfessorDispo {
    +int id
    +int professorId
    +int dayOfWeek
    +string startTime
    +string endTime
  }

  class StudentYearDecision {
    +int id
    +int studentId
    +string schoolYear
    +string decision
    +float? average
    +bool pendingOrientationChoice
  }

  class ModuleParAnnee {
    +int id
    +string annee
    +string moduleName
    +int coefficient
    +int heures
    +int dureeSeanceHeures
  }

  class AdminNotification {
    +int id
    +int adminId
    +string type
    +string? linkUrl
  }

  Student "1" --> "*" StudentGrade
  Admin "1" --> "*" StudentGrade : professeur
  Admin "1" --> "*" ProfessorDispo
  Student "1" --> "*" StudentYearDecision
  Admin "1" --> "*" AdminNotification
```

> **ModuleGradeConfig** : les champs `professorId` et `classId` sont des entiers sans relation Prisma explicite (`@@unique([professorId, classId, moduleName])` seulement).

---

## 3. Vue « Attestations, chat, RAG, audit, préférences, calendrier, transport, cantine »

```mermaid
%%{init: {
  "theme": "base",
  "themeVariables": {
    "background": "#ffffff",
    "primaryTextColor": "#000000",
    "lineColor": "#000000",
    "classText": "#000000",
    "classBox": "#ffffff",
    "classBoxBorder": "#000000"
  }
}}%%
classDiagram
  direction TB

  class Student {
    +int id
  }

  class AttestationRequest {
    +int id
    +int studentId
    +string status
    +string? downloadUrl
  }

  class ChatMessage {
    +int id
    +int studentId
    +string sender
    +string text
  }

  class UserPreferences {
    +int id
    +int studentId
    +string theme
    +string effectsLevel
  }

  class StudentNotification {
    +int id
    +int studentId
    +string type
    +string title
  }

  class TransportPlan {
    +int id
    +string name
    +bool active
    +int sortOrder
  }

  class StudentTransportChoice {
    +int id
    +int studentId
    +int planId
    +string schoolYear
  }

  class StudentTransportHebergementChoice {
    +int id
    +int studentId
    +string schoolYear
    +bool wantsTransport
    +bool wantsHebergement
  }

  class CanteenSubscription {
    +int id
    +int studentId
    +string month
  }

  class CanteenReservation {
    +int id
    +int studentId
    +DateTime mealDate
    +int? subscriptionId
  }

  class KnowledgeDocument {
    +int id
    +string title
    +string category
  }

  class KnowledgeChunk {
    +int id
    +int documentId
    +int chunkIndex
    +string content
  }

  class AuditLog {
    +int id
    +string actorType
    +int actorId
    +string action
    +string status
  }

  class CalendarEvent {
    +int id
    +string title
    +string date
    +string type
  }

  class WeeklyMenu {
    +int id
    +DateTime weekStart
    +string menu
  }

  class AppConfig {
    +int id
    +string key
    +string value
  }

  class Room {
    +int id
    +string name
    +string? zone
  }

  Student "1" --> "*" AttestationRequest
  Student "1" --> "*" ChatMessage
  Student "1" --> "0..1" UserPreferences
  Student "1" --> "*" StudentNotification
  Student "1" --> "*" StudentTransportChoice
  TransportPlan "1" --> "*" StudentTransportChoice
  Student "1" --> "*" StudentTransportHebergementChoice
  Student "1" --> "*" CanteenSubscription
  Student "1" --> "*" CanteenReservation
  CanteenSubscription "1" --> "*" CanteenReservation
  KnowledgeDocument "1" --> "*" KnowledgeChunk
```

> **AuditLog**, **CalendarEvent**, **WeeklyMenu**, **AppConfig**, **Room** : pas de clé étrangère vers `Student` / `Admin` dans Prisma (références logiques ou données autonomes). **AuditLog** : `actorId` désigne un `Student` ou un `Admin` selon `actorType`.

---

## 4. Légende synthétique des cardinalités (Prisma)

| Côté parent | Côté enfant | Exemple |
|-------------|-------------|---------|
| 1 | 0..1 | `Student` → `UserPreferences` |
| 1 | * | `Student` → `AttestationRequest`, `Classe` → `Student`, etc. |
| 0..1 | * | `Admin` → `ClassScheduleSlot` (professeur optionnel) |

---

## 5. Énumérations / chaînes contrôlées (schéma)

- **Admin.role** : `ADMIN` \| `SUPER_ADMIN` \| `SCOLARITE` \| `STAFF` \| `PROFESSEUR`
- **AttestationRequest.status** : `EN_COURS` \| `TERMINEE` \| `ANNULEE`
- **ChatMessage.sender** : `USER` \| `ASSISTANT`
- **Student.financialStatus** : `PAID` \| `UNPAID` (défaut `PAID`)
- **StudentYearDecision.decision** : `REDOUBLEMENT` \| `PASSAGE`
- **AuditLog.actorType** : `STUDENT` \| `ADMIN` ; **status** : `SUCCESS` \| `ERROR`

---

## 6. Afficher les diagrammes

Les blocs utilisent `%%{init: ...}%%` pour un rendu **fond blanc / texte noir** dans la preview.

- **VS Code** : extension « Mermaid » ou « Markdown Preview Mermaid Support ».
- **En ligne** : [mermaid.live](https://mermaid.live)
- **GitHub / GitLab** : rendu automatique du Mermaid dans ce fichier Markdown.
