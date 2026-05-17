# CampusSync — Email Reminders & Google Calendar Integration

## ✅ Server Startup Verified

```
Connected to MongoDB Atlas
[ReminderCron] ⏰ Reminder cron job started (runs every minute).
Server running on port 3000
```

---

## Architecture Overview

```mermaid
graph TD
    subgraph "Feature 1: Email Reminders"
        A["User Registers<br/>(POST /events/:id/register)"] --> B["registrationController"]
        B --> C["registrationService.registerUser()"]
        C --> D["parseOffset('1d' → ms)"]
        D --> E["Compute reminderAt<br/>= event.date - offset"]
        E --> F["Save Registration<br/>(reminderAt, reminderSent=false)"]
        G["node-cron (every min)"] --> H["reminderService.checkAndSendReminders()"]
        H --> I["Query: reminderAt ≤ now<br/>AND reminderSent = false"]
        I --> J["emailService.sendReminderEmail()"]
        J --> K["Nodemailer SMTP"]
        K --> L["📧 User Email"]
        J --> M["Mark reminderSent = true"]
    end

    subgraph "Feature 2: Google Calendar"
        N["GET /calendar/auth/url"] --> O["OAuth2 Consent URL"]
        O --> P["User Grants Access"]
        P --> Q["GET /calendar/auth/callback"]
        Q --> R["Exchange Code → Tokens"]
        R --> S["POST /calendar/events/:id/sync"]
        S --> T["googleCalendarService.addEventToCalendar()"]
        T --> U["📅 Google Calendar"]
    end
```

---

## Files Created / Modified

| File | Status | Purpose |
|------|--------|---------|
| [parseOffset.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/utils/parseOffset.js) | 🆕 Created | Converts `'1d'`, `'3h'`, `'30m'` → milliseconds |
| [emailService.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/services/emailService.js) | 🆕 Created | Nodemailer SMTP transport + HTML email template |
| [reminderService.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/services/reminderService.js) | ✏️ Enhanced | Batch processing, `Promise.allSettled`, detailed logging |
| [reminderCron.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/cron/reminderCron.js) | 🆕 Created | `node-cron` scheduler — runs every minute |
| [googleAuth.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/config/googleAuth.js) | 🆕 Created | OAuth2 client singleton, auth URL, token exchange |
| [googleCalendarService.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/services/googleCalendarService.js) | 🆕 Created | Add/remove/list Google Calendar events |
| [calendarController.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/controllers/calendarController.js) | 🆕 Created | HTTP endpoints for OAuth2 flow + calendar CRUD |
| [calendar.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/routes/calendar.js) | 🆕 Created | Express routes for `/api/calendar/*` |
| [Registration.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/models/Registration.js) | ✏️ Updated | Added compound index + `googleCalendarEventId` field |
| [registrationService.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/services/registrationService.js) | ✏️ Updated | Integrated `parseOffset`, returns deleted doc on unregister |
| [registrationController.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/controllers/registrationController.js) | ✏️ Updated | Accepts string offset, returns `googleCalendarEventId` on unregister |
| [index.js](file:///c:/Users/Acer/Desktop/CampusSync/backend/index.js) | ✏️ Updated | Mounts `/api/calendar`, starts cron after DB connect |
| [.env](file:///c:/Users/Acer/Desktop/CampusSync/backend/.env) | ✏️ Updated | Added SMTP + Google OAuth2 variables |
| [.env.example](file:///c:/Users/Acer/Desktop/CampusSync/backend/.env.example) | ✏️ Updated | Template with all new variables |

---

## Feature 1: Email Reminder System

### Data Flow

```
User registers with reminderOffset: '3h'
  → parseOffset('3h') = 10,800,000 ms
  → reminderAt = event.date - 10,800,000 ms
  → Saved to Registration document

Every minute (cron):
  → Query: { reminderSent: false, reminderAt: { $lte: now } }
  → For each: send email → mark reminderSent = true
```

### Offset Format Support

| Input | Meaning | Milliseconds |
|-------|---------|-------------|
| `'1d'` | 1 day before | 86,400,000 |
| `'3h'` | 3 hours before | 10,800,000 |
| `'30m'` | 30 minutes before | 1,800,000 |
| `24` (number) | 24 hours (backward compat) | 86,400,000 |

### Registration API Example

```bash
# Register with 3-hour reminder
curl -X POST http://localhost:3000/api/events/<eventId>/register \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{ "reminderOffset": "3h" }'
```

### MongoDB Index for Cron Performance

```javascript
// Compound index on Registration model
registrationSchema.index({ reminderSent: 1, reminderAt: 1 });
```

> [!IMPORTANT]
> This index is critical. Without it, the cron job would do a full collection scan every minute. With it, MongoDB can efficiently find `reminderSent: false` docs sorted by `reminderAt`.

### Batch Processing Strategy

- **Batch size**: 50 per cron tick (configurable in `reminderService.js`)
- **Fault isolation**: `Promise.allSettled` — one failed email doesn't block others
- **Orphan handling**: Skips registrations where user/event was deleted
- **No crash guarantee**: Triple-layer error handling (service → cron → node-cron)

---

## Feature 2: Google Calendar Integration

### OAuth2 Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    participant G as Google

    U->>F: Click "Connect Google Calendar"
    F->>B: GET /api/calendar/auth/url
    B->>F: { url: "https://accounts.google.com/..." }
    F->>G: Redirect to consent screen
    G->>B: GET /api/calendar/auth/callback?code=...
    B->>G: Exchange code for tokens
    G->>B: { access_token, refresh_token }
    B->>F: Return tokens
    F->>F: Store tokens (localStorage/state)
    
    U->>F: Click "Add to Google Calendar"
    F->>B: POST /api/calendar/events/:id/sync { tokens }
    B->>G: calendar.events.insert()
    G->>B: { id, htmlLink }
    B->>F: { googleEvent: { id, htmlLink } }
```

### Calendar API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/calendar/auth/url` | JWT | Get Google OAuth2 consent URL |
| `GET` | `/api/calendar/auth/callback` | — | OAuth2 callback (code → tokens) |
| `POST` | `/api/calendar/events/:id/sync` | JWT | Add event to Google Calendar |
| `DELETE` | `/api/calendar/events/:googleEventId` | JWT | Remove event from Google Calendar |
| `GET` | `/api/calendar/events` | JWT | List upcoming Google Calendar events |

### Usage Examples

```bash
# Step 1: Get OAuth URL
curl http://localhost:3000/api/calendar/auth/url \
  -H "Authorization: Bearer <jwt>"

# Step 2: (User visits URL, grants access, Google redirects to callback)

# Step 3: Sync event to Google Calendar
curl -X POST http://localhost:3000/api/calendar/events/<eventId>/sync \
  -H "Authorization: Bearer <jwt>" \
  -H "Content-Type: application/json" \
  -d '{ "tokens": { "access_token": "...", "refresh_token": "..." } }'
```

---

## Setup Instructions

### 1. SMTP (Gmail)

1. Go to [Google App Passwords](https://myaccount.google.com/apppasswords)
2. Generate an app password for "Mail"
3. Update `.env`:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=<16-char app password>
   ```

### 2. Google Calendar API

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Create an OAuth 2.0 Client ID (Web application)
3. Add redirect URI: `http://localhost:3000/api/calendar/auth/callback`
4. Enable "Google Calendar API" in the API Library
5. Update `.env`:
   ```env
   GOOGLE_CLIENT_ID=<client_id>.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=<client_secret>
   GOOGLE_REDIRECT_URI=http://localhost:3000/api/calendar/auth/callback
   ```

---

## Design Patterns Used

| Pattern | Where | Why |
|---------|-------|-----|
| **Controller → Service → Model** | All features | Separation of concerns |
| **Singleton** | `emailService`, `reminderService`, `oAuth2Client` | Reuse configured instances |
| **Lazy initialization** | `emailService._initTransporter()` | Don't crash at import if env vars missing |
| **Batch processing** | `reminderService` (limit 50) | Prevent SMTP/memory overload |
| **Fault isolation** | `Promise.allSettled` in reminder service | One failure doesn't stop others |
| **Defensive degradation** | Google auth warns but doesn't crash if unconfigured | Server still works without Google keys |
| **Compound indexing** | `{ reminderSent, reminderAt }` | O(log n) cron queries |

---

## Installed Packages

```
nodemailer    — SMTP email transport
node-cron     — Cron job scheduler
googleapis    — Google Calendar API SDK
```
