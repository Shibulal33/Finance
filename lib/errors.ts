export class AppError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(
    message: string,
    status = 400,
    code = "BAD_REQUEST",
    fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function fieldError(field: string, message: string, code = "VALIDATION"): AppError {
  return new AppError(message, 400, code, { [field]: message });
}
