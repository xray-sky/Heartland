# Heartland

## Purpose

Heartland offers a new way to connect to a place, at neighborhood scale.
Somewhere between a guided tour and wandering alone, players are given just
enough guidance to get started, while retaining a feeling of discovery. By
allowing users to contribute their own locations for others to discover,
they become cheerleaders for their favorite places.

Players browse photos of nearby spots, walk to one, and claim it with their
phone's GPS when they are within about 50 feet. They can post their own spots
for others to find, heart the spots they enjoyed, and climb the leaderboards.

## Goals

* _Help people connect to their environment._
  Visitors can find interesting spots outside the usual guidebook
  recommendations; locals can share their favorite spots and discover new
  places beyond their daily routes.
* _Make the challenge fair and rewarding._
  A find is confirmed by GPS when the player is within a set distance of
  the target, and leaderboards rank the best explorers and the best-loved spots.
* _Keep it safe and community-driven._
  Players can abandon a hunt at any time and pick it up again later, so nobody
  feels pushed into an unreasonable or unsafe search. Hearts surface the
  best spots and reward good submissions.

## Features

* Log in or create an account (username + password, at least 8 characters).
* **Discover:** a swipeable deck of postcards showing spots within about a
  mile, excluding spots you've found or posted. Shuffle, Previous card, and
  tap a card to start its hunt.
* **Hunt:** a map with a one-mile circle around where you started, GPS
  verification ("Found it!"), abandon and resume, hearting a spot after you
  find it.
* **Post:** take a photo (your phone's location is added to it) and give it
  a required name of up to 32 characters.
* **Ranks:** Explorers (most spots found) and Spots (most hearts) leaderboards.
* **Me:** stamp book with Your Spots and Your Finds, Settings (log out,
  How to play).

## Links

* User guide: [doc/user_guide.md](doc/user_guide.md) (also in the app: Me → Settings → how to play)
* API reference: [doc/api-ref-v1-draft.md](doc/api-ref-v1-draft.md)
* Coding guidelines: [doc/coding-guidelines.md](doc/coding-guidelines.md)
* CI runner setup: [doc/ci-on-attu.md](doc/ci-on-attu.md)
* Living document: https://docs.google.com/document/d/1yI2B4yHnGbFjTyb6vV-FGl5RvD-2EkqN5XMAV_kF4IE/
* Jira board: https://uw-heartland.atlassian.net/jira/software/projects/HEAR/boards/1
* Figma design: https://www.figma.com/design/F6BcTQPuBOgP9sU0gRswJ3/Heartland-App
* **Live server:** http://heartland-env.eba-2ajphcdc.us-east-2.elasticbeanstalk.com
  (health check: `GET /status` returns `It works.`)

## Repository structure

| Path | Contents |
|---|---|
| `backend/` | Java API server (Maven project; tests in `backend/src/test/java/edu/uw/heartland/`) |
| `mobile/` | Expo / React Native app (screens in `mobile/src/app/`, tests next to the code and in `mobile/src/__tests__/`) |
| `build/` | Database schema (`build/data/schema.sql`), local DB bootstrap script, config template |
| `doc/` | User guide, API reference, other project docs |
| `reports/` | Weekly status reports |
| `deploy.sh` | Builds the Elastic Beanstalk deployment zip |

## Prerequisites

| Tool | Version | Needed for |
|---|---|---|
| Java (JDK) | 21 or newer | backend |
| Maven | 3.9 or newer | backend (or use the bundled `apache-maven-3.10.0-bin.zip`, see [doc/build_backend.md](doc/build_backend.md)) |
| `sqlite3` command-line tool | 3.x | creating the local database, and the backend tests |
| Node.js | 22 (LTS) | mobile app |
| Expo Go app | for **Expo SDK 58** | running the app on your phone (iOS App Store / Google Play) |
| bash | any | the helper scripts (Linux, macOS or WSL on Windows) |

---

# Backend (`backend/`)

Java 21 with [Javalin](https://javalin.io/). It is packaged as a single
standalone jar that includes all dependencies.

## 1. Create the local database

From the **repository root**:

```bash
bash build/bootstrap_sqlite.sh
```

This creates `backend/Heartland.db` from `build/data/schema.sql`, copies
`build/Heartland.conf.template` to `backend/Heartland.conf` (if you don't
have one yet), and adds a test user with a one-hour session id `**bootstrap**`
for trying the API by hand. The script only looks for `sqlite3` in `/bin`,
`/usr/bin` and `~/bin`. If yours is elsewhere, create the database directly:

```bash
sqlite3 backend/Heartland.db < build/data/schema.sql
cp build/Heartland.conf.template backend/Heartland.conf
```

The server does not create tables itself, so skipping this step makes every
request fail with "no such table".

## 2. Build

```bash
cd backend
mvn package
```

This runs the tests and produces `backend/target/Heartland-<version>.jar`
(the version is in `backend/pom.xml`, currently `0.9.8`).

## 3. Run

```bash
cd backend
mkdir -p photos
java -jar target/Heartland-0.9.8.jar
```

The server listens on port **31062** by default. Check it with
`curl http://localhost:31062/status`.

Run it from `backend/`: the server reads `./Heartland.conf`, uses
`./Heartland.db` and stores photos in `./photos`, all relative to the current
directory. If `Heartland.conf` is missing, the defaults below are used.

## Configuration (`Heartland.conf`)

`KEY=value`, one per line. Lines starting with `#` are comments, and empty
values are ignored. The file is gitignored because deployed configs can hold
private values. Copy the template from `build/Heartland.conf.template`.

| Key | Default | Meaning |
|---|---|---|
| `LISTEN_PORT` | `31062` | HTTP port |
| `DB_URI` | `jdbc:sqlite:Heartland.db` | Local database (SQLite mode) |
| `AWS_RDS_HOSTNAME` | *(empty)* | If set, use PostgreSQL on Amazon RDS instead of SQLite |
| `AWS_RDS_DB_NAME` | `heartland` | RDS database name |
| `AWS_S3_BUCKET` | *(empty)* | If set, store photos in this S3 bucket instead of `./photos` |
| `PHOTO_MAX_SIZE_MB` | `15` | Largest accepted photo upload |
| `PHOTO_TMP_DIR` | `.phototmp` | Where large uploads are buffered |

The RDS user name is read only from the `DB_USER` **environment variable**.
The template lists `DB_USER`, but the server ignores it in the file. The
environment variables `AWS_RDS_HOSTNAME`, `DB_USER`, `LISTEN_PORT` and
`AWS_S3_BUCKET` override the file; that is how the deployed server is
configured on Elastic Beanstalk.

## SQLite mode vs RDS mode

* **SQLite mode (default, for development):** data in `backend/Heartland.db`,
  photos in `backend/photos/`, served by the API at `/photos/...`. No AWS
  account needed.
* **RDS / S3 mode (the deployed server):** set `AWS_RDS_HOSTNAME` (and
  `DB_USER`) to connect to
  `jdbc:postgresql://<host>:5432/<AWS_RDS_DB_NAME>`. There is no stored
  password: the server generates a short-lived **IAM authentication token**
  using the AWS default credentials (on Elastic Beanstalk, the instance role).
  Set `AWS_S3_BUCKET` to upload photos to S3. In that mode `/photos` is not
  served, and photo URLs point at
  `https://<bucket>.s3.us-east-2.amazonaws.com/...`.

## Deploying (Elastic Beanstalk)

`./deploy.sh` (needs `mvn`, `zip` and `unzip`) builds the jar and creates
`heartland-deploy.zip` containing the jar, a `Procfile` and an nginx override
that allows 18 MB uploads. Upload the zip as a new application version of the
`heartland-env` environment.

---

# Mobile app (`mobile/`)

Expo (React Native + TypeScript) app using Expo Router. It is **pinned to
Expo SDK 58** to match the App Store version of Expo Go. Don't upgrade
without first checking that Expo Go supports the new SDK.

## Run it

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with your phone's camera (iOS) or the Expo Go app (Android)
to open Heartland in Expo Go. If your phone can't connect (common on
eduroam), use `npx expo start --tunnel`.

## Which server the app uses

The app talks to the **live server** by default. The address is
`API_BASE_URL` in [`mobile/src/lib/api.ts`](mobile/src/lib/api.ts), and photo
URLs are built from `PHOTO_BASE_URL` in the same file (the live S3 bucket).

To use a backend running on your computer, set both to your computer's
address on the local network. Your phone must be able to reach it, so don't
use `localhost`:

```ts
export const API_BASE_URL = 'http://192.168.1.20:31062';
export const PHOTO_BASE_URL = 'http://192.168.1.20:31062';
```

Don't commit that change.

## Layout

* `src/app/`: screens; each file is a route. `login`, `signup`, then
  `(tabs)/` with `(discover)/` (Discover, `hunts/[id]` Active Hunt,
  `hunts/[id]/found` Found It), `post`, `ranks`, and `me/` (stamp book,
  `settings`, `how-to-play`).
* `src/components/`: shared UI.
* `src/lib/`: API client (`api.ts`), session, hunt state, hooks.
* `src/constants/theme.ts`: colors, fonts, spacing and sizes from the Figma design.

## Design system

* Colors, fonts, font sizes, spacing and radii all live in
  `mobile/src/constants/theme.ts`. Use those values; don't hard-code them.
* Reuse the shared components in `mobile/src/components` (`Screen`,
  `ScreenTitle`, `Button`, `PressableScale`, `FloatingTabBar`, `StampBook`)
  instead of making new ones. `PressableScale` adds the press animation and
  haptics (`src/lib/haptics.ts`).
* Young Serif is for titles, headings and tab bar labels; everything else uses
  the system font.
* The [Figma file](https://www.figma.com/design/F6BcTQPuBOgP9sU0gRswJ3/Heartland-App)
  is the visual source of truth.

---

# Running the tests

## Mobile (Jest + React Native Testing Library)

```bash
cd mobile
npx jest            # or: npm test
npx tsc --noEmit    # type check (CI runs this)
npx expo lint       # lint
```

To add a test, create a `*.test.ts(x)` file next to the code it tests (for
example `src/components/FloatingTabBar.test.tsx`), or a screen-level test in
`src/__tests__/`. Jest finds them automatically.

## Backend (JUnit 5)

```bash
cd backend
mvn test                # needs sqlite3 on your PATH
mvn checkstyle:check    # style check (Google Java style)
```

Tests live in `backend/src/test/java/edu/uw/heartland/`. Maven picks up new
test classes there automatically.

## CI

GitLab CI (`.gitlab-ci.yml`) runs backend checkstyle, tests and build, and
mobile `tsc` and Jest on every push. The runner setup is in
[doc/ci-on-attu.md](doc/ci-on-attu.md).

---

# Known issues

* `/submit` replies 200 even if saving the spot to the database fails. The
  app limits names to 32 characters to avoid the common cause.
* `/profile` doesn't work on PostgreSQL: the rank query is missing a
  `GROUP BY`, and `recently_completed` reads `end_time` as an integer. The
  app does not call `/profile`.
* `/leaderboard` without a `limit` fails (500). The app always sends one.
* The server doesn't limit hearts per player; the app allows one heart per visit.
* `/begin` for a player already on a hunt returns the id of the requested
  hunt, not the active one. The app tracks the active hunt itself.
* `/history`, the Spots leaderboard and `/profile` lists return photo keys,
  not full URLs. The app builds the URL (`resolvePhotoUrl` in `api.ts`).
* Distance checks treat a degree of longitude as the same length as a degree
  of latitude, so the claim area is narrower east–west than north–south.
* The login session lives in memory only, so you log in again after
  restarting the app.
* Change username, change password and report feedback are not in the app
  yet (shown as "coming soon" in Settings).
* The app talks to the server over plain HTTP.
* A config file passed on the command line is ignored (`Heartland.main`
  reads `args[1]` instead of `args[0]`); use `./Heartland.conf`.
* `deploy.sh` can report a file as missing from the zip when it isn't
  (`pipefail` with `grep -q`); check with `unzip -l heartland-deploy.zip`.
