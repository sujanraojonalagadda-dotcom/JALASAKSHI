# JALASAKHI – Security & Access Control

## 1. Overview

JALASAKHI follows a security-first architecture to protect citizen information, complaint records, field worker activities and Panchayat administrative data.

The application uses Supabase Authentication, PostgreSQL Row Level Security (RLS), database triggers, role-based permissions and audit logging to enforce access restrictions.

Security is applied across the frontend, backend and database layers.

## 2. Authentication

JALASAKHI uses **Supabase Auth** for user authentication.

Security principles:

- Users must authenticate before accessing protected dashboards.
- Each authenticated user is associated with a profile.
- User roles are retrieved from trusted database records.
- Frontend role selection does not grant actual permissions.
- Protected routes check authentication and authorization.
- Suspended or inactive accounts must not receive normal application access.
- Passwords must never be stored in application tables or logs.

### Supported User Roles

| Role | Access |
|---|---|
| Administrator | Authorized Panchayat management functions |
| Field Worker | Assigned complaints and personal work records |
| Village Volunteer | Volunteer-assisted complaint registration and assigned activities |
| Citizen | Own complaints, schedules and notifications |

## 3. Role-Based Access Control (RBAC)

JALASAKHI implements role-based access control.

Each role has specific permissions.

### Administrator
- Verify or reject complaints.
- Assign and reassign field workers.
- Manage users and volunteer assignments.
- Manage water supply schedules.
- View analytics and reports.
- Access authorized audit records.
- Manage application settings.

### Field Worker
- View assigned complaints.
- Accept or decline assignments.
- Update permitted work statuses.
- Submit repair progress and completion evidence.
- View personal work history.
- Cannot independently approve final complaint resolution.

### Village Volunteer
- Assist citizens with complaint registration.
- View permitted assisted-report records.
- Cannot independently verify, assign or resolve complaints.

### Citizen
- Register water-related complaints.
- View personal complaint history.
- Track complaint progress.
- View published water supply schedules.
- Access personal notifications.

## 4. Database Security – Row Level Security

JALASAKHI uses PostgreSQL Row Level Security through Supabase.

RLS policies restrict database access according to authenticated user identity, role and permitted village-level scope.

Security objectives:

- Citizens can access only their permitted records.
- Field workers can access their authorized assignments.
- Volunteers can access permitted volunteer activities.
- Administrators are restricted to their authorized administrative scope.
- Unauthorized cross-user and cross-village access is blocked.
- Sensitive database operations require appropriate authorization.

RLS is enforced at the database level rather than relying only on frontend route restrictions.

## 5. Database Protection Mechanisms

JALASAKHI uses database triggers and constraints to enforce important business rules.

Implemented protection areas include:

- Worker assignment ownership protection.
- Prevention of unauthorized complaint reassignment.
- Restriction of worker-controlled complaint fields.
- Protection against unauthorized status changes.
- Immutable complaint status history.
- Immutable audit records.
- Notification recipient protection.
- Validation of volunteer-assisted complaint submissions.
- Water supply schedule history protection.
- Application settings secret protection.
- Geographic hierarchy validation.

These controls help prevent unauthorized modifications even when requests are made directly against the database API.

## 6. Complaint Lifecycle Security

Complaint status changes follow an authorized workflow.

**Complaint Lifecycle:**

Submitted → Pending Verification → Verified → Assigned → Accepted → Inspection Started → Repair In Progress → Completion Submitted → Resolved.

Security rules:

1. Citizens cannot directly verify or resolve complaints.
2. Volunteers cannot change complaint priority or administrative status.
3. Field workers can update only permitted work-related information.
4. Field workers cannot approve their own final complaint resolution.
5. Completion requests must be reviewed by an authorized administrator.
6. Every important status transition is recorded in complaint history.

## 7. Audit Logging

JALASAKHI maintains audit records for important administrative and operational activities.

Audit logging supports:

- Tracking administrative actions.
- Recording important data changes.
- Identifying the responsible actor.
- Maintaining timestamps.
- Supporting investigation of unauthorized activities.
- Maintaining historical accountability.

Audit records are protected against unauthorized direct modification and deletion through database-level controls.

Sensitive information should not be included in audit messages.

## 8. Secret and API Key Protection

Sensitive credentials must remain on trusted server-side environments.

### Public Configuration

The following frontend variables may be used:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

The Supabase anonymous key is intended for public client use and must always be protected by correct RLS policies.

### Server-Side Secrets

The following must never be exposed in frontend code:

- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`
- Authentication provider secrets.
- Webhook signing secrets.
- Other private API credentials.

Never:

- Commit `.env` files to GitHub.
- Include private keys in frontend bundles.
- Use `VITE_` prefixes for server-side secrets.
- Print credentials in application logs.
- Share passwords or tokens in screenshots.

Use `.env.example` with placeholder values for documentation.

## 9. User Management Security

Administrative user provisioning must use a trusted server-side mechanism or secured Supabase Edge Function.

Security requirements:

- Only authorized administrators can initiate user management operations.
- User roles must be validated server-side.
- Account activation and suspension must be authorized.
- Users must not be able to assign themselves administrative privileges.
- Password reset operations must use secure authentication mechanisms.
- Administrative actions must be auditable.

## 10. File Upload Security

Complaint images and supporting evidence require controlled storage.

Recommended protections:

- Use a private Supabase Storage bucket.
- Restrict access through appropriate Storage policies.
- Validate file type and size.
- Generate unique file paths.
- Prevent unauthorized users from accessing other users' evidence.
- Avoid storing sensitive files in public buckets.

**Implementation note:** Actual media upload functionality depends on configuring the `complaint-media` storage bucket and its access policies.

## 11. Application Settings Security

The application settings module includes database-level protections.

Security controls include:

- Restricted settings access.
- Secret-like key blocking.
- Historical deletion protection.
- Immutable audit triggers.
- Role-based access to configuration operations.

Private credentials must be maintained in server-side environment variables rather than application settings.

## 12. IVR Security Status

IVR integration is currently postponed.

No active telephony provider credentials are required for the current deployment.

When IVR is implemented, it should include:

- Webhook signature verification.
- Authentication of incoming provider requests.
- Rate limiting.
- Input validation.
- Secure handling of caller information.
- Server-side credential storage.
- Protection against replay and unauthorized requests.

## 13. Security Testing

Security verification should cover:

| Test Area | Expected Result |
|---|---|
| Unauthorized dashboard access | Blocked |
| Citizen accessing another citizen's records | Blocked |
| Worker accessing unrelated assignments | Blocked |
| Volunteer changing complaint priority | Blocked |
| Worker independently resolving complaints | Blocked |
| Unauthorized status-history modification | Blocked |
| Unauthorized audit-log modification | Blocked |
| Unauthorized notification access | Blocked |
| Secret-like application settings | Blocked |
| Unauthorized geographic modifications | Blocked |

Previously reported database security verification checks passed for several implemented modules. Full end-to-end security validation remains part of the integration testing process.

## 14. Security Best Practices

Developers and administrators should follow these practices:

1. Keep all private credentials outside source control.
2. Use environment variables for configuration.
3. Never expose the Supabase service-role key in frontend code.
4. Apply RLS policies to sensitive tables.
5. Validate all user input.
6. Enforce permissions at the backend and database levels.
7. Maintain database migrations under version control.
8. Review audit logs regularly.
9. Use HTTPS in deployed environments.
10. Test authorization after every security-related change.

## 15. Known Security Dependencies

The following items require configuration or further verification before production deployment:

- Supabase Storage bucket and policies for complaint evidence.
- Secure server-side user provisioning.
- Production environment secret management.
- Complete end-to-end authorization testing.
- Deployment HTTPS and operational monitoring.
- Backup and recovery procedures.

## 16. Security Philosophy

JALASAKHI follows three important principles:

**Privacy:** Users should access only the information required for their role.

**Accountability:** Important administrative and operational actions should be traceable.

**Integrity:** Critical complaint workflows and records should be protected against unauthorized changes.

---

**JALASAKHI – Secure, Accountable and Transparent Rural Water Management.**
