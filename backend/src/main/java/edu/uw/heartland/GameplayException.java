package edu.uw.heartland;

/**
 * Heartland gameplay exception class.
 */

public class GameplayException extends Exception {

  /**
   * Game state violation. Throw when some request is made
   * which violates game state (e.g. trying to search for a location
   * already found, abandoning an already abandoned search, etc.)
   *
   * @param errorMessage Explanatory message.
   */

  public GameplayException(String errorMessage) {
    super(errorMessage);
  }

  /**
   * Game state violation. Throw when some request is made
   * which violates game state (e.g. trying to search for a location
   * already found, abandoning an already abandoned search, etc.)
   *
   * @param errorMessage Explanatory message.
   * @param err Upstream exception state.
   */

  public GameplayException(String errorMessage, Throwable err) {
    super(errorMessage, err);
  }

}