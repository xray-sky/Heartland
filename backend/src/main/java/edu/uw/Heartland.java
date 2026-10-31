package edu.uw;

import edu.uw.heartland.AuthException;
import edu.uw.heartland.Config;
import edu.uw.heartland.Photo;
import edu.uw.heartland.Session;
import edu.uw.heartland.User;
import edu.uw.heartland.db.DuplicateRecordException;
import edu.uw.heartland.db.NoRecordException;
import io.javalin.Javalin;
import io.javalin.http.HttpStatus;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.Map;
import org.apache.commons.imaging.ImagingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * Implements the Heartland API.
 */

final class Heartland {

  private static final String DEFAULT_CONFIGFILE = "./Heartland.conf";
  private static final Logger logger = LoggerFactory.getLogger(Heartland.class);

  // this class is not instantiable
  private Heartland() {}

  /**
   * Heartland application entry point.
   */

  public static void main(final String[] args)
      throws FileNotFoundException, IOException, SQLException, ImagingException {

    Config confObj;
    final Config hconf;

    // We can accept a config filename as a command line argument.
    // If none given, the default is "Heartland.conf" in the current
    // directory. If that isn't found, use the default config.
    //
    // If a config file is given as an argument, and it is not found,
    // throws FileNotFoundException.

    if (args.length < 2) {
      try {
        confObj = new Config(DEFAULT_CONFIGFILE);
      } catch (FileNotFoundException e) {
        confObj = new Config();
      }
    } else {
      confObj = new Config(args[1]);
    }
    hconf = confObj;

    // instantiate a Photo object; see if we can get the EXIF GPS data from it

    Photo jpeg = new Photo(hconf, "../build/data/sample_images/a.jpeg");

    // start the API

    logger.info("Listening on port {}.", hconf.port());
    var app = Javalin.create(config -> {

      // garbage - temp - exercise - test

      config.routes.get("/", ctx -> ctx.result("It works.\n"));
      config.routes.get("/gps", ctx -> ctx.result("GPS "
          + jpeg.latitude() + " lat., "
          + jpeg.longitude() + " long.\n"));

      // Heartland API

      config.routes.post("/join", ctx -> {

        Map<String, String> request = new HashMap<>();
        Map<String, Object> reply = new HashMap<>();
        ctx.res().setHeader("Content-Type", "application/json");

        try {
          request = parseJson(ctx.body());
          // logger.debug("/join <=");
          // logger.debug("body: {}", ctx.body());
          // logger.debug("request: {}", request);
          String u = request.get("username");
          String p = request.get("password");

          if (User.create(hconf, u, p)) {
            Session s = new Session(hconf, User.authenticate(hconf, u, p));
            reply.put("session_id", s.id());
            reply.put("expires", s.expires());
            ctx.result(makeJson(reply)).status(HttpStatus.OK);
          } else {
            reply.put("message", "Unknown failure creating user.");
            ctx.result(makeJson(reply)).status(HttpStatus.INTERNAL_SERVER_ERROR);
          }
        } catch (DuplicateRecordException e) {
          reply.put("message", e.getMessage());
          ctx.result(makeJson(reply)).status(HttpStatus.CONFLICT);
        } catch (JacksonException e) {
          reply.put("message", e.getMessage());
          ctx.result(makeJson(reply)).status(HttpStatus.INTERNAL_SERVER_ERROR);
        } catch (SQLException e) {
          reply.put("message", e.getMessage());
          ctx.result(makeJson(reply)).status(HttpStatus.INTERNAL_SERVER_ERROR);
        }
      });

      config.routes.post("/login", ctx -> {

        Map<String, String> request = new HashMap<>();
        Map<String, Object> reply = new HashMap<>();
        ctx.res().setHeader("Content-Type", "application/json");

        try {
          request = parseJson(ctx.body());
          String u = request.get("username");
          String p = request.get("password");

          Session s = new Session(hconf, User.authenticate(hconf, u, p));
          reply.put("session_id", s.id());
          reply.put("expires", s.expires());
          ctx.result(makeJson(reply)).status(HttpStatus.OK);
        } catch (AuthException e) {
          reply.put("message", e.getMessage());
          ctx.result(makeJson(reply)).status(HttpStatus.UNAUTHORIZED);
        } catch (JacksonException e) {
          reply.put("message", e.getMessage());
          ctx.result(makeJson(reply)).status(HttpStatus.INTERNAL_SERVER_ERROR);
        } catch (SQLException e) {
          reply.put("message", e.getMessage());
          ctx.result(makeJson(reply)).status(HttpStatus.INTERNAL_SERVER_ERROR);
        }
      });
    }).start(hconf.port());
  }

  private static String makeJson(final Object obj) throws JacksonException {
    ObjectMapper mapper = new ObjectMapper();
    return mapper.writeValueAsString(obj);
  }

  private static Map<String, String> parseJson(final String s) throws JacksonException {
    ObjectMapper mapper = new ObjectMapper();
    return mapper.readValue(s, HashMap.class);
  }

}
