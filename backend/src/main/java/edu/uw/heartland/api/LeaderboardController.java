package edu.uw.heartland.api;

import edu.uw.heartland.AuthException;
import edu.uw.heartland.Session;
import edu.uw.heartland.User;
import edu.uw.heartland.api.JsonUtil;
import edu.uw.heartland.api.LeaderboardView;
import edu.uw.heartland.db.NoRecordException;
import io.javalin.Javalin;
import io.javalin.http.Context;
import io.javalin.http.HttpStatus;
import java.lang.IllegalAccessException;
import java.lang.NoSuchMethodException;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Container class for API routes - Leaderboards API.
 */

public final class LeaderboardController {
  // there's probably a clever metaprogramming way to handle this
  // but I only know the ruby ways to do that, not Java.
  private static final Map<String, String> boardIndex = initBoards();
  private static final Logger logger = LoggerFactory.getLogger(LeaderboardController.class);

  private static Map<String, String> initBoards() {
    Map<String, String> bb = new HashMap<>();
    bb.put("Most Hearted Locations", "mostHeartedLocations");
    bb.put("Most Successful Hunters", "mostSuccessfulHunters");
    return bb;
  }

  // this class is not instantiable
  private LeaderboardController() {}

  /**
   * /leaderboard route handler.
   *
   * @param ctx associated Context object
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws NoRecordException if there is no such leaderboard, or if our session id
   *     is orphaned (has no associated user - should never happen).
   * @throws SQLException on database fault.
   * @throws IllegalAccessException on reflection contract violation
   * @throws NoSuchMethodException on missing LeaderboardView method
   */

  public static void leaderboard(Context ctx) throws AuthException, NoRecordException,
      SQLException, IllegalAccessException, InvocationTargetException, NoSuchMethodException {
    ctx.res().setHeader("Content-Type", "application/json");

    Map<String, String> request = JsonUtil.parseJson(ctx.body());

    User u = new User(Session.validate(request.get("session_id")));
    String boardMethod = boardIndex.get(request.get("board_name"));
    if (boardMethod == null) {
      throw new NoRecordException("No such leaderboard.");
    }

    Integer n = null;
    String limit = request.get("limit");
    if (limit != null) {
      n = Integer.parseInt(limit);
      if (n < 0) {
        throw new IllegalArgumentException("limit must be zero or greater.");
      }
    }

    Map<String, Object> response = new HashMap<>();
    Method m = LeaderboardView.class.getMethod(boardMethod, Integer.class);
    response.put("leaders", m.invoke(null, n));

    ctx.result(JsonUtil.makeJson(response)).status(HttpStatus.OK);
  }

  /**
   * /leaderboards route handler.
   *
   * @param ctx associated Context object
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws NoRecordException if our session id is orphaned
   *     (has no associated user - should never happen).
   * @throws SQLException on database fault.
   */

  public static void leaderboards(Context ctx)
      throws AuthException, NoRecordException, SQLException {
    ctx.res().setHeader("Content-Type", "application/json");

    List<String> boards = new ArrayList<>();
    Map<String, String> request = JsonUtil.parseJson(ctx.body());

    User u = new User(Session.validate(request.get("session_id")));

    Map<String, Object> response = new HashMap<>();
    response.put("board_names", boardIndex.keySet().toArray());
    response.put("count", boardIndex.size());

    ctx.result(JsonUtil.makeJson(response)).status(HttpStatus.OK);
  }

}
