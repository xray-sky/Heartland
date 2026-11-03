# Login Screen Implementation Plan

## Goal

Implement the separate sign-in and sign-up screens from the Heartland Figma
design and connect them to the deployed backend. A successful operation should
create or restore a backend session and open the authenticated app experience.

## Current backend context

The deployed backend is reachable at:

```text
http://heartland-env.eba-2ajphcdc.us-east-2.elasticbeanstalk.com
```

Its health endpoint has been verified:

```text
GET /status -> 200 OK
It works.
```

The backend uses a persistent AWS database for database records, including
users and sessions. Photo files are currently stored on the Elastic Beanstalk
instance and may need to be reloaded after a redeployment; that does not block
login.

The backend API is registered in
`backend/src/main/java/edu/uw/Heartland.java`. The login implementation is in
`backend/src/main/java/edu/uw/heartland/api/UserController.java`.

## Authentication API contracts

### Login

Request:

```http
POST /login
Content-Type: application/json
```

```json
{
  "username": "demo-user",
  "password": "demo-password"
}
```

Success (`200`):

```json
{
  "session_id": "session-token",
  "expires": "timestamp"
}
```

Authentication failures return `401` with a JSON body containing `message`.
Unexpected backend failures may return `500` with the same shape. The API
reference in `doc/api-ref-v1-draft.md` is explicitly a draft, so the deployed
behavior and backend implementation are authoritative.

### Account creation

Request:

```http
POST /join
Content-Type: application/json
```

```json
{
  "username": "new-demo-user",
  "password": "demo-password"
}
```

Success (`200`) has the same response shape as login:

```json
{
  "session_id": "session-token",
  "expires": "timestamp"
}
```

The backend creates the user in the configured database, authenticates the new
user, and creates a session. Because the deployed backend uses the persistent
AWS database, a successfully created account remains available to future app
runs and other clients using that deployment.

If the username already exists, the backend returns `409` with a JSON
`message`. Do not retry account creation automatically on a conflict.

## Figma-confirmed screen structure

The `Heartland Design` page in the `Heartland App` Figma file contains two
separate mobile frames:

- `0a - Sign In` (`390 x 844`)
- `0b - Sign Up` (`390 x 844`)

Both screens share the Heartland branding and form styling. The sign-in screen
has a bottom sign-up link, and the sign-up screen has a bottom sign-in link.
Those links should navigate to the corresponding routes; they should not
submit the current form.

The sign-in screen includes:

- Username or email field
- Password field
- Forgot-password text/link
- `Log in` button
- Bottom sign-up navigation link

The sign-up screen includes:

- Username or email field
- Password field
- `Create Account` button
- Bottom sign-in navigation link

The Figma frames do not require a combined authentication screen.

## Scope

### Included

- Separate sign-in and sign-up routes with Figma-matched layouts
- Username and password fields
- Required-field validation only
- Typed API client for `POST /login` and `POST /join`
- Session state for the running app
- Loading, success, network-error, and invalid-credential states
- Navigation from login to the existing tab layout
- Tests and TypeScript validation

### Not included

- Password reset or social login
- Permanent credential storage
- Backend/database changes
- Photo storage changes

## Proposed frontend changes

- Add `mobile/src/app/login.tsx` for the sign-in route.
- Add `mobile/src/app/signup.tsx` for the account-creation route.
- Add `mobile/src/lib/api.ts` for typed requests and the configurable base URL.
- Add `mobile/src/lib/session.ts` for the current session, or use an equivalent
  small session provider if the app already establishes one during implementation.
- Update `mobile/src/app/_layout.tsx` to expose login and authenticated routes.
- Add only reusable controls to `mobile/src/components/`.
- Extend `mobile/src/constants/theme.ts` for any Figma values not already present.

The API base URL must be centralized rather than embedded in the screen. The
initial demo value should be the deployed URL above. Keep the design ready for
an environment switch later, such as a local backend URL or a future HTTPS
production URL.

Because the current deployment URL is `http`, verify that Expo Go and the
target device permit the request. If the device or production configuration
requires HTTPS, the backend deployment must provide an HTTPS URL; do not hide
this failure with a mock success.

## Figma inspection checklist

Before implementation, inspect the Login frame in the shared Heartland Figma
file and record:

- Exact copy and capitalization
- Logo or illustration asset
- Font family, size, weight, and line height
- Background, input, border, and button colors
- Input and button dimensions, radii, and spacing
- Focused, disabled, and pressed states
- Keyboard and safe-area behavior
- Sign-up, guest, or forgot-password actions, if present

Reuse the existing theme tokens where they match. Add missing design values to
`theme.ts` instead of hard-coding them in the screen.

## User flow

1. The root route determines whether an app session is available.
2. With no session, the user sees the sign-in screen.
3. The bottom sign-up link navigates to the sign-up screen.
4. The bottom sign-in link navigates back to the sign-in screen.
5. The user enters the required fields.
6. Empty fields are rejected locally with field-level feedback.
7. Submit enters a pending state and prevents duplicate requests.
8. Sign in sends credentials to `/login`; registration sends them to `/join`.
9. On `200`, validate that `session_id` and `expires` exist before storing them.
10. Navigate to the tab layout.
11. On `401`, show an invalid-credentials message and keep the form usable.
12. On `409` during registration, explain that the username already exists and
    offer sign in instead.
13. On network, malformed-response, or `500` errors, show a retryable error.

For this demo, do not add client-side username or password length/format
limits beyond requiring non-empty values. The backend remains authoritative for
whether account creation succeeds, including rejecting an existing username.

Do not log passwords or session IDs. Do not navigate or show a success state
when the response is missing required session fields.

## Session behavior

For the first demo implementation, keep session state in memory unless the
team specifically requires persistence across app restarts. Store the
expiration value and make the session available to later authenticated calls
such as `/nearby` and `/begin`.

Later API helpers must include the same `session_id` in their JSON request body.
The backend currently expects this explicitly for authenticated endpoints.

## Loading and error states

The login screen needs a submit-loading state. This is separate from the
app-start loading/splash state:

- Submit loading: waiting for `/login`
- App loading: loading fonts and restoring/checking session state

The existing root layout already uses Expo Router's splash screen and loads the
Young Serif font. Preserve that behavior while adding route/session gating;
avoid flashing the login screen before the initial session decision completes.

## Testing plan

Add focused tests for:

- Rendering labels and controls
- Required-field validation
- Password input behavior without imposing extra format limits
- Pending state and duplicate-submit prevention
- Successful login storing the session and navigating
- Successful registration storing the session and navigating
- `401` invalid-credential feedback
- `409` duplicate-username feedback
- Bottom-link navigation between sign-in and sign-up
- Network/`500` failure feedback and retry
- Malformed success response rejection

Run:

```bash
cd mobile
npm test
npx tsc --noEmit
```

Also manually verify the deployed connection with a demo account. Do not
commit real credentials, session tokens, or the database.

## Acceptance criteria

- The screen matches the Figma login design at phone-sized layouts.
- Sign-in and sign-up are separate screens, matching the Figma frames.
- Each screen's bottom link navigates to the corresponding other screen.
- A valid demo account can authenticate against the deployed backend.
- A new account can be created through the app and is persisted in the
  deployed database.
- The app does not navigate after a failed or malformed response.
- Loading and retry states are clear and accessible.
- The session is available to future `/nearby` and `/begin` requests.
- The backend URL is configurable in one place.
- The implementation does not depend on local database contents.
- Tests and TypeScript checks pass.

## Side goal: loading screen

After login is working, refine the app-start loading experience from Figma.

### Intended behavior

- Show Heartland branding while fonts and session state initialize.
- Avoid a login-screen flash for an already authenticated user.
- Route to login when there is no valid session.
- Route to tabs when a valid, unexpired session exists.
- Show an explicit fallback if initialization fails.

Use the existing Expo splash mechanism unless the Figma design requires an
in-app loading route. Keep initialization loading separate from login-submit
loading, and ensure it cannot block navigation indefinitely.
