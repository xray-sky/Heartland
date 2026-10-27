package edu.uw.heartland;

import edu.uw.heartland.db.ConnectionManager;
import java.io.File;
import java.io.FileNotFoundException;
import java.util.AbstractMap.SimpleEntry;
import java.util.ArrayList;
import java.util.List;
import java.util.Map.Entry;
import java.util.Scanner;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Application configuration data.
 * very.
 */

public final class Config {
  private static final Integer DEFAULT_PORT = 31062;

  private Integer port = DEFAULT_PORT;
  private String awsApiKey = "";
  private String dbUser = "melonkuma";
  private String dbPassword = "";
  private ConnectionManager db;
  private Logger logger;

  /**
   * Use all the default values.
   * amaze.
   */

  public Config() {
    logger = LoggerFactory.getLogger(edu.uw.Heartland.class);
    logger.info("Config: No config file - using default parameters.");
    initLocalServices();
  }

  /**
   * Get the values from a config file.
   * stuff.
   */

  public Config(final String cfile) throws FileNotFoundException {
    logger = LoggerFactory.getLogger(edu.uw.Heartland.class);

    logger.info("Config: Using " + cfile + " for configuration.");
    List<Entry<String, String>> configlist = readConfig(cfile);
    for (Entry<String, String> p : configlist) {
      switch (p.getKey()) {
        case "LISTEN_PORT":
          port = Integer.parseInt(p.getValue());
          logger.debug("Config: overriding listen port: " + port);
          break;
        case "AWS_API_KEY":
          awsApiKey = p.getValue();
          logger.debug("Config: overriding AWS API key: <hidden>");
          break;
        case "DB_USER":
          dbUser = p.getValue();
          logger.debug("Config: overriding database user: " + dbUser);
          break;
        case "DB_PASSWORD":
          dbPassword = p.getValue();
          logger.debug("Config: overriding database password: <hidden>");
          break;
        default:
          logger.debug("Config: ignoring unknown config item: " + p.getKey());
          break;
      }
    }

    if (dbUser.isEmpty() || dbPassword.isEmpty()) {
      initLocalDb();
    }

    if (awsApiKey.isEmpty()) {
      initLocalPhotoStore();
    }

  }

  /**
   * TCP listen port. you know what. eat a banana.
   * things.
   */
  public Integer port() {
    return port;
  }

  /**
   * TCP listen port. you know what. eat a banana.
   * things.
   */
  public Logger log() {
    return logger;
  }

  /**
   * The database. you know what. eat a typewriter.
   * things.
   */
  public ConnectionManager db() {
    return db;
  }

  // allow File exceptions to cause process termination with abnormal
  // status.

  private List<Entry<String, String>> readConfig(final String in)
      throws FileNotFoundException {
    File cfile = new File(in);
    List<Entry<String, String>> config = new ArrayList<>();

    // pretty fragile but should cover us to get things moving.
    Scanner fileScanner = new Scanner(cfile);
    while (fileScanner.hasNextLine()) {
      String line = fileScanner.nextLine().trim();
      if (!line.isEmpty() && !line.startsWith("#")) {
        String[] keyval = line.split("=", 2);
        config.add(new SimpleEntry<>(keyval[0], keyval[1]));
      }
    }

    fileScanner.close();
    return config;
  }

  private void initLocalServices() {
    initLocalDb();
    initLocalPhotoStore();
  }

  private void initLocalDb() {
    logger.debug("Config: using local database.");
    db = new ConnectionManager(this, "org.sqlite.JDBC", "jdbc:sqlite:Heartland.db");
  }

  private void initLocalPhotoStore() {
    logger.debug("Config: using local photo store.");
  }

}
