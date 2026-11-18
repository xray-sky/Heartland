# Team Report

https://courses.cs.washington.edu/courses/cse403/26au/project/project.html#weekly-status-reports

* *Last week’s goals*: Continue mobile app integration with backend function. Increase backend test coverage.
* *Progress and issues*: 
* *Plans and goals for next week*: 
# Individual Contributions

## Elliott

* *Last week’s goals*: Complete remaining front-end work, emphasizing the stampbook and user screen with hunts posted. 
* *Progress and issues*: API sync with finding hunts, user stampbook now properly loads spots, leaderboard shows backend data
* *Plans and goals for next week*: review UI feedback and apply to front-end. 

## Noah

* *Last week’s goals*: Complete rest of allocated frontend work, primarily getting the leaderboard implemented.
* *Progress and issues*: Completed the frontend work I was responsible for, including leaderboard UI implementation and backend functionality.
* *Plans and goals for next week*: Will be looking through the feedback from user studies and peer review and make changes to the UI based on said feedback.

## Jason

* *Last week’s goals*: Finish implementing the functionality of an active hunt, including showing the user’s location on the map and verifying that they “found” the spot (including backend links to /begin, /verify, etc.)
* *Progress and issues*: Finished implementation of these features, the full hunt flow is now working with real data and backend connections. Slight issues getting the active hunt map to display the geofence circle properly, however this was quickly resolved.
* *Plans and goals for next week*: Clean up the codebase, respond to peer review issues and/or bugs when they appear.

## Luca

* *Last week’s goals*: Allow a user to post a new spot (post tab) with full connection with the backend by next Thursday.
* *Progress and issues*: Success, users can post a new spot that is able to be “hunted” by other users. Ran into an issue where null names conflicted with front-end expectations, but this was resolved successfully via changes to the back-end.
* *Plans and goals for next week*: We plan to adjust the UI according to user feedback for a more user-friendly interface.

## Rian

* *Last week’s goals*: Create an endpoint to delete locations (this may require schema changes). Write tests to catch up with the current state of the backend. Add change password functionality.
* *Progress and issues*: Created a /hide endpoint, this acts as a delete but may duplicate effort put into the moderation flag. Looking to reconcile the two as one feature.
* *Plans and goals for next week*: Contribute to increasing test-coverage on the backend.

## Ray

* *Last week’s goals*:  Increase test coverage. Consider backend stretch goals.
* *Progress and issues*: Mostly did other things. Friday’s “in class exercise” took six+ hours to complete. Implemented a set of backend changes to support mobile use cases around user profiles and leaderboards that hadn’t previously been considered, and attempted to address some RDS performance issues (latency) in a desultory way.
* *Plans and goals for next week*: Increase test coverage. Continue being responsive to mobile team’s goals.


