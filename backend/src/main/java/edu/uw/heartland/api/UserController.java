package edu.uw.heartland.api;

import edu.uw.heartland.AuthException;
import edu.uw.heartland.Session;
import edu.uw.heartland.User;
import edu.uw.heartland.api.JsonUtil;
import edu.uw.heartland.db.DuplicateRecordException;
import edu.uw.heartland.db.NoRecordException;
import io.javalin.Javalin;
import io.javalin.http.BadRequestResponse;
import io.javalin.http.Context;
import io.javalin.http.HttpStatus;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.core.JacksonException;

/**
 * Container class for API routes - User API.
 */

public final class UserController {
  private static final Logger logger = LoggerFactory.getLogger(UserController.class);

  // this class is not instantiable
  private UserController() {}

  /**
   * /history route handler.
   *
   * @param ctx associated Context object
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws NoRecordException if there is no user with this name (request error)
   *     or if there is no user with this id (auth error - should never happen).
   * @throws SQLException on database fault.
   */

  public static void history(Context ctx)
      throws AuthException, NoRecordException, SQLException {
    Map<String, String> request = new HashMap<>();
    ctx.res().setHeader("Content-Type", "application/json");

    request = JsonUtil.parseJson(ctx.body());
    User u = new User(Session.validate(request.get("session_id")));

    List<Map<String, Object>> history = u.searchHistory();

    Map<String, Object> reply = new HashMap<>();
    reply.put("count", history.size());
    reply.put("history", history);
    ctx.result(JsonUtil.makeJson(reply)).status(HttpStatus.OK);
  }

  /**
   * /join route handler.
   *
   * @param ctx associated Context object
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws DuplicateRecordException in the event there is already a user with the same name.
   * @throws NoRecordException if there is no user with this id.
   * @throws SQLException on database fault.
   */

  public static void join(Context ctx)
      throws AuthException, DuplicateRecordException, NoRecordException, SQLException {
    Map<String, String> request = new HashMap<>();
    Map<String, Object> reply = new HashMap<>();
    ctx.res().setHeader("Content-Type", "application/json");

    request = JsonUtil.parseJson(ctx.body());
    String u = request.get("username");
    String p = request.get("password");

    if (User.create(u, p)) {
      Session s = new Session(User.authenticate(u, p));
      reply.put("session_id", s.id());
      reply.put("expires", s.expires());
      ctx.result(JsonUtil.makeJson(reply)).status(HttpStatus.OK);
    } else {
      reply.put("message", "Unknown failure creating user.");
      ctx.result(JsonUtil.makeJson(reply)).status(HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /**
   * /login route handler.
   *
   * @param ctx associated Context object
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws NoRecordException if there is no user with this id.
   * @throws SQLException on database fault.
   */

  public static void login(Context ctx)
      throws AuthException, NoRecordException, SQLException {
    Map<String, String> request = new HashMap<>();
    Map<String, Object> reply = new HashMap<>();
    ctx.res().setHeader("Content-Type", "application/json");

    request = JsonUtil.parseJson(ctx.body());
    String u = request.get("username");
    String p = request.get("password");

    Session s = new Session(User.authenticate(u, p));
    reply.put("session_id", s.id());
    reply.put("expires", s.expires());
    ctx.result(JsonUtil.makeJson(reply)).status(HttpStatus.OK);
  }

  /**
   * /logout route handler.
   *
   * @param ctx associated Context object
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws NoRecordException if there is no user with this id (should never happen).
   * @throws SQLException on database fault.
   */

  public static void logout(Context ctx)
      throws AuthException, NoRecordException, SQLException {
    Map<String, String> request = new HashMap<>();
    ctx.res().setHeader("Content-Type", "application/json");

    request = JsonUtil.parseJson(ctx.body());
    User u = new User(Session.validate(request.get("session_id")));

    Session.purge(u.id());
    ctx.result("{}").status(HttpStatus.OK);
  }

  /**
   * /profile route handler.
   *
   * @param ctx associated Context object
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws NoRecordException if there is no user with this name (request error)
   *     or if there is no user with this id (auth error - should never happen).
   * @throws SQLException on database fault.
   */

  public static void profile(Context ctx)
      throws AuthException, NoRecordException, SQLException {
    Map<String, String> request = new HashMap<>();
    ctx.res().setHeader("Content-Type", "application/json");

    request = JsonUtil.parseJson(ctx.body());
    User u = new User(Session.validate(request.get("session_id")));
    User v = new User(request.get("username"));

    Map<String, Object> reply = new HashMap<>();
    reply.put("name", v.name());
    reply.put("total_completed", v.trophyLocations().size());
    reply.put("search_rank", v.rank());
    reply.put("total_hearts", v.totalHearts());
    reply.put("most_hearted", v.topFiveMostHearted());
    reply.put("recently_completed", v.topFiveMostRecent());
    reply.put("quickest_completed", v.topFiveFastestFinds());
    ctx.result(JsonUtil.makeJson(reply)).status(HttpStatus.OK);
  }

  /**
   * /password route handler. Updates user passwords. Invokes /logout (invalidates
   * existing session tokens) as a side effect of successful update.
   *
   * @param ctx associated Context object
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   *     <b>Also if new password does not meet complexity requirements.</b>
   * @throws NoRecordException if there is no user with this id (should never happen).
   * @throws SQLException on database fault.
   */

  public static void password(Context ctx)
      throws AuthException, NoRecordException, SQLException {
    Map<String, String> request = new HashMap<>();
    ctx.res().setHeader("Content-Type", "application/json");

    request = JsonUtil.parseJson(ctx.body());
    User u = new User(Session.validate(request.get("session_id")));

    u.setPassword(request.get("password"));
    Session.purge(u.id());

    ctx.result("{}").status(HttpStatus.OK);
  }

  /**
   * /username route handler. Updates the username without invalidating sessions.
   *
   * @param ctx associated Context object
   * @throws AuthException on authentication failure.
   * @throws NoRecordException if the user does not exist.
   * @throws DuplicateRecordException if the username is taken.
   * @throws SQLException on database fault.
   */
  public static void username(Context ctx)
      throws AuthException, NoRecordException, DuplicateRecordException, SQLException {
    ctx.res().setHeader("Content-Type", "application/json");

    Map<String, String> request;
    try {
      request = JsonUtil.parseJson(ctx.body());
    } catch (JacksonException e) {
      throw new BadRequestResponse("Expected a JSON object.");
    }
    if (request == null) {
      throw new BadRequestResponse("Expected a JSON object.");
    }
    User u = new User(Session.validate(request.get("session_id")));

    try {
      u.setUsername(request.get("username"));
    } catch (IllegalArgumentException e) {
      throw new BadRequestResponse(e.getMessage());
    }

    ctx.result(JsonUtil.makeJson(Map.of("username", u.name()))).status(HttpStatus.OK);
  }

}
