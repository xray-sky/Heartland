CREATE TABLE Users (
  id INTEGER PRIMARY KEY,
  name VARCHAR(32) UNIQUE NOT NULL,
  hash_algo VARCHAR(8) NOT NULL,
-- our password libraries include salt in the hash
-->  salt VARCHAR(16) NOT NULL,
  pw_hash VARCHAR(64) NOT NULL,
  loc_id INTEGER,
  start_time TIMESTAMP,
  is_searching BOOLEAN,
  mod_flag BOOLEAN
);

CREATE TABLE Sessions (
  id VARCHAR(32) PRIMARY KEY,
  user_id VARCHAR(32) REFERENCES Users(id),
  expires TIMESTAMP NOT NULL
);

CREATE TABLE Searches (
  user_id VARCHAR(32) REFERENCES Users(id),
  loc_id INTEGER REFERENCES Locations(id),
  num_tries INTEGER NOT NULL,
  success_flag BOOLEAN NOT NULL,
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP,
  elapsed INTEGER,
  PRIMARY KEY (user_id, loc_id)
);

CREATE TABLE Locations (
  id INTEGER PRIMARY KEY,
  name VARCHAR(32),
  gps_lat DECIMAL(8,6) NOT NULL,
  gps_long DECIMAL(9,6) NOT NULL,
  photo_url VARCHAR(1024) NOT NULL,
  submitter INTEGER NOT NULL REFERENCES Users(id),
  mod_flag BOOLEAN NOT NULL,
  hearts INTEGER NOT NULL
);

CREATE INDEX idx_username ON Users (name);
CREATE INDEX idx_gps ON Locations (gps_lat, gps_long);

-- for SQLite only:
--> PRAGMA foreign_keys=ON;