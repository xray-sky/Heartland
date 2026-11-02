# API Reference (draft)

Non-authentication methods require parameters
 	{ session_id: [string] }

and may return

* 401 Unauthorized { message: [string] }
	Invalid session token
	Session expired - login auth required

All methods may additionally return for unspecified error conditions:
* 400 Bad Request { message: [string] }
* 500 Internal Server Error { message: [string] }

## Authentication
### /login - user login

POST
{ username: [string], password: [string] }

#### Returns

* 200 OK { session_id: [string], expires: [date] }
* 401 Unauthorized { message: [string] }
	Authentication failure

### /join - create account

POST
{ username: [string], password: [string] }

#### Returns

* 200 OK { session_id: [string], expires: [date] }
* 409 Conflict { message: [string] }
	Username already exists

## Gameplay
### /verify - check win condition

POST
{ latitude: [float], longitude: [float] }

#### Returns

* 200 OK { elapsed_time: [integer (seconds)] }
	Correct location
* 404 Not Found { hint: [TBD] }
	Incorrect location


### /begin - start a hunt

POST { location_id: [integer] }

#### Returns

* 200 OK { start_time: [formatted date string] }
* 404 Not Found { message: [string] }
        Invalid location ID
* 409 Conflict { message: [string] }
        User already enrolled in a hunt. The returned message is the location_id (as a String) of the active hunt.
* 418 I'm a teapot { message: [string] }
        Attempt made to begin a hunt for a previously completed location.

### /abandon - end the current hunt

POST { }

#### Returns

* 200 OK { end_time: [formatted date string], elapsed_time: [integer (seconds)] }

### /location - location’s public info

POST { location_id: [integer] }

#### Returns

* 200 OK { name: [string], hearts: [integer], submitter: [string], photoUri: [URI of location photo] }
* 404 Not Found { message: [string] }
	    Invalid location ID

### /nearby - nearby locations to potentially explore

POST
{ latitude: [float], longitude: [float], radius: [float; in meters] }

#### Returns

* 200 OK { count: [integer], locations: [array of location objects, as from /location],
    completed_count: [integer], completed: [array of user's previously found location ids] }

#### /leaderboard - leaderboard of users sorted by some metric

POST
{ board_id: [integer], limit: [integer; optional] }

#### Optional
limit:	only return top n leaders (not specified (default): 100 / 0: all)

#### Returns

* 200 OK { users: [array of (user,rank) pairs] }
* 404 Not Found { message: [string] }
	Invalid metric

### /leaderboards - list of available leaderboards

POST {}

#### Returns

### /submit - add a new location

Content-Type: *multipart/form-data*

POST
 body: { name: [string; optional] }
 bitmap: _image-file_


#### Returns

* 200 OK {}
* 404 Not Found { message: [string] }
	No EXIF location data - retryable
* 406 Not Accepted { message: [string] }
	error margin too large (location data too vague) - retryable

