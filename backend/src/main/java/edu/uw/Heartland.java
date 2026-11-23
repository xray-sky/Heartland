package edu.uw;

import edu.uw.heartland.AuthException;
import edu.uw.heartland.Config;
import edu.uw.heartland.GameplayException;
import edu.uw.heartland.api.ExceptionController;
import edu.uw.heartland.api.GameplayController;
import edu.uw.heartland.api.LeaderboardController;
import edu.uw.heartland.api.LocationController;
import edu.uw.heartland.api.UserController;
import edu.uw.heartland.db.DuplicateRecordException;
import edu.uw.heartland.db.NoRecordException;
import io.javalin.Javalin;
import io.javalin.config.SizeUnit;
import io.javalin.http.HttpStatus;
import io.javalin.http.staticfiles.Location;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.sql.SQLException;
import org.apache.commons.imaging.ImagingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.core.JacksonException;

/**
 * Implements the Heartland API.
 */

public final class Heartland {

  private static final Config cf = new Config();
  private static final String DEFAULT_CONFIGFILE = "./Heartland.conf";
  private static final Logger logger = LoggerFactory.getLogger(Heartland.class);

  // this class is not instantiable
  private Heartland() {}

  /**
   * Global configuration record.
   */

  public static Config config() {
    return cf;
  }

  /**
   * Heartland application entry point.
   */

  public static void main(final String[] args)
      throws FileNotFoundException, IOException, SQLException, ImagingException {

    // We can accept a config filename as a command line argument.
    // If none given, the default is "Heartland.conf" in the current
    // directory. If that isn't found, use the default config.
    //
    // If a config file is given as an argument, and it is not found,
    // throws FileNotFoundException.

    if (args.length < 2) {
      try {
        cf.read(DEFAULT_CONFIGFILE);
      } catch (FileNotFoundException e) {
        // do nothing, we already have the default config
      }
    } else {
      // we want to throw the FileNotFoundException in this case,
      // because the user deliberately chose to use some non-default config.
      // best not silently fail.
      cf.read(args[1]);
    }

    cf.readDeployedEnvironment();
    // start the API

    logger.info("Listening on port {}.", cf.port());
    var app = Javalin.create(config -> {

      // the max size of request body that can be accessed without using an InputStream
      config.http.maxRequestSize = cf.photoMaxSz() * 1024 * 1024;
      // where to write files that exceed the in memory limit
      config.jetty.multipartConfig.cacheDirectory(cf.photoTempDir());
      // the maximum individual file size allowed
      config.jetty.multipartConfig.maxFileSize(cf.photoMaxSz(), SizeUnit.MB);
      // the maximum file size to handle in memory
      config.jetty.multipartConfig.maxInMemoryFileSize(cf.photoMaxSz(), SizeUnit.MB);
      // the maximum size of the entire multipart request
      config.jetty.multipartConfig.maxTotalRequestSize(cf.photoMaxSz() + 1, SizeUnit.MB);

      // Common exception handling

      // Heartland backend exceptions
      config.routes.exception(AuthException.class, ExceptionController::auth);
      config.routes.exception(NoRecordException.class, ExceptionController::notFound);
      config.routes.exception(DuplicateRecordException.class, ExceptionController::dupRecord);
      config.routes.exception(GameplayException.class, ExceptionController::gamePlay);

      // core module exceptions. for now they are all handled the same.
      config.routes.exception(ImagingException.class, ExceptionController::core);
      config.routes.exception(JacksonException.class, ExceptionController::core);
      config.routes.exception(SQLException.class, ExceptionController::core);
      // catch anything else
      config.routes.exception(Exception.class, ExceptionController::core);

      // Heartland API

      // TODO: test that requests rejected for size don't e.g. cause a busted
      //       location insert, probably several potential error cases here for
      //       multiple routes

      config.routes.post("/history", UserController::history);
      config.routes.post("/join", UserController::join);
      config.routes.post("/login", UserController::login);
      config.routes.post("/logout", UserController::logout);
      config.routes.post("/profile", UserController::profile);
      config.routes.post("/password", UserController::password);
      config.routes.post("/username", UserController::username);

      config.routes.post("/abandon", GameplayController::abandon);
      config.routes.post("/begin", GameplayController::begin);
      config.routes.post("/verify", GameplayController::verify);

      config.routes.post("/heart", LocationController::heart);
      config.routes.post("/location", LocationController::location);
      config.routes.post("/nearby", LocationController::nearby);
      config.routes.post("/submit", LocationController::submit);

      config.routes.post("/leaderboard", LeaderboardController::leaderboard);
      config.routes.post("/leaderboards", LeaderboardController::leaderboards);

      // if we are not using S3, enable file serving on /photos
      if (cf.localObjStore()) {
        config.staticFiles.add(staticFiles -> {
          staticFiles.hostedPath = "/photos";       // endpoint
          staticFiles.directory = "photos";         // content directory
          staticFiles.location = Location.EXTERNAL; // in the filesystem
        });
      }

      // garbage - temp - exercise - test

      config.routes.get("/status", ctx -> ctx.result("It works.\n"));
      // config.routes.post("/ptest", LocationController::ptest);

    }).start(cf.port());
  }
}
