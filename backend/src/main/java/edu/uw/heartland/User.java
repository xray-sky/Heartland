// Heartland user class

package edu.uw.heartland;

import edu.uw.heartland.AuthException;
import edu.uw.heartland.Config;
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
 * Have a javadoc comment. We are only here to appease stylecheck.
 * Quality is job 4 for the moment. Actual comments to come.
 */

public class User {
  private static final Logger logger = LoggerFactory.getLogger(User.class);
  private final Config hconf;
  private Integer uid;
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
   * @param confObj Heartland configuration object.
   * @param name User's account name.
   * @param password User's tendered password.
   * @return true if creation was successful; otherwise false.
   * @throws SQLException on database fault.
   * @throws DuplicateRecordException in the event there is already a user with the same name.
   */

  public static Boolean create(final Config confObj, final String name,
      final String password) throws DuplicateRecordException, SQLException {

    // check availability first; that way we can identify duplicate user
    // separate from some other failure to insert
    try {
      User u = new User(confObj, name);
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
    Connection dbcon = confObj.db().connect();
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
   * @param confObj Heartland configuration object.
   * @param name User's account name.
   * @param password User's tendered password.
   * @return Heartland session token.
   * @throws SQLException on database fault.
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   */

  public static String authenticate(final Config confObj, final String name,
      final String password) throws AuthException {

    User u;
    try {
      // Get the user record (if it exists) from the database.
      u = new User(confObj, name);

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
      return Session.create(confObj, u.uid(), name);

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
   * @param confObj Heartland configuration object.
   * @param uid numeric id of the user (primary key).
   * @throws SQLException on database fault.
   * @throws NoRecordException if there is no user with this id.
   */

  public User(final Config confObj, final Integer uid)
      throws NoRecordException, SQLException {
    hconf = confObj;
    Connection dbcon = confObj.db().connect();
    String userQuery = "SELECT * FROM Users WHERE id = ?";

    try {
      PreparedStatement ps = dbcon.prepareStatement(userQuery);
      ps.setInt(1, uid);
      ResultSet userResult = ps.executeQuery();

      // nothing - no such user
      if (!userResult.isBeforeFirst()) {
        logger.debug("Tried to retrieve non-existent userid {}", uid);
        throw new NoRecordException("No such user id '" + uid + "'");
      }

      userResult.next();
      this.uid = uid;
      this.name = userResult.getString("name");
      this.hashAlgo = userResult.getString("hash_algo");
      this.passwordHash = userResult.getString("pw_hash");
      this.moderated = userResult.getBoolean("mod_flag");
      this.searching = userResult.getBoolean("is_searching");
      this.locationId = userResult.getInt("loc_id");
      this.searchStartTime = userResult.getTimestamp("start_time");

    } catch (SQLException e) {
      logger.error("Error occurred when retrieving user record for uid '{}': {}",
          uid, e.getMessage(), e);
    } finally {
      dbcon.close();
    }
  }

  /**
   * Construct a new User object from user data in the database.
   *
   * @param confObj Heartland configuration object.
   * @param name username of the user (constrained unique).
   * @throws SQLException on database fault.
   * @throws NoRecordException if there is no user with this name.
   */

  public User(final Config confObj, final String name)
      throws NoRecordException, SQLException {
    hconf = confObj;
    Connection dbcon = confObj.db().connect();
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
      this.uid = userResult.getInt("id");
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

  public Integer uid() {
    return uid;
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

  public Boolean isModerated() {
    return moderated;
  }

  /**
   * User's search status.
   *
   * @return true if the user is currently attempting a location search; otherwise false.
   */

  public Boolean isSearching() {
    return searching;
  }

  private static BCryptPasswordEncoder bcrypt() {
    return new BCryptPasswordEncoder(); // default 10
  }

  private static Pbkdf2PasswordEncoder pbkdf2() {
    return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
  }

}
