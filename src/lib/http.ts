import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/modules/identity/policy";
import { RateLimitError } from "@/modules/identity/service";

export class ConflictError extends Error {
  public readonly statusCode = 409;
  public readonly code: string;

  constructor(message: string, code = "CONFLICT") {
    super(message);
    this.name = "ConflictError";
    this.code = code;
  }
}

/**
 * Converts domain and validation errors into standardized JSON API responses
 * without leaking internal stack traces, database errors, or raw PII.
 */
export function handleApiError(error: unknown) {
  if (error instanceof ConflictError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      },
      { status: 409 }
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request payload.",
          details: error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  if (error instanceof AuthError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof RateLimitError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: error.message,
        },
      },
      {
        status: 429,
        headers: { "Retry-After": String(error.retryAfterSeconds) },
      }
    );
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  ) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "DUPLICATE_RECORD",
          message: "A record with this identifier already exists.",
        },
      },
      { status: 409 }
    );
  }

  console.error("[API_ERROR]", error instanceof Error ? error.message : "Unknown error");
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred.",
      },
    },
    { status: 500 }
  );
}
