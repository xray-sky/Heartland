package edu.uw.heartland.api;

import edu.uw.heartland.AuthException;
import edu.uw.heartland.GameplayException;
import edu.uw.heartland.Location;
import edu.uw.heartland.Search;
import edu.uw.heartland.Session;
import edu.uw.heartland.User;
import edu.uw.heartland.api.JsonUtil;
import edu.uw.heartland.db.DuplicateRecordException;
import edu.uw.heartland.db.NoRecordException;
import io.javalin.Javalin;
import io.javalin.http.Context;
import io.javalin.http.HttpStatus;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Container class for API routes - Gameplay API.
 */

public final class GameplayController {
  private static final Logger logger = LoggerFactory.getLogger(GameplayController.class);

  // this class is not instantiable
  private GameplayController() {}

  /**
   * /abandon route handler.
   *
   * @param ctx associated Context object
   * @throws GameplayException on attempt to break game state.
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws NoRecordException if there is no matching location_id, or if our session
   *     id is orphaned (has no associated user - should never happen).
   * @throws SQLException on database fault.
   */

  public static void abandon(Context ctx)
      throws GameplayException, AuthException, NoRecordException, SQLException {
    ctx.res().setHeader("Content-Type", "application/json");

    Map<String, String> request = new HashMap<>();
    request = JsonUtil.parseJson(ctx.body());

    User u = new User(Session.validate(request.get("session_id")));
    logger.debug("User {} abandoning current search.", u.name());
    u.stopPlaying();

    Search s = new Search(u.id(), u.locationId());

    Map<String, Object> reply = new HashMap<>();
    reply.put("end_time", s.endTime());
    reply.put("elapsed", s.elapsed());

    ctx.result(JsonUtil.makeJson(reply)).status(HttpStatus.OK);
  }

  /**
   * /begin route handler.
   *
   * @param ctx associated Context object
   * @throws GameplayException on attempt to break game state.
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws DuplicateRecordException if the user is already enrolled in an active search.
   * @throws NoRecordException if there is no matching location_id, or if our session
   *     id is orphaned (has no associated user - should never happen).
   * @throws SQLException on database fault.
   */

  public static void begin(Context ctx) throws GameplayException,
      AuthException, DuplicateRecordException, NoRecordException, SQLException {
    ctx.res().setHeader("Content-Type", "application/json");

    Map<String, String> request = new HashMap<>();
    request = JsonUtil.parseJson(ctx.body());

    User u = new User(Session.validate(request.get("session_id")));
    Location loc = new Location(Integer.parseInt(request.get("location_id")));

    // don't allow user to search for their own submitted location
    if (u.name().equals(loc.getSubmitter())) {
      logger.error("User {} tried to start search for own location {}.", u.name(), loc.getId());
      throw new GameplayException("Can't search own location " + loc.getId());
    }

    if (u.searching()) {
      logger.error("User {} tried to start new search while already enrolled in one.", u.name());
      throw new DuplicateRecordException("" + loc.getId());
    }

    logger.debug("User {} starting search for location id {}", u.name());
    u.startPlaying(loc);

    Map<String, Object> reply = new HashMap<>();
    reply.put("start_time", u.startTime());

    ctx.result(JsonUtil.makeJson(reply)).status(HttpStatus.OK);
  }

  /**
   * /verify route handler.
   *
   * @param ctx associated Context object
   * @throws GameplayException on attempt to break game state.
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws NoRecordException if there is no matching location_id, or if our session
   *     id is orphaned (has no associated user - should never happen).
   * @throws SQLException on database fault.
   */

  public static void verify(Context ctx)
      throws GameplayException, AuthException, NoRecordException, SQLException {
    ctx.res().setHeader("Content-Type", "application/json");

    Map<String, String> request = new HashMap<>();
    request = JsonUtil.parseJson(ctx.body());

    User u = new User(Session.validate(request.get("session_id")));
    if (!u.searching()) {
      logger.error("User {} tried to claim search while not enrolled in one.", u.name());
      throw new GameplayException("Can't verify location while not searching.");
    }

    double latitude = Double.parseDouble(request.get("latitude"));
    double longitude = Double.parseDouble(request.get("longitude"));
    logger.debug("User {} verifying location id {} from {} / {}",
        u.name(), u.locationId(), latitude, longitude);

    Search s = new Search(u.id(), u.locationId());
    if (!s.claim(latitude, longitude)) {
      throw new NoRecordException("Keep looking. It's around here somewhere.");
    }

    // keep the user record in sync with search state.
    u.stopPlaying();

    Map<String, Object> reply = new HashMap<>();
    reply.put("end_time", s.endTime());
    reply.put("elapsed", s.elapsed());

    ctx.result(JsonUtil.makeJson(reply)).status(HttpStatus.OK);
  }
}