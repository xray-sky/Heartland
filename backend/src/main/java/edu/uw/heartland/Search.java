// Heartland search class

package edu.uw.heartland;

import edu.uw.Heartland;
import edu.uw.heartland.GameplayException;
import edu.uw.heartland.Location;
import edu.uw.heartland.User;
import edu.uw.heartland.db.NoRecordException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Represents one Search in the Heartland database, uniquely identified by
 * user id + location id. Records game state, both current and historical.
 * A Search can be completed or not, has start and end times (of most
 * recent attempt) and a total elapsed time (cumulative over all attempts).
 */

public class Search {
  private static final double CLAIM_RADIUS_METERS = 18.0; // ~ 50 feet, ish
  private static final Logger logger = LoggerFactory.getLogger(Search.class);
  private Integer locId;
  private Integer uid;
  private Integer attempts;
  private Boolean success;
  private Timestamp startTime;
  private Timestamp endTime;
  private Integer totalElapsed;

  /**
   * Create a new Search record.
   *
   * @param uid User's numeric id.
   * @param locId Location's numeric id.
   * @return game official start time of search (record creation).
   * @throws SQLException on database fault, including primary key constraint
   *     violation (i.e. attempt to create duplicate search, which is up to the
   *     caller to avoid).
   */

  public static Timestamp create(final Integer uid, final Integer locId)
      throws SQLException {

    Timestamp now = Timestamp.from(Instant.now());
    Connection dbcon = Heartland.config().db().connect();
    String searchInsert = "INSERT INTO Searches "
        + "(loc_id, user_id, num_tries, success_flag, start_time, elapsed) "
        + "VALUES (?, ?, 1, FALSE, ?, 0)";

    try {
      PreparedStatement ps = dbcon.prepareStatement(searchInsert);
      ps.setInt(1, locId);
      ps.setInt(2, uid);
      ps.setTimestamp(3, now);
      if (ps.executeUpdate() < 1) {
        throw new SQLException("Failed to insert search at location " + locId + " for uid " + uid);
      }
    } finally {
      dbcon.close();
    }

    return now;
  }

  /**
   * Retrieve a user's full search history, most recently started to least.
   *
   * @param uid User's numeric id.
   * @return Full list of user's searches (with location data). Empty if no searches
   *     started, or no such uid.
   * @throws SQLException on database fault.
   */

  public static List<Map<String, Object>> history(final Integer uid) throws SQLException {
    List<Map<String, Object>> locations = new ArrayList<>();
    Connection dbcon = Heartland.config().db().connect();
    String searchQuery = "SELECT loc_id, name, photo_url, "
        + "start_time, end_time, elapsed, success_flag, num_tries "
        + "FROM Searches INNER JOIN Locations ON loc_id = id "
        + "WHERE user_id = ? ORDER BY start_time DESC";

    try {
      PreparedStatement ps = dbcon.prepareStatement(searchQuery);
      ps.setInt(1, uid);
      ResultSet searchResult = ps.executeQuery();

      if (searchResult.isBeforeFirst()) {
        while (searchResult.next()) {
          Map<String, Object> locObj = new HashMap<>();
          locObj.put("location_id", searchResult.getInt("loc_id"));
          locObj.put("name", searchResult.getString("name"));
          locObj.put("photo_uri", searchResult.getString("photo_url"));
          locObj.put("start_time", searchResult.getTimestamp("start_time"));
          locObj.put("end_time", searchResult.getTimestamp("end_time"));
          locObj.put("elapsed_time", searchResult.getInt("elapsed"));
          locObj.put("completed", searchResult.getBoolean("success_flag"));
          locObj.put("tries", searchResult.getInt("num_tries"));
          locations.add(locObj);
        }
      }
    } finally {
      dbcon.close();
    }
    return locations;
  }

  /**
   * Retrieve a user's search ranking.
   *
   * @param uid User's numeric id.
   * @return user's numerical ranking - number of completed searches vs. all users.
   * @throws NoRecordException if there is no user corresponding to uid.
   * @throws SQLException on database fault.
   */

  public static Integer ranking(final Integer uid)
      throws NoRecordException, SQLException {
    Connection dbcon = Heartland.config().db().connect();
    String searchQuery = "WITH Rankings (uid, rank) AS ("
        + "WITH Wins (uid, wins) AS ("
        + "SELECT user_id, COUNT(loc_id) FROM Searches WHERE success_flag"
        + ") SELECT U.id, RANK() OVER (ORDER BY W.wins DESC) "
        + "FROM Users AS U LEFT OUTER JOIN Wins AS W ON U.id = W.uid "
        + ") SELECT rank FROM Rankings WHERE uid = ?";

    Integer rank;
    try {
      PreparedStatement ps = dbcon.prepareStatement(searchQuery);
      ps.setInt(1, uid);
      ResultSet searchResult = ps.executeQuery();

      if (!searchResult.isBeforeFirst()) {
        throw new NoRecordException("No such user id " + uid);
      }

      searchResult.next();
      rank = searchResult.getInt("rank");
    } finally {
      dbcon.close();
    }
    return rank;
  }

  /**
   * Retrieve a user's top 5 fastest search completions, quickest first.
   *
   * @param uid User's numeric id.
   * @return List of user's found locations from completed searches
   * @throws SQLException on database fault.
   */

  public static List<Map<String, Object>> topFiveFastest(final Integer uid) throws SQLException {
    List<Map<String, Object>> top = new ArrayList<>();
    Connection dbcon = Heartland.config().db().connect();
    String searchQuery = "SELECT loc_id, name, elapsed, photo_url "
        + "FROM Searches INNER JOIN Locations ON loc_id = id "
        + "WHERE success_flag AND user_id = ? ORDER BY elapsed LIMIT 5";

    try {
      PreparedStatement ps = dbcon.prepareStatement(searchQuery);
      ps.setInt(1, uid);
      ResultSet searchResult = ps.executeQuery();

      if (searchResult.isBeforeFirst()) {
        while (searchResult.next()) {
          Map<String, Object> locObj = new HashMap<>();
          locObj.put("location_id", searchResult.getInt("loc_id"));
          locObj.put("name", searchResult.getString("name"));
          locObj.put("photo_uri", searchResult.getString("photo_url"));
          locObj.put("elapsed_time", searchResult.getInt("elapsed"));
          top.add(locObj);
        }
      }
    } finally {
      dbcon.close();
    }
    return top;
  }

  /**
   * Retrieve a user's top 5 most recent completed searches, most recently completed first.
   *
   * @param uid User's numeric id.
   * @return List of user's most recently completed searches.
   * @throws SQLException on database fault.
   */

  public static List<Map<String, Object>> topFiveMostRecent(final Integer uid) throws SQLException {
    List<Map<String, Object>> top = new ArrayList<>();
    Connection dbcon = Heartland.config().db().connect();
    String searchQuery = "SELECT loc_id, name, end_time, photo_url "
        + "FROM Searches INNER JOIN Locations ON loc_id = id "
        + "WHERE success_flag AND user_id = ? ORDER BY end_time DESC LIMIT 5";

    try {
      PreparedStatement ps = dbcon.prepareStatement(searchQuery);
      ps.setInt(1, uid);
      ResultSet searchResult = ps.executeQuery();

      if (searchResult.isBeforeFirst()) {
        while (searchResult.next()) {
          Map<String, Object> locObj = new HashMap<>();
          locObj.put("location_id", searchResult.getInt("loc_id"));
          locObj.put("name", searchResult.getString("name"));
          locObj.put("photo_uri", searchResult.getString("photo_url"));
          locObj.put("end_time", searchResult.getInt("end_time"));
          top.add(locObj);
        }
      }
    } finally {
      dbcon.close();
    }
    return top;
  }

  /**
   * Retrieve a user's completed Search history.
   *
   * @param uid User's numeric id.
   * @return List of user's completed searches
   * @throws NoRecordException if there is no search recorded for this user/location pair.
   *     Should never be possible.
   * @throws SQLException on database fault.
   */

  public static List<Search> trophies(final Integer uid)
      throws NoRecordException, SQLException {
    // TODO: change this to a single DB query; the TCP connection overhead for RDS
    // is very high. At the moment nothing calls this method so it's not a priority.
    List<Search> trophies = new ArrayList<>();
    for (Integer l : Search.trophyLocations(uid)) {
      trophies.add(new Search(uid, l));
    }
    return trophies;
  }

  /**
   * Retrieve a user's found location history. Ordered by most recently found.
   *
   * @param uid User's numeric id.
   * @return List of user's found locations from completed searches
   * @throws SQLException on database fault.
   */

  public static List<Integer> trophyLocations(final Integer uid) throws SQLException {
    List<Integer> trophies = new ArrayList<>();
    Connection dbcon = Heartland.config().db().connect();
    String searchQuery = "SELECT loc_id FROM Searches "
        + "WHERE success_flag AND user_id = ? ORDER BY end_time DESC";

    try {
      PreparedStatement ps = dbcon.prepareStatement(searchQuery);
      ps.setInt(1, uid);
      ResultSet searchResult = ps.executeQuery();

      if (searchResult.isBeforeFirst()) {
        while (searchResult.next()) {
          trophies.add(searchResult.getInt("loc_id"));
        }
      }
    } finally {
      dbcon.close();
    }
    return trophies;
  }

  /**
   * Construct a new Search object from a database record.
   *
   * @param uid User's numeric id.
   * @param locId Location's numeric id.
   * @throws NoRecordException if there is no search recorded for this user/location pair.
   * @throws SQLException on database fault.
   */

  public Search(final Integer uid, final Integer locId)
      throws NoRecordException, SQLException {

    Connection dbcon = Heartland.config().db().connect();
    String searchQuery = "SELECT * FROM Searches WHERE user_id = ? AND loc_id = ?";

    try {
      PreparedStatement ps = dbcon.prepareStatement(searchQuery);
      ps.setInt(1, uid);
      ps.setInt(2, locId);
      ResultSet searchResult = ps.executeQuery();

      // nothing - no such search
      if (!searchResult.isBeforeFirst()) {
        throw new NoRecordException("No such search at location " + locId + " for uid " + uid);
      }

      searchResult.next();
      this.uid = uid;
      this.locId = locId;
      this.attempts = searchResult.getInt("num_tries");
      this.success = searchResult.getBoolean("success_flag");
      this.startTime = searchResult.getTimestamp("start_time");
      this.endTime = searchResult.getTimestamp("end_time");
      this.totalElapsed = searchResult.getInt("elapsed");
    } finally {
      dbcon.close();
    }
  }

  /**
   * Ending time of the most recent attempt at this search. Is null in the event
   * of uncompleted attempt # 1.
   */

  public Timestamp endTime() {
    return endTime;
  }

  /**
   * Start time of the most recent attempt at this search.
   */

  public Timestamp startTime() {
    return startTime;
  }

  /**
   * Total elapsed time across all previous attempts (successful or not). Is
   * only updated on abandon / successful claim.
   */

  public Integer elapsed() {
    return totalElapsed;
  }

  /**
   * Completion status. Is true if the user has successfully found the location.
   */

  public Boolean completed() {
    return success;
  }

  /**
   * Claim a location. User submits their current GPS position, and if they are
   * within some epsilon of the location, record the win condition.
   *
   * @param latitude component of user's GPS position
   * @param longitude component of user's GPS position
   * @return false if they are too far away for it to count. true if they are
   *     close enough; in this case the win is also recorded.
   * @throws NoRecordException if there is (somehow) no location record matching the
   *     search location. This should never happen.
   * @throws SQLException on database fault.
   */

  public Boolean claim(final double latitude, final double longitude)
      throws NoRecordException, SQLException {

    Location l = new Location(locId);
    if (l.within(latitude, longitude, CLAIM_RADIUS_METERS)) {
      endTime = Timestamp.from(Instant.now());
      totalElapsed += // getSeconds() returns long; note loss of range due to cast (acceptable)
          (int) Duration.between(startTime.toInstant(), endTime.toInstant()).getSeconds();
      success = true;
      update();
    }
    return success;
  }

  /**
   * Re-start a previously attempted but uncompleted search.
   *
   * @return game official start time of this new attempt.
   * @throws GameplayException if the search has already been marked completed.
   *     Probably should never happen.
   * @throws SQLException on database fault.
   */

  public Timestamp again() throws GameplayException, SQLException {
    if (success) {
      throw new GameplayException("can't re-start completed search at location " + locId);
    }

    startTime = Timestamp.from(Instant.now());;
    attempts += 1;
    update();
    return startTime;
  }

  /**
   * Abandon an in-progress but uncompleted search.
   *
   * @return game official end time of the current attempt.
   * @throws GameplayException if the search has already been marked completed.
   *     Probably should never happen.
   * @throws SQLException on database fault.
   */

  public Timestamp abandon() throws GameplayException, SQLException {
    if (success) {
      throw new GameplayException("can't abandon completed search at location " + locId);
    }

    Timestamp now = Timestamp.from(Instant.now());
    endTime = now;
    totalElapsed += (int) Duration.between(startTime.toInstant(), endTime.toInstant()).getSeconds();
    update();
    return endTime;
  }

  // persist current object state to database

  private void update() throws SQLException {
    Connection dbcon = Heartland.config().db().connect();
    String searchUpdate = "UPDATE Searches "
        + "SET num_tries = ?, success_flag = ?, start_time = ?, end_time = ?, elapsed = ? "
        + "WHERE loc_id = ? AND user_id = ?";

    try {
      PreparedStatement ps = dbcon.prepareStatement(searchUpdate);
      ps.setInt(1, attempts);
      ps.setBoolean(2, success);
      ps.setTimestamp(3, startTime);
      ps.setTimestamp(4, endTime);
      ps.setInt(5, totalElapsed);
      ps.setInt(6, locId);
      ps.setInt(7, uid);

      if (ps.executeUpdate() < 1) {
        throw new SQLException("Failed to update search at location " + locId + " for uid " + uid);
      }
    } finally {
      dbcon.close();
    }
  }

}
