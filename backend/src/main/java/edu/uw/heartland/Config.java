/*
 * TODO/REVIEW
 *
 *  TODO: sqlite needs foreign key constraints enabled _at every connection_??
 *          https://stackoverflow.com/questions/9774923/how-do-you-enforce-foreign-key-constraints-in-sqlite-through-java
 */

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
  private static final Logger logger = LoggerFactory.getLogger(Config.class);
  private static final Integer DEFAULT_PORT = 31062;
  private static final String DEFAULT_DBFILE = "Heartland.db";
  private Integer port = DEFAULT_PORT;
  private String awsApiKey = "";
  private String awsRdsUri = "";
  private String awsS3Bucket = "";
  private String dbUser = "melonkuma";
  private String dbPassword = "";
  private String dbUri = "jdbc:sqlite:" + DEFAULT_DBFILE;

  /**
   * Use all the default values.
   * amaze.
   */

  public Config() {
    logger.info("No config file - using default parameters.");
    initLocalDb();
    initLocalPhotoStore();
  }

  /**
   * Get the values from a config file.
   * stuff.
   */

  public Config(final String cfile) throws FileNotFoundException {

    // parse the config file
    logger.info("Using {} for configuration.", cfile);
    List<Entry<String, String>> configlist = readConfig(cfile);
    for (Entry<String, String> p : configlist) {
      switch (p.getKey()) {
        case "LISTEN_PORT":
          port = Integer.parseInt(p.getValue());
          logger.debug("overriding listen port: {}", port);
          break;
        case "AWS_API_KEY":
          awsApiKey = p.getValue();
          logger.debug("using AWS API key: <hidden>");
          break;
        case "AWS_RDS_URI":
          awsRdsUri = p.getValue();
          logger.debug("using AWS RDS URI: {}", awsRdsUri);
          break;
        case "AWS_S3_BUCKET":
          awsS3Bucket = p.getValue();
          logger.debug("using AWS S3 Bucket: {}", awsS3Bucket);
          break;
        case "DB_USER":
          dbUser = p.getValue();
          logger.debug("overriding database user: {}", dbUser);
          break;
        case "DB_PASSWORD":
          dbPassword = p.getValue();
          logger.debug("overriding database password: <hidden>");
          break;
        default:
          logger.debug("ignoring unknown config item: {}", p.getKey());
          break;
      }
    }

    if (awsRdsUri.isEmpty()) {
      initLocalDb();
    } else {
      initRemoteDb();
    }

    if (awsS3Bucket.isEmpty()) {
      initLocalPhotoStore();
    } else {
      initRemotePhotoStore();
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
   * The database. you know what. eat a typewriter.
   * things.
   */

  public ConnectionManager db() {
    return new ConnectionManager(dbUri);
  }

  public void setDbUri(final String uri) {
    dbUri = uri;
  }

  // allow File exceptions to cause process termination with abnormal
  // status.

  private List<Entry<String, String>> readConfig(final String in)
      throws FileNotFoundException {
    File cfile = new File(in);
    List<Entry<String, String>> config = new ArrayList<>();

    // pretty fragile but should cover us to get things moving.
    // reads KEY=VALUE pairs from cfile; ignores comment lines (starting '#')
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

  private void initLocalDb() {
    logger.debug("using local database.");
  }

  private void initLocalPhotoStore() {
    logger.debug("using local photo store.");
  }

  private void initRemoteDb() {
    dbUri = "jdbc:postgresql:" + awsRdsUri;
  }

  private void initRemotePhotoStore() {
    // TODO:
  }

}
