/*
 * TODO/REVIEW
 *
 * REVIEW it works, but is it the correct way to use java.sql to connect/disconnect
 *        on every transaction?
 */

package edu.uw.heartland.db;

import edu.uw.heartland.Config;
import edu.uw.heartland.RdsAuth;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.sqlite.SQLiteConfig;
import software.amazon.awssdk.core.exception.SdkException;

/**
 * Database driver -- abstracts the specific SQL backend from the
 * rest of the system. Currently supports remote AWS RDB PostgreSQL
 * and local SQLite.
 */

public class ConnectionManager {
  private static final Logger logger = LoggerFactory.getLogger(ConnectionManager.class);
  private static final Properties sqliteConfig = sqliteSetProps();
  private static final long awsRdsTokenLife = 14 * 60000; // 14 minutes, in ms
  private final String awsRdsHostname;
  private final int dbPort;
  private final String dbUser;
  private final String uri;
  private long tokenCreationTime = 0;
  private String awsRdsToken;
  private Connection con;

  /**
   * Constructs a new ConnectionManager representing some database backend.
   *
   * @param uri URI for locating the database. For local SQLite use
   *     `jdbc:sqlite:<path_to_sqlite_db_file>`. For AWS PostgreSQL, use
   *     `jdbc:postgresql:aws://<dbident>.<cluster>.<region>.rds.amazonaws.com:<port>/<dbname>`
   */

  public ConnectionManager(final String uri, final int dbPort, final String dbUser,
      final String awsRdsHostname) {
    this.uri = uri;
    this.dbPort = dbPort;
    this.dbUser = dbUser;
    this.awsRdsHostname = awsRdsHostname;
  }

  /**
   * Opens a connection to the database, to perform SQL transaction(s).
   *
   * @return Connection object.
   */

  public Connection connect() throws SQLException {
    if (uri.startsWith("jdbc:sqlite:")) {
      try {
        con = DriverManager.getConnection(uri, sqliteConfig);
        logger.debug("Successfully connected to database: {}", uri);
      } catch (SQLException e) {
        logger.error("Failed to connect to SQLite database: {}", uri, e);
        throw e;
      }

    } else if (uri.startsWith("jdbc:postgresql:aws://")) {
      try {
        String token = RdsAuth.generateToken(awsRdsHostname, dbPort, dbUser);
        con = DriverManager.getConnection(uri, dbUser, awsRdsGetToken());
        logger.debug("Successfully connected to database: {}", uri);

      } catch (SdkException e) {
        logger.error("Failed to generate AWS authentication token", e);
        throw new SQLException("AWS authentication failed", e);

      } catch (SQLException e) {
        logger.error("Failed to connect to RDS PostgreSQL database: {}", uri, e);
        throw e;
      }

    } else {
      throw new SQLException("Unsupported database URI: " + uri);
    }

    return con;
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

  // memoize the RDS token, to avoid re-generating a new one every connection.
  // presumably it is expensive to do so. by default they last for 15 minutes.
  // it's also expensive to reconnect on every query, but this is more complex
  // to manage with connection pooling, etc. TODO:
  // https://aws.amazon.com/blogs/database/configure-aws-advanced-jdbc-wrapper-connection-pooling-with-the-assistant/

  private String awsRdsGetToken() {
    long now = System.currentTimeMillis();
    if (now - tokenCreationTime > awsRdsTokenLife) {
      logger.info("AWS RDS Token renewal at {}", now);
      // expires soon. get a new one.
      awsRdsToken = RdsAuth.generateToken(awsRdsHostname, dbPort, dbUser);
      tokenCreationTime = now;
    }
    return awsRdsToken;
  }

  // sqlite - enforce foreign key constraints, plus any other config

  private static final Properties sqliteSetProps() {
    SQLiteConfig config = new SQLiteConfig();
    config.enforceForeignKeys(true);
    return config.toProperties();
  }
}
