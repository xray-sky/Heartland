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
