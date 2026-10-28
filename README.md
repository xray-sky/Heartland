# Heartland

TODO placeholder 20261013 qrst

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

## Project Proposal living document

https://docs.google.com/document/d/1yI2B4yHnGbFjTyb6vV-FGl5RvD-2EkqN5XMAV_kF4IE/

## Repository structure

At the moment, none to speak of. We've been allowed no time to think through it.

* /build - build related assets - db initialization, sample data import & tools
* /doc - assorted project documentation. API ref, ER diagrams, etc.
* /reports - weekly status reports (markdown). no interdependencies with any other
part of the repo.
* /backend - backend code & tests

# Default content

To delete as suggestions are worked through.

## Getting started

To make it easy for you to get started with GitLab, here's a list of recommended next steps.

Already a pro? Just edit this README.md and make it your own. Want to make it easy? [Use the template at the bottom](#editing-this-readme)!

## Add your files

* [Create](https://docs.gitlab.com/user/project/repository/web_editor/#create-a-file) or [upload](https://docs.gitlab.com/user/project/repository/web_editor/#upload-a-file) files
* [Add files using the command line](https://docs.gitlab.com/topics/git/add_files/#add-files-to-a-git-repository) or push an existing Git repository with the following command:

```
cd existing_repo
git remote add origin https://gitlab.cs.washington.edu/qrst/heartland.git
git branch -M main
git push -uf origin main
```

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

***

# Editing this README

When you're ready to make this README your own, just edit this file and use the handy template below (or feel free to structure it however you want - this is just a starting point!). Thanks to [makeareadme.com](https://www.makeareadme.com/) for this template.

## Suggestions for a good README

Every project is different, so consider which of these sections apply to yours. The sections used in the template are suggestions for most open source projects. Also keep in mind that while a README can be too long and detailed, too long is better than too short. If you think your README is too long, consider utilizing another form of documentation rather than cutting out information.

## Name
Choose a self-explaining name for your project.

## Description
Let people know what your project can do specifically. Provide context and add a link to any reference visitors might be unfamiliar with. A list of Features or a Background subsection can also be added here. If there are alternatives to your project, this is a good place to list differentiating factors.

## Badges
On some READMEs, you may see small images that convey metadata, such as whether or not all the tests are passing for the project. You can use Shields to add some to your README. Many services also have instructions for adding a badge.

## Visuals
Depending on what you are making, it can be a good idea to include screenshots or even a video (you'll frequently see GIFs rather than actual videos). Tools like ttygif can help, but check out Asciinema for a more sophisticated method.

## Installation
Within a particular ecosystem, there may be a common way of installing things, such as using Yarn, NuGet, or Homebrew. However, consider the possibility that whoever is reading your README is a novice and would like more guidance. Listing specific steps helps remove ambiguity and gets people to using your project as quickly as possible. If it only runs in a specific context like a particular programming language version or operating system or has dependencies that have to be installed manually, also add a Requirements subsection.

## Usage
Use examples liberally, and show the expected output if you can. It's helpful to have inline the smallest example of usage that you can demonstrate, while providing links to more sophisticated examples if they are too long to reasonably include in the README.

## Support
Tell people where they can go to for help. It can be any combination of an issue tracker, a chat room, an email address, etc.

## Mobile app (`mobile/`)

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

### Running and adding tests
Tests use Jest (`jest-expo` preset) and React Native Testing Library.

```bash
cd mobile
npm test
```

To add a test, create a `*.test.tsx` file next to the code it tests (e.g. `src/components/FloatingTabBar.test.tsx`). Jest finds it automatically.

## Roadmap
If you have ideas for releases in the future, it is a good idea to list them in the README.

## Contributing
State if you are open to contributions and what your requirements are for accepting them.

For people who want to make changes to your project, it's helpful to have some documentation on how to get started. Perhaps there is a script that they should run or some environment variables that they need to set. Make these steps explicit. These instructions could also be useful to your future self.

You can also document commands to lint the code or run tests. These steps help to ensure high code quality and reduce the likelihood that the changes inadvertently break something. Having instructions for running tests is especially helpful if it requires external setup, such as starting a Selenium server for testing in a browser.

## Authors and acknowledgment
Show your appreciation to those who have contributed to the project.

## License
For open source projects, say how it is licensed.

## Project status
If you have run out of energy or time for your project, put a note at the top of the README saying that development has slowed down or stopped completely. Someone may choose to fork your project or volunteer to step in as a maintainer or owner, allowing your project to keep going. You can also make an explicit request for maintainers.

