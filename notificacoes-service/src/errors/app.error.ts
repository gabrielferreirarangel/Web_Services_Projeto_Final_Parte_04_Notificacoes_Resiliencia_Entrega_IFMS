export class AppError extends Error {
  public readonly statusCode: number;
  public readonly codigo?: string;

  constructor(message: string, statusCode = 400, codigo?: string) {
    super(message);
    this.statusCode = statusCode;
    this.codigo = codigo;
  }
}
