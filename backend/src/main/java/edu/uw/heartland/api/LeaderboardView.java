package edu.uw.heartland.api;

import edu.uw.Heartland;
import edu.uw.heartland.Location;
import edu.uw.heartland.db.NoRecordException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Container class for API routes - Leaderboard Views.
 */

public final class LeaderboardView {
  private static final Integer DEFAULT_LEADERBOARD_DEPTH = 10;
  private static final Logger logger = LoggerFactory.getLogger(LeaderboardView.class);

  // this class is not instantiable
  private LeaderboardView() {}

  /**
   * Leaderboard - users with greatest number of found locations.
   *
   * @param n depth of leaderboard
   * @return ordered (descending) List of pairs - username/found locations
   * @throws SQLException on database fault.
   */

  public static List<Map<String, Object>> mostSuccessfulHunters(Integer n)
      throws SQLException {
    List<Map<String, Object>> leaders = new ArrayList<>();
    Connection dbcon = Heartland.config().db().connect();
    String leaderQuery = "SELECT U.name AS name, COUNT(S.loc_id) AS total_found "
        + "FROM Searches AS S INNER JOIN Users AS U ON S.user_id = U.id "
        + "WHERE S.success_flag GROUP BY U.name ORDER BY total_found DESC, U.name ASC";
    if (n != 0) {
      leaderQuery += " LIMIT ?";
    }

    try {
      PreparedStatement ps = dbcon.prepareStatement(leaderQuery);
      if (n == null) {
        ps.setInt(1, DEFAULT_LEADERBOARD_DEPTH);
      } else if (n > 0) {
        ps.setInt(1, n);
      }
      ResultSet leaderResult = ps.executeQuery();

      if (leaderResult.isBeforeFirst()) {
        while (leaderResult.next()) {
          Map<String, Object> leader = new LinkedHashMap<>();
          leader.put("username", leaderResult.getString("name"));
          leader.put("score", leaderResult.getInt("total_found"));
          leaders.add(leader);
        }
      }
    } finally {
      dbcon.close();
    }
    return leaders;
  }

  /**
   * Leaderboard - locations with the greatest number of hearts.
   *
   * @param n depth of leaderboard
   * @return ordered (descending) List of locations
   * @throws SQLException on database fault.
   */

  public static List<Map<String, Object>> mostHeartedLocations(Integer n)
      throws NoRecordException, SQLException {
    List<Map<String, Object>> leaders = new ArrayList<>();
    Connection dbcon = Heartland.config().db().connect();
    String leaderQuery =
        "SELECT L.id AS id, L.name AS name, U.name AS username, photo_url, hearts "
        + "FROM Locations AS L INNER JOIN Users AS U ON L.submitter = U.id "
        + "ORDER BY hearts DESC";
    if (n != 0) {
      leaderQuery += " LIMIT ?";
    }

    try {
      PreparedStatement ps = dbcon.prepareStatement(leaderQuery);

      if (n == null) {
        ps.setInt(1, DEFAULT_LEADERBOARD_DEPTH);
      } else if (n > 0) {
        ps.setInt(1, n);
      }

      ResultSet leaderResult = ps.executeQuery();

      if (leaderResult.isBeforeFirst()) {
        while (leaderResult.next()) {
          Map<String, Object> leader = new LinkedHashMap<>();
          leader.put("id", leaderResult.getInt("id"));
          leader.put("name", leaderResult.getString("name"));
          leader.put("photoUri", leaderResult.getString("photo_url"));
          leader.put("hearts", leaderResult.getInt("hearts"));
          leader.put("submitter", leaderResult.getString("username"));
          leaders.add(leader);
        }
      }
    } finally {
      dbcon.close();
    }
    return leaders;
  }

}
