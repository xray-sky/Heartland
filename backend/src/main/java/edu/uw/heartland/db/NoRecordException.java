package edu.uw.heartland.db;

/**
 * Heartland database no such record exception class.
 */

public class NoRecordException extends Exception {

  /**
   * No such record exception. Throw this when a Heartland
   * operation must fail due to the non-existence of some record,
   * e.g. when a client attempts to use an invalid session id.
   *
   * @param errorMessage Explanatory message.
   */

  public NoRecordException(String errorMessage) {
    super(errorMessage);
  }

  /**
   * No such record exception. Throw this when a Heartland
   * operation must fail due to the non-existence of some record,
   * e.g. when a client attempts to use an invalid session id.
   *
   * @param errorMessage Explanatory message.
   * @param err Upstream exception state.
   */

  public NoRecordException(String errorMessage, Throwable err) {
    super(errorMessage, err);
  }

}