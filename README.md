# 💧 JALASAKHI
### Rural Water Complaint & Management System

**Connecting Communities. Managing Every Drop.**

JALASAKHI is a digital rural water complaint and management platform designed initially for **Praturu Gram Panchayat, Andhra Pradesh, India**.

It provides a unified platform connecting citizens, village volunteers, field workers, and Panchayat administrators to manage water-related complaints from initial reporting through verification, worker assignment, repair, and final resolution.

The platform aims to improve transparency, accountability, accessibility, and coordination in rural water management.

---

## 🌿 Project Overview

Rural communities frequently experience water-related problems such as pipeline leakage, interrupted water supply, contaminated water, borewell failures, and drainage issues.

Traditional complaint-handling processes can make it difficult for residents to report problems and track their progress.

JALASAKHI addresses these challenges through a centralized digital platform with role-based workflows, complaint tracking, geographical management, notifications, and administrative monitoring.

### Key Objectives

- Simplify water complaint registration.
- Improve communication between residents and Panchayat officials.
- Enable transparent complaint verification and tracking.
- Coordinate field workers and repair activities.
- Support volunteer-assisted complaint registration.
- Maintain digital records and accountability.
- Improve visibility into village-level water management.

---

## ✨ Features

### 👤 1. Citizen Portal
- Simple complaint registration.
- Water problem category selection.
- Location and GPS-based reporting.
- Optional photo and voice evidence.
- Complaint tracking and status history.
- Water supply schedule viewing.
- Notifications and updates.
- English and Telugu interface support.

### 🤝 2. Village Volunteer Portal
- Assisted complaint registration.
- Resident consent recording.
- Location and complaint details collection.
- Optional evidence submission.
- Assisted complaint tracking.
- Mobile-friendly interface.

### 🛠️ 3. Field Worker Portal
- Assigned task dashboard.
- Assignment acceptance and decline.
- Complaint inspection.
- Repair progress updates.
- Material-delay reporting.
- Completion evidence submission.
- Work history and notifications.

### 🏛️ 4. Panchayat Administrator Dashboard
- Complaint overview and monitoring.
- Complaint verification and prioritisation.
- Field worker management.
- Worker assignment and reassignment.
- Volunteer coordination.
- Citizen and user management.
- Village and geographical management.
- Water supply schedule management.
- Analytics and reports.
- Audit logs and system settings.

### 🗺️ 5. GIS Map View
- Geographic complaint visualisation.
- Village and ward filtering.
- Water infrastructure management.
- Overhead tank and handpump locations.
- Borewell and distribution-point records.
- Pipeline mapping.
- Geographic boundary support.

Only registered and verified geographical information is displayed. Missing coordinates and boundaries are not fabricated.

### 📊 6. Analytics & Reports
- Complaint statistics.
- Complaint status distribution.
- Village-wise comparisons.
- Worker performance monitoring.
- Resolution-time analysis.
- Date-based filtering.
- CSV exports.
- Printable reports.

### 🔔 7. Notifications
- Complaint submission updates.
- Verification notifications.
- Worker assignment alerts.
- Repair progress notifications.
- Resolution updates.
- Volunteer announcements.
- Water schedule notifications.

### 📅 8. Water Supply Schedule
- Manual schedule creation.
- Schedule publishing.
- Effective dates and recurrence.
- Village and habitation-level scheduling.
- Schedule version history.
- Citizen schedule visibility.

### 🔐 9. Security & Audit
- Supabase authentication.
- Role-based access control.
- Row-Level Security (RLS).
- Protected administrative operations.
- Complaint status history.
- Immutable audit records.
- Server-side secret protection.
- Controlled complaint assignment and resolution.

---

## 🔄 Complaint Management Workflow

```text
       CITIZEN / VOLUNTEER
                |
                ▼
       REPORT WATER PROBLEM
                |
                ▼
       COMPLAINT REGISTRATION
                |
                ▼
       ADMINISTRATOR VERIFICATION
                |
                ▼
        PRIORITY DETERMINATION
                |
                ▼
        FIELD WORKER ASSIGNMENT
                |
                ▼
          WORKER ACCEPTS TASK
                |
                ▼
         INSPECTION & REPAIR
                |
                ▼
       COMPLETION EVIDENCE SUBMITTED
                |
                ▼
       ADMINISTRATOR REVIEWS WORK
                |
                ▼
         COMPLAINT RESOLVED
                |
                ▼
       CITIZEN RECEIVES NOTIFICATION
```

**Important:** Field workers submit completion requests. Only authorised Panchayat administrators can approve completion and mark complaints as resolved.

---

## 🏗️ System Architecture

```text
┌───────────────────────────────────────────┐
│              USER INTERFACES              │
├───────────────────────────────────────────┤
│                                           │
│  Citizen Portal       Volunteer Portal    │
│  Worker Portal        Admin Dashboard     │
│                                           │
└─────────────────────┬─────────────────────┘
                      │
                      ▼
┌───────────────────────────────────────────┐
│             APPLICATION LAYER             │
├───────────────────────────────────────────┤
│                                           │
│  React 19             TypeScript           │
│  Vite 8               Tailwind CSS 4       │
│  Lucide React         React Router         │
│                                           │
└─────────────────────┬─────────────────────┘
                      │
                      ▼
┌───────────────────────────────────────────┐
│              BACKEND LAYER                │
├───────────────────────────────────────────┤
│                                           │
│  Node.js              Express 4            │
│  Authentication      Admin APIs           │
│  Role Validation     Secure Operations    │
│                                           │
└─────────────────────┬─────────────────────┘
                      │
                      ▼
┌───────────────────────────────────────────┐
│             DATABASE & SECURITY           │
├───────────────────────────────────────────┤
│                                           │
│  Supabase             PostgreSQL           │
│  Supabase Auth        Row-Level Security   │
│  Database Functions  Audit Logs            │
│                                           │
└─────────────────────┬─────────────────────┘
                      │
                      ▼
┌───────────────────────────────────────────┐
│             EXTERNAL SERVICES             │
├───────────────────────────────────────────┤
│                                           │
│  OpenStreetMap        Optional Gemini     │
│  Optional IVR         Optional Telephony  │
│                                           │
└───────────────────────────────────────────┘
```

---

## 🧰 Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS 4 |
| Backend | Node.js, Express 4 |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Security | Row-Level Security |
| Mapping | React Leaflet, Leaflet, OpenStreetMap |
| Icons | Lucide React |
| Package Manager | npm / Bun |
| AI Integration | Gemini API (optional) |

---

## 📁 Project Structure

```text
JALASAKHI/
│
├── src/
│   ├── components/
│   │   ├── auth/
│   │   ├── citizen/
│   │   ├── volunteer/
│   │   ├── worker/
│   │   ├── views/
│   │   └── map/
│   │
│   ├── services/
│   ├── config/
│   ├── lib/
│   └── types/
│
├── server/
│   ├── adminUsers.ts
│   ├── ivrConfig.ts
│   ├── ivrEngine.ts
│   ├── ivrSecurity.ts
│   └── ivrSupabase.ts
│
├── supabase/
│   └── schema.sql
│
├── server.ts
├── .env.example
├── package.json
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites

- Node.js 20 or newer.
- npm or Bun.
- A Supabase project.
- Git.

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
```

```bash
cd JALASAKHI
```

### 2. Install Dependencies

```bash
npm install --legacy-peer-deps
```

### 3. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Configure the following variables.

**Frontend configuration:**

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**Server configuration:**

```env
SUPABASE_SERVICE_ROLE_KEY=your_server_only_service_role_key
APP_URL=http://localhost:3000
PORT=3000
```

Never expose the Supabase service-role key in frontend code or variables prefixed with `VITE_`.

### 4. Configure Supabase

1. Create a Supabase project.
2. Open the Supabase SQL Editor.
3. Execute the database schema and required migrations.
4. Configure authentication.
5. Create authorised user profiles with appropriate roles.
6. Verify Row-Level Security policies.
7. Configure Storage buckets and policies if evidence uploads are required.

Database setup should use the project's complete migration history, not just the initial schema file.

### 5. Start Development Server

```bash
npm run dev
```

Application:

```text
http://localhost:3000
```

### 6. Health Check

```bash
curl http://localhost:3000/api/health
```

---

## 🚀 Production Build

Build the frontend:

```bash
npm run build
```

Start the production server:

```bash
NODE_ENV=production npm start
```

The Express server serves the production frontend and API routes using the configured port.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build production frontend |
| `npm start` | Start production server |
| `npm run preview` | Preview Vite build |
| `npm run lint` | Run TypeScript checks |
| `npm run clean` | Remove generated build files |

---

## 🌐 Language & Accessibility

JALASAKHI is designed with rural accessibility in mind.

- English and Telugu interface support.
- Mobile-responsive portals.
- Simple complaint registration.
- Clear complaint status indicators.
- Volunteer-assisted reporting.
- Support for location-based complaint registration.

---

## ☎️ IVR Integration

JALASAKHI includes a planned IVR architecture for supporting residents using basic keypad mobile phones.

Potential integrations include:

- Twilio.
- Exotel.
- Generic JSON webhook integration.
- DTMF keypad navigation.
- Voice prompts.
- Complaint status enquiries.
- IVR call-flow simulation.

**Current status:** Live telephony integration is postponed and not configured. The IVR simulator and existing code should not be interpreted as an active telephone service.

---

## 🔒 Security Considerations

- Supabase authentication manages user sessions.
- Role-based permissions control application access.
- RLS restricts database operations.
- Privileged account provisioning uses trusted server-side operations.
- Service-role credentials remain server-side.
- Complaint status history maintains accountability.
- Audit logs preserve administrative activity.
- Workers cannot independently resolve complaints.
- Residents cannot modify administrative complaint decisions.

---

## 🗺️ Initial Deployment Scope

**Initial demonstration location:**

Praturu Gram Panchayat  
Andhra Pradesh, India.

The platform is designed to support expansion across multiple Gram Panchayats, villages, habitations and wards.

The initial village is a demonstration deployment, not a geographical limitation of the application.

---

## 🔮 Future Enhancements

- Android citizen application.
- Live IVR integration for basic mobile phones.
- Expanded Telugu voice interaction.
- Additional regional language support.
- Advanced complaint analytics.
- More comprehensive GIS infrastructure mapping.
- Secure SMS and voice notification integrations.
- Additional Panchayat deployments.

---

## 🎯 Project Vision

To make rural water complaint management more transparent, accessible and accountable by connecting citizens, volunteers, field workers and Panchayat administrators through one unified digital platform.

**JALASAKHI – Connecting Communities. Managing Every Drop.**

---

*Developed as a rural civic technology initiative for improving water complaint management and Panchayat-level coordination.*
