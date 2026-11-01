package edu.uw.heartland.api;

import edu.uw.heartland.AuthException;
import edu.uw.heartland.Location;
import edu.uw.heartland.Photo;
import edu.uw.heartland.Session;
import edu.uw.heartland.User;
import edu.uw.heartland.api.JsonUtil;
import edu.uw.heartland.db.DuplicateRecordException;
import edu.uw.heartland.db.NoRecordException;
import io.javalin.Javalin;
import io.javalin.http.Context;
import io.javalin.http.HttpStatus;
import io.javalin.http.UploadedFile;
import io.javalin.util.FileUtil;
import java.io.IOException;
import java.sql.SQLException;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.apache.commons.imaging.ImagingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Container class for API routes - Location API.
 */

public final class LocationApi {
  private static final Logger logger = LoggerFactory.getLogger(LocationApi.class);

  // this class is not instantiable
  private LocationApi() {}

  /**
   * /nearby route handler.
   *
   * @param ctx associated Context object
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws NoRecordException if there is no user with this id.
   * @throws SQLException on database fault.
   */

  public static void nearby(Context ctx)
      throws AuthException, NoRecordException, SQLException {
    ctx.res().setHeader("Content-Type", "application/json");

    Map<String, String> request = new HashMap<>();
    request = JsonUtil.parseJson(ctx.body());

    User u = new User(Session.validate(request.get("session_id")));
    Double latitude = new Double(request.get("latitude"));
    Double longitude = new Double(request.get("longitude"));
    Double radius = new Double(request.get("radius"));

    logger.debug("searching nearby within {}m, at {} / {}", radius, latitude, longitude);
    List<Location> nearby =
        Location.nearby(latitude.doubleValue(), longitude.doubleValue(), radius.doubleValue());

    Map<String, Object> reply = new HashMap<>();
    reply.put("count", nearby.size());
    reply.put("locations", nearby);

    ctx.result(JsonUtil.makeJson(reply)).status(HttpStatus.OK);
  }

  /**
   * /submit route handler.
   *
   * <p>TODO: reject (406 NOT_ACCEPTED) on GPS positioning certainty too low
   *
   * @param ctx associated Context object
   * @throws AuthException on any kind of authentication failure.
   *     No such user, wrong password, locked account, failure to insert session, etc.
   * @throws DuplicateRecordException in the event there is already a user with the same name.
   * @throws NoRecordException if our session id is orphaned (has no associated user).
   *     Should never happen.
   * @throws ImagingException on failure of the underlying Apache Commons Imaging framework.
   * @throws IOException on local file write failure.
   * @throws SQLException on database fault.
   */

  public static void submit(Context ctx)
      throws AuthException, DuplicateRecordException, NoRecordException,
             ImagingException, SQLException, IOException {
    ctx.res().setHeader("Content-Type", "application/json");

    Map<String, String> request = new HashMap<>();
    request = JsonUtil.parseJson(ctx.formParam("body"));

    User u = new User(Session.validate(request.get("session_id")));
    UploadedFile file = ctx.uploadedFile("bitmap");
    Photo jpeg = new Photo(file.content());
    // TODO: location quality checks - gps positioning error too large, missing gps
    String upload = u.name() + "_" + Instant.now().getEpochSecond() + "_" + file.filename();
    // TODO: make save() work with s3
    jpeg.save("./photos/" + upload);

    // insert location & photo uri
    // TODO: make uri work with s3
    String uri = "./photos/" + upload;
    Location.create(request.get("name"), jpeg.latitude(), jpeg.longitude(),
        u.id(), uri, u.moderated());

    ctx.result("{}").status(HttpStatus.OK);
  }

  // photo upload experimental endpoint
  // no longer needed since I know how the pieces are supposed to fit together now
  // made private to disappear it

  private static void ptest(Context ctx) throws ImagingException, IOException {
    Map<String, String> request = new HashMap<>();
    Map<String, Object> reply = new HashMap<>();
    ctx.res().setHeader("Content-Type", "application/json");

    String reqJson = ctx.formParam("body");
    request = JsonUtil.parseJson(reqJson);

    UploadedFile file = ctx.uploadedFile("bitmap");
    try {
      Photo jpeg = new Photo(file.content());
      String upload = "./photos/ptest_" + Instant.now().getEpochSecond() + "_" + file.filename();
      jpeg.save(upload);

      reply.put("lat", jpeg.latitude());
      reply.put("long", jpeg.longitude());
    } catch (NoRecordException e) {
      logger.error("Uploaded photo contains no location information.");
    }

    ctx.result(JsonUtil.makeJson(reply)).status(HttpStatus.OK);
  }

}
