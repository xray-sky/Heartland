package edu.uw.heartland.db;

import edu.uw.heartland.Config;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * Database driver -- abstracts the specific SQL backend from the
 * rest of the system. Currently supports remote AWS RDB PostgreSQL
 * and local SQLite.
 */

public class ConnectionManager {

  private final Config hconf;
  // REVIEW concurrency?! we are only maintaining one ConnectionManager object,
  //        connecting/disconnecting all over.
  private Connection con;
  private String connectionUri;

  /**
   * Constructs a new ConnectionManager representing some database backend.
   *
   * @param confObj Heartland Config object
   * @param driverName Name of the database driver. Supports both `org.sqlite.JDBC`
   *     and `org.postgresql.JDBC`.
   * @param connectionUri URI for locating the database. For local SQLite use
   *     `jdbc:sqlite:<path_to_sqlite_db_file>`. For AWS PostgreSQL, use
   *     `jdbc:postgresql:aws://<dbident>.<cluster>.<region>.rds.amazonaws.com:<port>/<dbname>`
   */

  public ConnectionManager(final Config confObj, final String driverName,
      final String connectionUri) {
    hconf = confObj;
    try {
      Class.forName(driverName);
      this.connectionUri = connectionUri;
    } catch (ClassNotFoundException e) {
      hconf.log().error("ConnectionManager: failed to instantiate driver class: {}",
          e.getMessage(), e);
    }
  }

  /**
   * Opens a connection to the database, to perform SQL transaction(s).
   *
   * @return Connection object.
   */

  public Connection connect() {
    try {
      con = DriverManager.getConnection(connectionUri);
    } catch (SQLException e) {
      hconf.log().error("ConnectionManager: failed to connect to URI {}: {}",
          connectionUri, e.getMessage(), e);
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
      hconf.log().error("ConnectionManager: failed to disconnect from URI {}: {}",
          connectionUri, e.getMessage(), e);
    }
  }
}
