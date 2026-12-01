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

### /history - user's search history (sorted: most recently started, to least)

**POST**
`{ session_id: [string] }`

#### Returns

* **200 OK** `{ count: [integer], history: [array of location/search hybrid objects] }`

**Note:** Location/Search hybrid object has the following structure.

`{ location_id: [integer],
          name: [string],
     photo_uri: [string],
    start_time: [formatted date string],
      end_time: [formatted date string],
  elapsed_time: [integer (seconds)],
     completed: [boolean],
         tries: [integer] }`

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

### /profile - user profile info

**POST**
`{ session_id: [string], username: [string] }`

#### Returns

* **200 OK** `{ name: [string - user name],
     total_completed: [integer - number of completed searches],
        total_hearts: [integer - number of hearts received for submitted locations],
         search_rank: [integer - # of completed searches ranking vs. all users],
        most_hearted: [array - top 5 most hearted locations submitted by this user],
  recently_completed: [array - top 5 most recently completed searches by this user],
  quickest_completed: [array - top 5 most quickly found locations by this user] }`

**Note:** Returned arrays are in sorted order, most to least. There may be at most 5
elements present, and at minimum 0 (zero).

**Note:** Most Hearted array elements are Locations, as returned by `/location`

**Note:** Most Recently Completed array elements have the following structure.

`{ location_id: [integer],
          name: [string],
     photo_uri: [string],
      end_time: [formatted date string] }`

**Note:** Quickest Completed array elements have the following structure.

`{ location_id: [integer],
          name: [string],
     photo_uri: [string],
  elapsed_time: [integer (seconds)] }`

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

### /username - change user username

**POST**
`{ session_id: [string], username: [string] }`

**Note:** username is trimmed, must contain 1–32 characters, and must be unique. Existing sessions remain valid.

#### Returns

* **200 OK** `{ username: [string] }`
* **400 Bad Request** `{ message: [string] }`
         <br>Invalid JSON or username
* **401 Unauthorized** `{ message: [string] }`
         <br>Authentication failure
* **409 Conflict** `{ message: [string] }`
         <br>Username already taken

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
         <br>Attempt made to begin a hunt for a location this user submitted.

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

### /nearby - nearby locations to potentially explore. excludes user's own submissions.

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

## Leaderboard Controller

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
