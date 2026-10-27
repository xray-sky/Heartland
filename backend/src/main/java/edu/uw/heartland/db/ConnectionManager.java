/*
 * TODO/REVIEW
 *
 * REVIEW it works, but is it the correct way to use java.sql to connect/disconnect
 *        on every transaction?
 */

package edu.uw.heartland.db;

import edu.uw.heartland.Config;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Database driver -- abstracts the specific SQL backend from the
 * rest of the system. Currently supports remote AWS RDB PostgreSQL
 * and local SQLite.
 */

public class ConnectionManager {
  private static final Logger logger = LoggerFactory.getLogger(ConnectionManager.class);
  private final String uri;
  private Connection con;

  /**
   * Constructs a new ConnectionManager representing some database backend.
   *
   * @param uri URI for locating the database. For local SQLite use
   *     `jdbc:sqlite:<path_to_sqlite_db_file>`. For AWS PostgreSQL, use
   *     `jdbc:postgresql:aws://<dbident>.<cluster>.<region>.rds.amazonaws.com:<port>/<dbname>`
   */

  public ConnectionManager(final String uri) {
    this.uri = uri;
  }

  /**
   * Opens a connection to the database, to perform SQL transaction(s).
   *
   * @return Connection object.
   */

  public Connection connect() {
    try {
      con = DriverManager.getConnection(uri);
    } catch (SQLException e) {
      logger.error("failed to connect to URI {}: {}", uri, e.getMessage(), e);
    }
    return con; // REVIEW what happens here when we fail to connect??
  }

  /**
   * Disconnects from the database.
   */

  public void close() {
    try {
      this.con.close();
    } catch (SQLException e) {
      logger.error("ConnectionManager: failed to disconnect from URI {}: {}",
          uri, e.getMessage(), e);
    }
  }
}
