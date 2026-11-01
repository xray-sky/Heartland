// Heartland user class

package edu.uw.heartland;

import edu.uw.Heartland;
import edu.uw.heartland.AuthException;
import edu.uw.heartland.Location;
import edu.uw.heartland.Session;
import edu.uw.heartland.db.DuplicateRecordException;
import edu.uw.heartland.db.NoRecordException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;

/**
 * Represents one User in the Heartland database. Also contains some user state,
 * like the current (or most recent) location the user is searching for, whether
 * the search is currently active, and when it started.
 *
 * <p>A user may also be subject to moderation, in which case any locations submitted
 * will be inserted, but automatically set moderated.
 */

public class User {
  private static final Logger logger = LoggerFactory.getLogger(User.class);
  private Integer id;
  private String name;
  private String hashAlgo;
  private String passwordHash;
  private Integer locationId;
  private Timestamp searchStartTime;
  private Boolean searching;
  private Boolean moderated;

  /**
   * Create a new Heartland user.
   *
   * @param name User's account name.
   * @param password User's tendered password.
   * @return true if creation was successful; otherwise false.
   * @throws DuplicateRecordException in the event there is already a user with the same name.
   * @throws SQLException on database fault.
   */

  public static Boolean create(final String name, final String password)
      throws DuplicateRecordException, SQLException {

    // check availability first; that way we can identify duplicate user
    // separate from some other failure to insert
    try {
      User u = new User(name);
      // if this worked, the user name is already taken.
      throw new DuplicateRecordException("Can't create already-existing user '" + name + "'");
    } catch (NoRecordException e) {
      // this is the desired outcome. do nothing; continue.
    } catch (SQLException e) {
      logger.error("Error occurred when checking for duplicate user '{}': {}",
          name, e.getMessage(), e);
      return false;
    }

    // create the user

    PasswordEncoder encoder = bcrypt();
    Connection dbcon = Heartland.config().db().connect();
    String userInsert = "INSERT INTO Users (name, hash_algo, pw_hash, is_searching, mod_flag) "
        + "VALUES (?, 'BCrypt', ?, FALSE, FALSE)";

    try {
      PreparedStatement ps = dbcon.prepareStatement(userInsert);
      ps.setString(1, name);
      ps.setString(2, encoder.encode(password));
      if (ps.executeUpdate() < 1) {
        logger.error("Failed to insert user '{}' for some reason?", name);
        return false;
      }
    } catch (SQLException e) {
      logger.error("Error occurred when inserting user '{}': {}", name, e.getMessage(), e);
      return false;
    } finally {
      dbcon.close();
    }

    return true;
  }

  /**
   * Authenticate a user.
   *
   * @param name User's account name.
   * @param password User's tendered password.
   * @return Heartland session token.
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws SQLException on database fault.
   */

  public static String authenticate(final String name,
      final String password) throws AuthException {

    User u;
    try {
      // Get the user record (if it exists) from the database.
      u = new User(name);

      // set up the encoder based on user's hashAlgo
      PasswordEncoder encoder;
      switch (u.hashAlgo()) {
        case "BCrypt":
          logger.debug("Authenticating {} with algorithm {}", name, u.hashAlgo());
          encoder = bcrypt();
          break;
        case "PBKDF2":
          logger.debug("Authenticating {} with algorithm {}", name, u.hashAlgo());
          encoder = pbkdf2();
          break;
        default:
          // any other algo represents a locked account
          throw new AuthException("User '" + name + "' account is locked.");
      }

      // Validate the password
      if (!encoder.matches(password, u.passwordHash())) {
        throw new AuthException("Authentication failed for user '" + name + "'");
      }

      // insert session
      return Session.create(u.id(), name);

    } catch (NoRecordException e) {
      logger.warn("Can't authenticate non-existent user '{}': {}",
          name, e.getMessage(), e);
      throw new AuthException("Authentication failed for user '" + name + "'", e);
    } catch (SQLException e) {
      logger.error("Error occurred when retrieving user record for user '{}' auth: {}",
          name, e.getMessage(), e);
      throw new AuthException("Authentication failed for user '" + name + "'", e);
    }
  }

  /**
   * Construct a new User object from user data in the database.
   *
   * @param id numeric id of the user (primary key).
   * @throws NoRecordException if there is no user with this id.
   * @throws SQLException on database fault.
   */

  public User(final Integer id)
      throws NoRecordException, SQLException {
    Connection dbcon = Heartland.config().db().connect();
    String userQuery = "SELECT * FROM Users WHERE id = ?";

    try {
      PreparedStatement ps = dbcon.prepareStatement(userQuery);
      ps.setInt(1, id);
      ResultSet userResult = ps.executeQuery();

      // nothing - no such user
      if (!userResult.isBeforeFirst()) {
        logger.debug("Tried to retrieve non-existent userid {}", id);
        throw new NoRecordException("No such user id '" + id + "'");
      }

      userResult.next();
      this.id = id;
      this.name = userResult.getString("name");
      this.hashAlgo = userResult.getString("hash_algo");
      this.passwordHash = userResult.getString("pw_hash");
      this.moderated = userResult.getBoolean("mod_flag");
      this.searching = userResult.getBoolean("is_searching");
      this.locationId = userResult.getInt("loc_id");
      this.searchStartTime = userResult.getTimestamp("start_time");

    } catch (SQLException e) {
      logger.error("Error occurred when retrieving user record for uid '{}': {}",
          id, e.getMessage(), e);
    } finally {
      dbcon.close();
    }
  }

  /**
   * Construct a new User object from user data in the database.
   *
   * @param name username of the user (constrained unique).
   * @throws NoRecordException if there is no user with this name.
   * @throws SQLException on database fault.
   */

  public User(final String name)
      throws NoRecordException, SQLException {
    Connection dbcon = Heartland.config().db().connect();
    String userQuery = "SELECT * FROM Users WHERE name = ?";

    try {
      PreparedStatement ps = dbcon.prepareStatement(userQuery);
      ps.setString(1, name);
      ResultSet userResult = ps.executeQuery();

      // nothing - no such user
      if (!userResult.isBeforeFirst()) {
        logger.debug("Tried to retrieve non-existent user {}", name);
        throw new NoRecordException("No such user '" + name + "'");
      }

      userResult.next();
      this.id = userResult.getInt("id");
      this.name = name;
      this.hashAlgo = userResult.getString("hash_algo");
      this.passwordHash = userResult.getString("pw_hash");
      this.moderated = userResult.getBoolean("mod_flag");
      this.searching = userResult.getBoolean("is_searching");
      this.locationId = userResult.getInt("loc_id");
      this.searchStartTime = userResult.getTimestamp("start_time");

    } catch (SQLException e) {
      logger.error("Error occurred when retrieving user record for user '{}': {}",
          name, e.getMessage(), e);
    } finally {
      dbcon.close();
    }
  }

  /**
   * Numeric ID of the user (primary key).
   */

  public Integer id() {
    return id;
  }

  /**
   * Name of the user.
   */

  public String name() {
    return name;
  }

  /**
   * Hash algorithm used to generate user's password hash.
   */

  public String hashAlgo() {
    return hashAlgo;
  }

  /**
   * User's password hash.
   */

  public String passwordHash() {
    return passwordHash;
  }

  /**
   * User's moderation status.
   *
   * @return true if the user is subject to moderation (is not allowed to submit
   *     new locations); otherwise false.
   */

  public Boolean moderated() {
    return moderated;
  }

  /**
   * User's search status.
   *
   * @return true if the user is currently attempting a location search; otherwise false.
   */

  public Boolean searching() {
    return searching;
  }

  private static BCryptPasswordEncoder bcrypt() {
    return new BCryptPasswordEncoder(); // default 10
  }

  private static Pbkdf2PasswordEncoder pbkdf2() {
    return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
  }

}
