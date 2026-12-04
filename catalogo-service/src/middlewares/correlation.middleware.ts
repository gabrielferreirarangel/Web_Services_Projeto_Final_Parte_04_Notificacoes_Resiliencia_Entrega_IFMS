import { randomUUID } from "node:crypto";
import { Request, Response, NextFunction } from "express";

export function correlationMiddleware(req: Request, res: Response, next: NextFunction) {
  const recebido = req.headers["x-correlation-id"];
  const correlationId =
    typeof recebido === "string" && recebido.trim() !== ""
      ? recebido.trim()
      : randomUUID();

  req.correlationId = correlationId;
  res.setHeader("x-correlation-id", correlationId);
  next();
}
