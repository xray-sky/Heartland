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

### One time setup tasks for local (non-S3) photo storage

`mkdir backend/photos`

### One time database setup tasks

If you are starting the Heartland API server for the first time with a brand
new (empty) database, the database tables and indexes must be created before the
Heartland API can be used.

For local SQLite, there is a script to do this automatically. From project root:
`build/bootstrap_sqlite.sh`

For other databases, including AWS RDS, import the schema file `build/data/schema.sql`

## manual maven setup (local)

* from project root: `unzip apache-maven*.zip`
* `export PATH=${PATH}:$(pwd)/$(echo apache*[0-9])`

## manual style check (local)

`mvn checkstyle:check`
