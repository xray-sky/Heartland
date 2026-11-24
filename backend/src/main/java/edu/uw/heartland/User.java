// Heartland user class
//
// currently hardcoded to bcrypt passwords.

package edu.uw.heartland;

import edu.uw.Heartland;
import edu.uw.heartland.AuthException;
import edu.uw.heartland.GameplayException;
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
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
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
  private static final Integer MIN_PASSWORD_LENGTH = 8;
  private static final String passwordRejectMessage =
      "Password must be at least " + MIN_PASSWORD_LENGTH + " characters.";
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
   * @throws AuthException if the password is not strong enough.
   * @throws DuplicateRecordException in the event there is already a user with the same name.
   * @throws SQLException on database fault.
   */

  public static Boolean create(final String name, final String password)
      throws AuthException, DuplicateRecordException, SQLException {

    // password quality enforcement
    if (!strongPassword(password)) {
      throw new AuthException(passwordRejectMessage);
    }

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

  /**
   * Location ID of the user's most recent search.
   */

  public Integer locationId() {
    return locationId;
  }

  /**
   * User's search start time.
   *
   * @return start time of most recent search attempt. meaningless if searching() is false.
   */

  public Timestamp startTime() {
    return searchStartTime;
  }

  /**
   * User's total hearts from all submitted locations.
   *
   * @throws SQLException on database fault.
   */

  public Integer totalHearts() throws NoRecordException, SQLException {
    return Location.userHearts(id);
  }

  /**
   * User's full search history.
   *
   * @return list of Location/Search hybrid objects.
   * @throws SQLException on database fault.
   */

  public List<Map<String, Object>> searchHistory() throws SQLException {
    return Search.history(id);
  }

  /**
   * User's top five quickest search completions.
   *
   * @return list of Location/Search hybrid objects.
   * @throws SQLException on database fault.
   */

  public List<Map<String, Object>> topFiveFastestFinds() throws SQLException {
    return Search.topFiveFastest(id);
  }

  /**
   * User's top five most hearted location submissions.
   *
   * @return list of Locations.
   * @throws NoRecordException if there is no location. Should never be possible.
   * @throws SQLException on database fault.
   */

  public List<Location> topFiveMostHearted() throws NoRecordException, SQLException {
    return Location.topFiveMostHearted(id);
  }

  /**
   * User's five most recently completed searches.
   *
   * @return list of Location/Search hybrid objects.
   * @throws SQLException on database fault.
   */

  public List<Map<String, Object>> topFiveMostRecent() throws SQLException {
    return Search.topFiveMostRecent(id);
  }

  /**
   * User's completed searches.
   *
   * @return list of Search objects.
   * @throws NoRecordException if there is no search recorded for this user/location pair.
   *     Should never be possible.
   * @throws SQLException on database fault.
   */

  public List<Search> trophies() throws NoRecordException, SQLException {
    return Search.trophies(id);
  }

  /**
   * User's completed searches.
   *
   * @return list of location ids.
   * @throws SQLException on database fault.
   */

  public List<Integer> trophyLocations() throws SQLException {
    return Search.trophyLocations(id);
  }

  /**
   * User's ranking (by completed searches).
   *
   * @return numerical ranking - number of completed searches vs. all users.
   * @throws SQLException on database fault.
   */

  public Integer rank() throws NoRecordException, SQLException {
    return Search.ranking(id);
  }

  /**
   * Start playing Heartland. Updates game state to record the location the user
   * intends to find, and starts a completion timer.
   *
   * @param loc the Location the user intends to find.
   * @throws GameplayException in the event the user attempts to search a location
   *     that they have previously found.
   * @throws SQLException on database fault.
   */

  public void startPlaying(final Location loc)
      throws GameplayException, SQLException {
    try {
      // look for an existing search, previously started
      Search s = new Search(id, loc.getId());
      if (s.completed()) {
        throw new GameplayException("can't re-start completed search at location " + locationId);
      }
      // re-start previously abandoned search
      searchStartTime = s.again();
    } catch (NoRecordException e) {
      // is brand new attempt - insert a new search record
      searchStartTime = Search.create(id, loc.getId());
    }

    searching = true;
    locationId = loc.getId();
    update();
  }

  /**
   * Stop playing Heartland. Updates game state to either pause an uncompleted search
   * or complete scoring for a successful search.
   *
   * @throws GameplayException in the event the user record somehow has the user
   *     seaching for a location that doesn't exist. This should never happen. The
   *     faulty game state is reset before throwing.
   * @throws SQLException on database fault.
   */

  public void stopPlaying()
      throws GameplayException, SQLException {
    if (!searching) {
      logger.debug("User {} is not searching - no search to stop.", name);
      return;
    }

    // Find their current search. If it's completed, then we just need
    // to update ourselves to not-searching state.
    //
    // If it is _not_ completed, abandon it.

    try {
      Search s = new Search(id, locationId);
      if (!s.completed()) {
        s.abandon();
      }
    } catch (NoRecordException e) {
      // this would be an odd thing to happen. but clear the bad user state.
      logger.warn("no record abandoning user {}'s search for {}?: {} {}",
          name, locationId, e.getMessage(), e);
      searching = false;
      update();
      throw new GameplayException(
          "User " + name + " can't stop search at non-existent location " + locationId);
    }

    searching = false;
    update();
  }

  /**
   * Change a user's password. Can be used to unlock a locked account.
   *
   * @param p the new password (plaintext).
   * @throws AuthException on substandard password.
   * @throws SQLException on database fault.
   */

  public void setPassword(final String p) throws AuthException, SQLException {
    if (!strongPassword(p)) {
      throw new AuthException(passwordRejectMessage);
    }

    logger.debug("Resetting password for {} with algorithm {}", name, hashAlgo);

    // set up the encoder based on user's hashAlgo
    PasswordEncoder encoder;
    switch (hashAlgo) {
      case "BCrypt":
        encoder = bcrypt();
        break;
      case "PBKDF2":
        encoder = pbkdf2();
        break;
      default:
        // any other algo represents a locked account
        // don't enforce here, allow the reset
        logger.debug("Unlocking {} account (=> BCrypt)}", name);
        encoder = bcrypt();
    }

    passwordHash = encoder.encode(p);
    update();
  }

  private static BCryptPasswordEncoder bcrypt() {
    return new BCryptPasswordEncoder(); // default 10
  }

  private static Pbkdf2PasswordEncoder pbkdf2() {
    return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
  }

  // password quality checker
  // so far, the only requirements are that it be at least 8 characters.

  private static Boolean strongPassword(final String p) {
    if (p == null) {
      return false;
    }

    if (p.length() < MIN_PASSWORD_LENGTH) {
      return false;
    }

    return true;
  }

  /**
   * Change the user's username without changing their ID or sessions.
   *
   * @param requestedName requested username
   * @throws IllegalArgumentException if the username is invalid.
   * @throws DuplicateRecordException if another user has this username.
   * @throws SQLException on database fault.
   */
  public void setUsername(final String requestedName)
      throws DuplicateRecordException, SQLException {

    if (requestedName == null) {
      throw new IllegalArgumentException("Username is required.");
    }

    String newName = requestedName.trim();

    if (newName.isEmpty() || newName.length() > 32) {
      throw new IllegalArgumentException("Username must contain 1–32 characters.");
    }

    // Allow submitting the current name without treating it as a duplicate.
    if (newName.equals(name)) {
      return;
    }

    // Give a useful error before attempting the update.
    try {
      User existing = new User(newName);
      if (!existing.id().equals(id())) {
        throw new DuplicateRecordException("Username is already taken.");
      }
    } catch (NoRecordException e) {
      // Available username.
    }

    try (Connection connection = Heartland.config().db().connect();
        PreparedStatement statement = connection.prepareStatement(
            "UPDATE Users SET name = ? WHERE id = ?")) {
      statement.setString(1, newName);
      statement.setInt(2, id());

      if (statement.executeUpdate() != 1) {
        throw new SQLException("Failed to update username.");
      }
    }

    name = newName;
  }

  // persist current object state to database

  private void update() throws SQLException {
    Connection dbcon = Heartland.config().db().connect();
    String userUpdate = "UPDATE Users SET name = ?, hash_algo = ?, pw_hash = ?, "
        + "loc_id = ?, start_time = ?, is_searching = ?, mod_flag = ? WHERE id = ?";

    try {
      PreparedStatement ps = dbcon.prepareStatement(userUpdate);
      ps.setString(1, name);
      ps.setString(2, hashAlgo);
      ps.setString(3, passwordHash);
      ps.setInt(4, locationId);
      ps.setTimestamp(5, searchStartTime);
      ps.setBoolean(6, searching);
      ps.setBoolean(7, moderated);
      ps.setInt(8, id);

      if (ps.executeUpdate() < 1) {
        throw new SQLException("Failed to update uid " + id);
      }
    } finally {
      dbcon.close();
    }
  }
}
