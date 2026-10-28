#! /bin/sh
#
# Configures an empty local SQLite database for Heartland
# with an initial user (login disabled) with active session
# valid for one hour. API tests can be performed using this
# session.
#

PATH=/bin:/usr/bin:~/bin
PROGN=$(basename ${0})

CONFTEMPLATE="build/Heartland.conf.template"
SCHEMAFILE="build/data/schema.sql"
CONFFILE="backend/Heartland.conf"
DBFILE="backend/Heartland.db"

# silence stdout
exec >/dev/null

function die () {
	rc=${1}
	shift
	exec >&2
	echo "${PROGN}: $*"
	exit ${rc}
}

type sqlite3 2>&1 || die 255 "no sqlite3 in ${PATH}"
[ -d ".git" ] || die 255 "please run from repo root"

# copy the template config file, unless one is already present
[ -r "${CONFFILE}" ] || cp "${CONFTEMPLATE}" "${CONFFILE}"

sqlite3 "${DBFILE}" <<EOD
PRAGMA foreign_keys=ON;
.read "${SCHEMAFILE}"
INSERT INTO Users (name, hash_algo, salt, pw_hash)
     VALUES ('brianrietta', '3a', '12345678', '!LK!');
INSERT INTO Sessions (id, user_id, expires)
     VALUES ('**bootstrap**', 1, datetime('now', '+1 hour'));
EOD
