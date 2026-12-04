import { Request, Response, NextFunction } from "express";
import { notificacoesService } from "../services/notificacoes.service.js";

export const notificacoesController = {
  async criar(req: Request, res: Response, next: NextFunction) {
    try {
      const notificacao = await notificacoesService.criar(req.body, req.correlationId || "");
      res.status(201).json(notificacao);
    } catch (error) {
      next(error);
    }
  },

  async listar(_req: Request, res: Response, next: NextFunction) {
    try {
      const lista = await notificacoesService.listar();
      res.status(200).json(lista);
    } catch (error) {
      next(error);
    }
  },

  async buscarPorId(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const notificacao = await notificacoesService.buscarPorId(id);
      res.status(200).json(notificacao);
    } catch (error) {
      next(error);
    }
  }
};
