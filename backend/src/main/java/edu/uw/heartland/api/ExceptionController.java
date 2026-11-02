package edu.uw.heartland.api;

import edu.uw.heartland.api.JsonUtil;
import io.javalin.Javalin;
import io.javalin.http.Context;
import io.javalin.http.HttpStatus;
import java.util.HashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Container class for API routes - Exception handlers.
 */

public final class ExceptionController {
  private static final Logger logger = LoggerFactory.getLogger(ExceptionController.class);

  // this class is not instantiable
  private ExceptionController() {}

  /**
   * AuthException handler.
   *
   * @param cause associated Exception object
   * @param ctx associated Context object
   */

  public static void auth(Throwable cause, Context ctx) {
    applicationError(cause, ctx, HttpStatus.UNAUTHORIZED);
  }

  /**
   * DuplicateRecordException handler.
   *
   * @param cause associated Exception object
   * @param ctx associated Context object
   */

  public static void dupRecord(Throwable cause, Context ctx) {
    applicationError(cause, ctx, HttpStatus.CONFLICT);
  }

  /**
   * NoRecordException handler.
   *
   * @param cause associated Exception object
   * @param ctx associated Context object
   */

  public static void notFound(Throwable cause, Context ctx) {
    applicationError(cause, ctx, HttpStatus.NOT_FOUND);
  }

  /**
   * GameplayException handler.
   *
   * @param cause associated Exception object
   * @param ctx associated Context object
   */

  public static void gamePlay(Throwable cause, Context ctx) {
    applicationError(cause, ctx, HttpStatus.IM_A_TEAPOT);
  }

  /**
   * General exceptions handler.
   *
   * @param cause associated Exception object
   * @param ctx associated Context object
   */

  public static void core(Throwable cause, Context ctx) {
    coreError(cause, ctx, HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // helper methods

  // application specific error conditions
  private static void applicationError(Throwable e, Context ctx, HttpStatus code) {
    Map<String, Object> reply = new HashMap<>();
    reply.put("message", e.getMessage());
    logger.info(e.getMessage());
    ctx.result(JsonUtil.makeJson(reply)).status(code);
  }

  // more general core module error conditions (e.g. errors from SQL, File, etc.)
  private static void coreError(Throwable e, Context ctx, HttpStatus code) {
    Map<String, Object> reply = new HashMap<>();
    reply.put("message", e.getMessage());
    logger.error("{}", e);
    ctx.result(JsonUtil.makeJson(reply)).status(code);
  }

}
