# Team Report

https://courses.cs.washington.edu/courses/cse403/26au/project/project.html#weekly-status-reports

* *Last week’s goals*: Mobile app integration with backend function. Meet documentation requirements for hw6.
* *Progress and issues*: Documentation requirements removed from hw6. Modest progress. Issues: midterm schedule, life in general.
* *Plans and goals for next week*: Continue mobile app integration with backend function. Increase backend test coverage.

# Individual Contributions

## Elliott

* *Last week’s goals*: Login screen works against the real API (for beta release by Nov. 3) postcard stack loads real spots and scrolls through 
* *Progress and issues*: successful login screen, functioning UI. 
* *Plans and goals for next week*: Complete remaining front-end work, emphasizing the stampbook and user screen with hunts posted. 

## Noah

* *Last week’s goals*: Start on overseeing and assisting with frontend development so basic demo is ready for next week.
* *Progress and issues*: Completed login screen, with frontend UI and backend functionality. Ran into small issues with mobile app testing but issues resolved.
* *Plans and goals for next week*: Complete rest of allocated frontend work, primarily getting the leaderboard implemented.

## Jason

* *Last week’s goals*: Finish up frontend and backend connection so that a user can view and start nearby hunts
* *Progress and issues*: Implemented the connection, app now displays photos and data from the backend for hunts. Began implementation of connecting the frontend active hunt utilities to the /begin and /abandon routes.
* *Plans and goals for next week*: Finish implementing the functionality of an active hunt, including showing the user’s location on the map and verifying that they “found” the spot (including backend links to /begin, /verify, etc.)

## Luca

* *Last week’s goals*: Incorporate back-end APIs into the front end such that a user can select and start a hunt by Tuesday 
* *Progress and issues*: Success; user can now select and start a hunt, calling from the backend for appropriate user display.
* *Plans and goals for next week*: Allow a user to post a new spot (post tab) with full connection with the backend by next Thursday.

## Rian

* *Last week’s goals*: Prepare elastic beanstalk instance for backend deployment, deploy backend when ready. Given enough time: connect remote S3 object storage as an alternative to local photo storage.
* *Progress and issues*: Successfully deployed the most recent version of main to elastic beanstalk. Implemented remote S3 photo storage and kept local photo storage as an option when running backend locally. Set up all necessary AWS permissions for the backend infrastructure to communicate.
* *Plans and goals for next week*: Create an endpoint to delete locations (this may require schema changes). Write tests to catch up with the current state of the backend. Add change password functionality.

## Ray

* *Last week’s goals*:  Implement hearts api. Increase unit and integration test coverage. Address any bugs reported by mobile team. Address documentation requirements for hw6.
* *Progress and issues*: Implemented hearts and leaderboards APIs. Remediated one reported backend bug. Documentation requirements removed from hw6. Did not increase test coverage.
* *Plans and goals for next week*: Increase test coverage. Consider backend stretch goals.


