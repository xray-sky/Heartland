# How to set up a gitlab CI worker on attu

This procedure will install and run a GitLab CI worker within your
home directory on attu.

*NOTE:* The process only stays running as long as you are logged in.
If you log out, `gitlab-runner` exits and the worker becomes unavailable
for GitLab to schedule pipelines on.

Once it's been set up, it can be re-started on any attu node---you don't
have to log back in to the specific node you originally set things up on.

* to start:

  `gitlab-runner start --user-service`

* to verify it's running:

  `gitlab-runner status --user-service`

* It stops running when you log out. To stop it manually:

  `gitlab-runner stop --user-service`

## set up / start gitlab CI worker (attu)

`mkdir bin`

`mkdir -p var/lib/gitlab-worker`

`curl -L --output bin/gitlab-runner https://gitlab-runner-downloads.s3.amazonaws.com/latest/binaries/gitlab-runner-linux-amd64`

`export PATH=${PATH}:~/bin`

`gitlab-runner install --user-service --working-directory=${HOME}/var/lib/gitlab-runner`

`gitlab-runner start --user-service`

### One-time additional setup

You will need to create a project runner: https://gitlab.cs.washington.edu/qrst/heartland/-/settings/ci_cd#js-runners-settings

It's probably wise to restrict the project runner to a specific tag.
But I don't know how tags work yet, so leave it blank. Accept everything else as defaults.

When you create it, it will give you a token. Use it with the following command:

`gitlab-runner register --url https://gitlab.cs.washington.edu  --token <<token>>`

use `shell` when it prompts you for an executor.

