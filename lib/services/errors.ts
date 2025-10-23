export class ReplicateError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly statusCode?: number
  ) {
    super(message);
    this.name = 'ReplicateError';
  }
}

export class InsufficientCreditsError extends Error {
  constructor(message: string = 'Insufficient credits for this generation') {
    super(message);
    this.name = 'InsufficientCreditsError';
  }
}

export class ModelNotFoundError extends Error {
  constructor(modelId: string) {
    super(`Model not found: ${modelId}`);
    this.name = 'ModelNotFoundError';
  }
}

export class InvalidInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidInputError';
  }
}

export class RateLimitError extends Error {
  constructor(message: string = 'Rate limit exceeded') {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class DatabaseError extends Error {
  constructor(message: string, public readonly originalError?: Error) {
    super(message);
    this.name = 'DatabaseError';
  }
}

export class ValidationError extends Error {
  constructor(message: string, public readonly field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Error handler utility
export const handleServiceError = (error: unknown): { message: string; code?: string; statusCode?: number } => {
  if (error instanceof ReplicateError) {
    return {
      message: error.message,
      code: error.code,
      statusCode: error.statusCode,
    };
  }

  if (error instanceof InsufficientCreditsError) {
    return {
      message: error.message,
      code: 'INSUFFICIENT_CREDITS',
      statusCode: 402,
    };
  }

  if (error instanceof ModelNotFoundError) {
    return {
      message: error.message,
      code: 'MODEL_NOT_FOUND',
      statusCode: 404,
    };
  }

  if (error instanceof InvalidInputError) {
    return {
      message: error.message,
      code: 'INVALID_INPUT',
      statusCode: 400,
    };
  }

  if (error instanceof RateLimitError) {
    return {
      message: error.message,
      code: 'RATE_LIMIT_EXCEEDED',
      statusCode: 429,
    };
  }

  if (error instanceof ValidationError) {
    return {
      message: error.message,
      code: 'VALIDATION_ERROR',
      statusCode: 400,
    };
  }

  if (error instanceof DatabaseError) {
    return {
      message: 'Database operation failed',
      code: 'DATABASE_ERROR',
      statusCode: 500,
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message,
      code: 'INTERNAL_ERROR',
      statusCode: 500,
    };
  }

  return {
    message: 'An unexpected error occurred',
    code: 'UNKNOWN_ERROR',
    statusCode: 500,
  };
};