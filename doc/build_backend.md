# Building backend

*Draft*

* `cd backend`
* `mvn install`

## running locally

`java -jar target/*.jar`

The app will use the `Heartland.conf` file in your current directory
for configuration data, or default settings if this file is missing.

There is a template config file in `build/` you can copy. Real config
files can't be committed (as it can contain secrets).

### Default parameters

* port 31062
* local services only (SQLite, photos in local filesystem -- no AWS integration)

## manual maven setup (local)

* from project root: `unzip apache-maven*.zip`
* `export PATH=${PATH}:$(echo apache*[0-9])`

## manual style check (local)

`mvn checkstyle:check`

## set up / start gitlab CI worker (attu)

`mkdir bin`
`mkdir -p var/lib/gitlab-worker`
`curl -L --output bin/gitlab-runner https://gitlab-runner-downloads.s3.amazonaws.com/latest/binaries/gitlab-runner-linux-amd64`
`export PATH=${PATH}:~/bin`
`gitlab-runner install --user-service --working-directory=${HOME}/var/lib/gitlab-runner`

to start:
`gitlab-runner start --user-service`

to verify it's running:
`gitlab-runner status --user-service`

It stops running when you log out. To stop it manually:
`gitlab-runner stop --user-service`

Once it's been set up, you can re-start it on any attu node---you don't have to
log back into the specific node you originally configured.


### One-time additional setup

You will need to create a project runner: https://gitlab.cs.washington.edu/qrst/heartland/-/settings/ci_cd#js-runners-settings

It's probably wise to restrict the project runner to a specific tag, so only your own builds use this runner.
But I don't know how this works yet. Accept everything else as defaults.

When you create it, it will give you a token. Use it with the following command:

`gitlab-runner register --url https://gitlab.cs.washington.edu  --token <<token>>`

use `shell` when it prompts you for an executor.

