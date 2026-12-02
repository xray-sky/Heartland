# API Reference

Checked against the routes in `backend/src/main/java/edu/uw/Heartland.java`
and their handlers in `backend/src/main/java/edu/uw/heartland/api/`.

## Conventions

* Every endpoint is **POST** with a JSON body, except `/submit` (multipart),
  `GET /status` and `GET /photos/...`.
* All endpoints except `/join` and `/login` require
  `{ session_id: [string] }` in the body.
* Timestamps are returned as ISO-8601 date-time strings.
* Every error response has the body `{ message: [string] }`.

### Status codes

| Code | Meaning |
|---|---|
| **200 OK** | Success |
| **400 Bad Request** | Invalid JSON or username (`/username` only) |
| **401 Unauthorized** | Missing, invalid or expired session; wrong password; password too short |
| **404 Not Found** | No such user, location, search or leaderboard; photo has no GPS data; `/verify` not close enough |
| **409 Conflict** | Username taken; already on a hunt |
| **418 I'm a teapot** | A game rule was broken (e.g. verifying while not on a hunt, re-starting a found spot, hunting your own spot) |
| **500 Internal Server Error** | Anything else, **including missing or malformed fields** (e.g. a non-numeric `location_id`) |

### Location object

Returned by `/location`, `/nearby`, and `most_hearted` in `/profile`:

`{ id: [integer], name: [string], photoUri: [string], hearts: [integer], submitter: [string] }`

`photoUri` is a full S3 URL on the deployed server, or the stored path
(e.g. `./photos/name.jpg`) in local SQLite mode. `name` may be empty.

## User Controller

### /join - create account

**POST** `{ username: [string], password: [string] }`

* **200 OK** `{ session_id: [string], expires: [date-time] }` (the new user is logged in)
* **401 Unauthorized**: password shorter than **8** characters
* **409 Conflict**: username already exists
* **500 Internal Server Error** `{ message: "Unknown failure creating user." }`
  (e.g. a username longer than 32 characters on PostgreSQL)

### /login - user login

**POST** `{ username: [string], password: [string] }`

* **200 OK** `{ session_id: [string], expires: [date-time] }`
* **401 Unauthorized**: wrong username or password, or locked account

### /logout - user logout

**POST** `{ session_id: [string] }`

Removes **all** of the user's sessions.

* **200 OK** `{}`
* **401 Unauthorized**

### /password - change password

**POST** `{ session_id: [string], password: [string] }`

On success all of the user's sessions are removed; log in again with the
new password.

* **200 OK** `{}`
* **401 Unauthorized**: invalid session, or password shorter than **8** characters

### /username - change username

**POST** `{ session_id: [string], username: [string] }`

The username is trimmed and must be 1–32 characters. Existing sessions stay valid.

* **200 OK** `{ username: [string] }`
* **400 Bad Request**: invalid JSON or username
* **401 Unauthorized**
* **409 Conflict**: username already taken

### /history - the user's hunts, most recently started first

**POST** `{ session_id: [string] }`

* **200 OK** `{ count: [integer], history: [array] }`, where each element is

  `{ location_id: [integer], name: [string], photo_uri: [string], start_time: [date-time], end_time: [date-time or null], elapsed_time: [integer, seconds], completed: [boolean], tries: [integer] }`

  `photo_uri` is the **stored photo key** (e.g. `./photos/name.jpg`), not a full URL.
* **401 Unauthorized**

### /profile - a user's profile

**POST** `{ session_id: [string], username: [string] }`

* **200 OK**

  `{ name: [string], total_completed: [integer], total_hearts: [integer], search_rank: [integer], most_hearted: [array of Location], recently_completed: [array], quickest_completed: [array] }`

  Each array has at most 5 elements, sorted best first.
  `recently_completed` elements: `{ location_id, name, photo_uri, end_time }`.
  `quickest_completed` elements: `{ location_id, name, photo_uri, elapsed_time }`.
  `photo_uri` is the stored key, not a full URL.
* **401 Unauthorized**
* **404 Not Found**: no such user

**Known issue:** the `search_rank` query is missing a `GROUP BY`, and
`recently_completed.end_time` is read as an integer. On PostgreSQL (the
deployed server) this endpoint fails with 500. The app doesn't use it.

## Gameplay Controller

### /begin - start a hunt

**POST** `{ session_id: [string], location_id: [integer] }`

* **200 OK** `{ start_time: [date-time] }`. Starting a previously abandoned
  hunt again resumes it; its time and try count carry on.
* **404 Not Found**: no such location
* **409 Conflict**: the user is already on a hunt. The message is a location
  id as a string. **Known issue:** it is the *requested* location's id, not
  the active hunt's.
* **418 I'm a teapot**:
  * `Can't search own location <id>`: the user submitted this location
  * the user has already found this location

### /verify - check whether the player has found the spot

**POST** `{ session_id: [string], latitude: [number], longitude: [number] }`

The player must be within 18 m (about 50 ft) of the spot.

* **200 OK** `{ end_time: [date-time], elapsed: [integer, seconds] }`.
  `elapsed` is the total time across all attempts at this spot.
* **404 Not Found** `{ message: "Keep looking. It's around here somewhere." }`
* **418 I'm a teapot**: the user is not on a hunt

### /abandon - stop the current hunt

**POST** `{ session_id: [string] }`

The search record is kept, so the hunt can be started again later with `/begin`.

* **200 OK** `{ end_time: [date-time], elapsed: [integer, seconds] }`.
  If the user isn't on a hunt, this returns the numbers for their most
  recent hunt without changing anything.
* **404 Not Found**: the user has never started a hunt

## Location Controller

### /location - one location's public info

**POST** `{ session_id: [string], location_id: [integer] }`

* **200 OK**: a Location object
* **404 Not Found**: no such location

### /nearby - locations to hunt near a point

**POST** `{ session_id: [string], latitude: [number], longitude: [number], radius: [number, meters] }`

Excludes the user's **own** locations and moderated ones. Locations the user
has already found **are** included, and their ids are listed in `completed`.

* **200 OK** `{ count: [integer], locations: [array of Location], completed_count: [integer], completed: [array of location ids] }`

### /heart - heart a location you have found

**POST** `{ session_id: [string], location_id: [integer] }`

* **200 OK** `{}`
* **404 Not Found**: no such location, or the user never hunted it
* **418 I'm a teapot**: the user hasn't found this location yet

**Known issue:** there is no per-user limit; each call adds a heart.

### /submit - post a new location

**Content-Type: multipart/form-data**

* `body`: JSON `{ session_id: [string], name: [string, optional, max 32 characters] }`
* `bitmap`: a JPEG photo with **GPS EXIF data**, at most `PHOTO_MAX_SIZE_MB` (15 MB by default)

The location is taken from the photo's GPS data. EXIF metadata is stripped
before the photo is stored (S3, or `./photos` locally).

* **200 OK** `{}`
* **401 Unauthorized**
* **404 Not Found**: the photo has no usable GPS data

**Known issue:** the server returns 200 even if saving the location to the
database fails (e.g. a name over 32 characters on PostgreSQL).

## Leaderboard Controller

### /leaderboards - list the leaderboards

**POST** `{ session_id: [string] }`

* **200 OK** `{ count: [integer], board_names: [array of strings] }`
  (`"Most Successful Hunters"`, `"Most Hearted Locations"`)

### /leaderboard - one leaderboard

**POST** `{ session_id: [string], board_name: [string], limit: [integer] }`

`limit`: the top *n* rows; `0` returns every row. The app sends it as a string (`"10"`).

* **200 OK** `{ leaders: [array] }`
  * `"Most Successful Hunters"`: `{ username: [string], score: [integer, spots found] }`
  * `"Most Hearted Locations"`: `{ id, name, photoUri, hearts, submitter }`. Here
    `photoUri` is the **stored key**, not a full URL.
* **404 Not Found**: no such board
* **500 Internal Server Error**: `limit` missing or negative.
  **Known issue:** omitting `limit` should default to 10 but fails instead.

## Other

### GET /status

Health check. Returns `It works.` as plain text.

### GET /photos/{file}

Serves uploaded photos, **in local SQLite mode only** (not when S3 is configured).
