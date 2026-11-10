# Heartland

## Purpose

Heartland offers a new way to connect to a place, at neighborhood scale.
Somewhere between a guided tour and wandering alone, players are given just
enough guidance to get started, while retaining a feeling of discovery. By
allowing users to contribute their own locations for others to discover,
they become cheerleaders for their favorite places.

## Goals

* _Help people connect to their environment._
  Visitors can find interesting spots outside the usual guidebook
  recommendations; locals can share their favorite spots and discover new
  places beyond their daily routes.
* _Make the challenge fair and rewarding._
  A find is confirmed by GPS when the player is within a set distance of
  the target. Players can see how they did on leaderboards for each place,
  which rank players by various hunt-related metrics.
* _Keep it safe and community-driven._
  Small penalties for forfeiting give players permission to abandon
  unreasonable or unsafe searches. The “heart” ranking system helps flag
  potentially problematic locations before a player accepts a search, and
  a leaderboard for highly ranked submitters rewards quality submissions.

## Project living document

https://docs.google.com/document/d/1yI2B4yHnGbFjTyb6vV-FGl5RvD-2EkqN5XMAV_kF4IE/

## Project tracking

https://uw-heartland.atlassian.net/jira/software/projects/HEAR/boards/1?filter=assignee+%3D+712020%3Adda3e995-2abc-4c47-9c89-78cb38d92e40&groupBy=none&atlOrigin=eyJpIjoiYWNjOTM1NWM2OTRhNGNiMzllODQ1NGE5OGQwYTQ5YTAiLCJwIjoiaiJ9

## Functional use cases

* **Find nearby locations** Completed for week 5.
* **Start a new hunt** API functional for week 5. UI in progress.
* **Complete a hunt** API functional for week 5. UI in progress.
* **Quit the current hunt** API functional for week 5. UI in progress.
* **Upload a photo / create a new hunt** API functional for week 5. UI in progress.
* **Check the leaderboard** API functional for week 6. UI in progress.
* **Change a user password** Not started.

## Repository structure

* /doc - assorted project documentation. API ref, ER diagrams, etc.
* /reports - weekly status reports (markdown). no interdependencies with any other
part of the repo.
* /build - build related assets - db initialization, sample data import & tools
* /backend - backend code & tests
* /mobile - mobile app code, tests, assets, etc.

# Backend API (`backend/`)

Java 21, with maven. See `docs/build_backend.md` for lint/test/build instructions.

### Layout

Maven standard directory structure.

### Run it

Hosting requirements:

* Some host the mobile app can reach via IP (internet, local network, etc.)
* Java 21+. The app is packaged as a standalone .jar which includes all dependencies.
* object store: default - local directory, served through regular API.
  can be optionally configured (pending feature) to use Amazon S3 instead.
* database: default - local sqlite3.
  can be optionally configured to use Amazon RDB postgresql instead.

Custom backend configuration can be supplied in `./Heartland.conf`. The defaults are
sufficient to run locally on sqlite3, with photos served from the local filesystem through
the `/photos` endpoint. (The app will not serve this endpoint if S3 is used.)

After building,
```bash
cd backend
[ -d "photos" ] || mkdir photos
java -jar target/Heartland-$(awk -F'[<>]' '/<version>/ { print $3 ; exit }' pom.xml).jar
```

### Running and adding tests

Tests use JUnit 5 and are integrated with maven.

```bash
cd backend
mvn test
```

To add a test, create test classes in `test/main/java/edu/uw/heartland`. Maven will
automatically add them to the `test` target.

# Mobile app (`mobile/`)

Expo (React Native + TypeScript) app, using Expo Router. Pinned to Expo SDK 58 to match the App Store version of Expo Go. Don’t upgrade without first checking Expo Go supports the new SDK.

### Run it
Requirements: Node.js (LTS) and the Expo Go app on your phone.

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with your phone's camera to open the app in Expo Go. If your phone can't connect (common on eduroam), use `npx expo start --tunnel`.

### Layout
- `src/app/`: screens (each file is a route; `(tabs)/` holds Discover, Post and Ranks)
- `src/components/`: shared UI
- `src/constants/theme.ts`: colours and spacing from the Figma design

### Design system
- Colours, fonts, font sizes, spacing and radii all live in `mobile/src/constants/theme.ts`. Use those values; don't hard-code them.
- Reuse the shared components in `mobile/src/components` (`Screen`, `ScreenTitle`, `FloatingTabBar`) instead of making new ones.
- Young Serif is for titles, headings and tab bar labels; everything else uses the system font.
- The [Figma file](https://www.figma.com/design/F6BcTQPuBOgP9sU0gRswJ3/Heartland-App) is the visual source of truth.

### Running and adding tests
Tests use Jest (`jest-expo` preset) and React Native Testing Library.

```bash
cd mobile
npm test
```

To add a test, create a `*.test.tsx` file next to the code it tests (e.g. `src/components/FloatingTabBar.test.tsx`). Jest finds it automatically.

# Default content

_To delete as suggestions are worked through._

## Integrate with your tools

* [Set up project integrations](https://gitlab.cs.washington.edu/qrst/heartland/-/settings/integrations)

## Collaborate with your team

* [Invite team members and collaborators](https://docs.gitlab.com/user/project/members/)
* [Create a new merge request](https://docs.gitlab.com/user/project/merge_requests/creating_merge_requests/)
* [Automatically close issues from merge requests](https://docs.gitlab.com/user/project/issues/managing_issues/#closing-issues-automatically)
* [Enable merge request approvals](https://docs.gitlab.com/user/project/merge_requests/approvals/)
* [Set auto-merge](https://docs.gitlab.com/user/project/merge_requests/auto_merge/)

## Test and Deploy

Use the built-in continuous integration in GitLab.

* [Get started with GitLab CI/CD](https://docs.gitlab.com/ci/quick_start/)
* [Analyze your code for known vulnerabilities with Static Application Security Testing (SAST)](https://docs.gitlab.com/user/application_security/sast/)
* [Deploy to Kubernetes, Amazon EC2, or Amazon ECS using Auto Deploy](https://docs.gitlab.com/topics/autodevops/requirements/)
* [Use pull-based deployments for improved Kubernetes management](https://docs.gitlab.com/user/clusters/agent/)
* [Set up protected environments](https://docs.gitlab.com/ci/environments/protected_environments/)
