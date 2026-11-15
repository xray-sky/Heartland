# API Reference (draft)

Non-authentication methods require parameters
         <br>`{ session_id: [string] }`

and may return

* **401 Unauthorized** `{ message: [string] }`
         <br>Invalid session token
         <br>Session expired - login auth required

Several methods may return **418 I'm a teapot** to indicate some kind of
gameplay violation (claiming victory for a search one has not started,
trying to start a new search before abandoning the current one, etc.)

All methods may additionally return for unspecified error conditions:

* **400 Bad Request** `{ message: [string] }`
* **500 Internal Server Error** `{ message: [string] }`

## User Controller

### /join - create account

**POST**
`{ username: [string], password: [string] }`

#### Returns

* **200 OK** `{ session_id: [string], expires: [date] }`
* **401 Unauthorized** `{ message: [string] }`
         <br>Password requirements not met (currently: at least 6 chars)
* **409 Conflict** `{ message: [string] }`
         <br>Username already exists

### /login - user login

**POST**
`{ username: [string], password: [string] }`

#### Returns

* **200 OK** `{ session_id: [string], expires: [date] }`
* **401 Unauthorized** `{ message: [string] }`
         <br>Authentication failure

### /logout - user logout (removes user sessions)

**POST**
`{ session_id: [string] }`

#### Returns

* **200 OK** `{ }`
* **401 Unauthorized** `{ message: [string] }`
         <br>Authentication failure

### /password - change user password

**POST**
`{ session_id: [string], password: [string] }`

**Note:** user is logged out (existing session token(s) invalidated) on
successful password change, and must `/login` using new password to obtain
valid session token.

#### Returns

* **200 OK** `{ }`
* **401 Unauthorized** `{ message: [string] }`
         <br>Password requirements not met (currently: at least 8 chars)
         <br>Authentication failure (as for /login)

## Gameplay Controller

### /abandon - end the current hunt

**POST** `{ }`

#### Returns

* **200 OK** `{ end_time: [formatted date string], elapsed_time: [integer (seconds)] }`
* **418 I'm a teapot** `{ message: [string] }`
         <br>User is not currently searching.

### /begin - start a hunt

**POST** `{ location_id: [integer] }`

#### Returns

* **200 OK** `{ start_time: [formatted date string] }`
* **404 Not Found** `{ message: [string] }`
         <br>Invalid location ID
* **409 Conflict** `{ message: [string] }`
         <br>User already enrolled in a hunt. The returned message is the
         location_id (as a String) of the active hunt.
* **418 I'm a teapot** `{ message: [string] }`
         <br>Attempt made to begin a hunt for a previously completed location.

### /verify - check win condition

**POST**
`{ latitude: [float], longitude: [float] }`

#### Returns

* **200 OK** `{ elapsed_time: [integer (seconds)] }`
         <br>Correct location
* **404 Not Found** `{ hint: [TBD] }`
         <br>Incorrect location
* **418 I'm a teapot** `{ message: [string] }`
         <br>User is not currently searching.

## Location Controller

### /heart - increase location ranking

**POST** `{ location_id: [integer] }`

#### Returns

* **200 OK** `{ }`
* **404 Not Found** `{ message: [string] }`
         <br>Invalid location ID
* **418 I'm a teapot** `{ message: [string] }`
         <br>Attempt made to heart a location prior to having completed search.

### /location - location’s public info

**POST** `{ location_id: [integer] }`

#### Returns

* **200 OK** `{ name: [string], hearts: [integer], submitter: [string], photoUri: [URI of location photo] }`
* **404 Not Found** `{ message: [string] }`
         <br>Invalid location ID

### /nearby - nearby locations to potentially explore

**POST**
`{ latitude: [float], longitude: [float], radius: [float; in meters] }`

#### Returns

* **200 OK** `{ count: [integer], locations: [array of location objects, as from /location],
         <br>completed_count: [integer], completed: [array of user's previously found location ids] }`

### /submit - add a new location

**Content-Type: multipart/form-data**

**POST**
 body: `{ name: [string; optional] }`
 bitmap: _image-file_


#### Returns

* **200 OK** `{}`
* **404 Not Found** `{ message: [string] }`
         <br>No EXIF location data - retryable
* **406 Not Accepted** `{ message: [string] }`
         <br>error margin too large (location data too vague) - retryable

## (TBD)

#### /leaderboard - leaderboard of users sorted by some metric

**POST**
`{ board_name: [string], limit: [integer; optional] }`

#### Optional
limit:	only return top n leaders (not specified (default): 10 / 0: all)

#### Returns

* **200 OK** `{ leaders: [{ username: [string], score: [integer] }] }`
* **404 Not Found** `{ message: [string] }`
         <br>Invalid board_name

### /leaderboards - list of available leaderboards

**POST** `{}`

#### Returns

* **200 OK** `{ count: [integer], board_names: [array of strings] }`
