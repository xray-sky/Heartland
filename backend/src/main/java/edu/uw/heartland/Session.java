// Heartland session class

package edu.uw.heartland;

import edu.uw.Heartland;
import edu.uw.heartland.AuthException;
import edu.uw.heartland.db.NoRecordException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Represents an authenticated user of the Heartland API. Every session has
 * a (theoretically) unique ID, is associated with exactly one authenticated
 * API user, and has some maximum lifetime, after which time it is no longer
 * usable.
 */

public class Session {
  private static final long SESSION_DURATION = 4 * 3600; // in seconds
  private static final Logger logger = LoggerFactory.getLogger(Session.class);
  private String sessionId;
  private Integer userId;
  private Timestamp expires;

  /**
   * API session validator.
   *
   * @param sid Session ID.
   * @return User ID of the user who owns this session.
   * @throws SQLException on database fault.
   * @throws AuthException on expired session, or any kind of failure to retrieve
   *     session data. No such session, failure of SELECT, etc.
   */

  public static Integer validate(final String sid)
      throws AuthException, SQLException {
    Session s = new Session(sid);
    if (s.valid()) {
      return s.userId;
    }
    throw new AuthException("Session expired for uid " + s.userId);
  }

  /**
   * Create a new session and insert it into the database. Session is valid
   * for {@value Session#SESSION_DURATION} seconds from creation. After that
   * time, the session is considered expired and cannot be used, although it
   * can still be instantiated (until it is removed from the database).
   *
   * @param uid User ID of authenticated user associated with this session.
   * @param seed Input to provide the session ID generator. Intended to facilitate uniqueness.
   * @return Heartland session ID.
   * @throws SQLException on database fault.
   * @throws AuthException on any kind of failure to insert session record.
   */

  public static String create(final Integer uid, final String seed)
      throws AuthException, SQLException {

    Connection dbcon = Heartland.config().db().connect();
    String sessionId = uniqueId(seed);
    String sessionInsert = "INSERT INTO Sessions (id, user_id, expires) VALUES (?, ?, ?)";

    try {
      PreparedStatement ps = dbcon.prepareStatement(sessionInsert);
      ps.setString(1, sessionId);
      ps.setInt(2, uid);
      ps.setTimestamp(3, expiration());
      if (ps.executeUpdate() < 1) {
        logger.error("Failed to insert session '{}' for user id '{}': {}",
            sessionId, uid);
        throw new AuthException("Session creation failed for user id " + uid);
      }
    } catch (SQLException e) {
      logger.error("Error occurred when inserting session '{}' for user id '{}': {}",
          sessionId, uid, e.getMessage(), e);
      throw new AuthException("Session creation failed for user id " + uid, e);
    } finally {
      dbcon.close();
    }

    return sessionId;
  }

  /**
   * Removes all session records for a user (logout).
   *
   * @param uid User ID of authenticated user associated with this session.
   * @throws SQLException on database fault.
   */

  public static void purge(final Integer uid)
      throws SQLException {

    Connection dbcon = Heartland.config().db().connect();
    String sessionDelete = "DELETE FROM Sessions WHERE user_id = ?";
    logger.info("Purging user {} sessions (logout)", uid);

    try {
      PreparedStatement ps = dbcon.prepareStatement(sessionDelete);
      ps.setInt(1, uid);
      ps.executeUpdate();
    } finally {
      dbcon.close();
    }
  }

  /**
   * Construct a new Session object from session data in the database.
   *
   * <p><b>Warning:</b> Session IDs are assumed to be unique. If a duplicate
   * Session ID is ever entered, things can go <b>badly wrong</b>.
   *
   * @param sessionId Session ID.
   * @throws SQLException on database fault.
   * @throws AuthException on any kind of failure to retrieve session data.
   *     No such session, failure of SELECT, etc.
   */

  public Session(final String sessionId)
      throws AuthException, SQLException {
    Connection dbcon = Heartland.config().db().connect();
    String sessionQuery = "SELECT * FROM Sessions WHERE id = ? ORDER BY expires LIMIT 1";

    // 'ORDER BY expires' can help limit the scale of catastrophe in case
    // of duplicate session IDs by ensuring we select the oldest one.
    // (in the hope it's expired.)

    try {
      PreparedStatement ps = dbcon.prepareStatement(sessionQuery);
      ps.setString(1, sessionId);
      ResultSet sessionResult = ps.executeQuery();

      if (!sessionResult.isBeforeFirst()) {
        throw new AuthException("Invalid session '" + sessionId + "'");
      }

      sessionResult.next();
      this.sessionId = sessionResult.getString("id");
      userId = sessionResult.getInt("user_id");
      expires = sessionResult.getTimestamp("expires");

    } catch (SQLException e) {
      logger.error("Error occurred when retrieving session '{}': {}",
          sessionId, e.getMessage(), e);
      throw new AuthException("Failed to retrieve session info for '" + sessionId
          + "'", e);

    } finally {
      dbcon.close();
    }
  }

  /**
   * Validity of the session.
   *
   * @return true if this session is currently valid; false if it has time-expired.
   */

  public Boolean valid() {
    return expires.after(Timestamp.from(Instant.now()));
  }

  /**
   * Session id.
   *
   * @return this session's (theoretically) unique id.
   */

  public String id() {
    return sessionId;
  }

  /**
   * Session expiration.
   *
   * @return this session's expiration time. After this time the session is no longer valid.
   */

  public Timestamp expires() {
    return expires;
  }

  /**
   * Session user.
   *
   * @return the numeric userid associated with this session.
   */

  public Integer uid() {
    return userId;
  }

  /**
   * Session user.
   *
   * @return the User object associated with this session.
   * @throws SQLException on database fault.
   * @throws NoRecordException in the event the user associated with the session
   *     doesn't exist.
   */

  public User user() throws NoRecordException, SQLException {
    return new User(userId);
  }

  // calculate a session expiration date (based on some fixed period elapsed from now())
  // TODO: aspire toward adequacy

  private static Timestamp expiration() {
    return Timestamp.from(Instant.now().plusSeconds(SESSION_DURATION));
  }

  // generate a session id - we want to be reasonably sure it will be unique
  // in the sessions table, and not something sequential that could be spoofed
  // easily. how about: timestamp (epoch) hashCode() of request + username.
  // our schema gives us 32 chars, so only the first however many chars of
  // username are significant.
  //
  // TODO: don't suck.

  private static String uniqueId(final String seed) {
    return "" + Instant.now().hashCode() + seed;
  }

}
