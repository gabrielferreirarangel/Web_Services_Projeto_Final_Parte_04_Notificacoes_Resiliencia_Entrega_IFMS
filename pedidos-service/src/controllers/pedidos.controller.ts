import { Request, Response, NextFunction } from "express";
import { pedidosService } from "../services/pedidos.service.js";

// Controller HTTP para o serviço de pedidos
export const pedidosController = {
  async criar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const pedido = await pedidosService.criarPedido(req.body, req.correlationId || "");
      res.status(201).json(pedido);
    } catch (error) {
      next(error);
    }
  },

  async listar(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const lista = await pedidosService.listar();
      res.status(200).json(lista);
    } catch (error) {
      next(error);
    }
  },

  async buscarPorId(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Number(req.params.id);
      const pedido = await pedidosService.buscarPorId(id);
      res.status(200).json(pedido);
    } catch (error) {
      next(error);
    }
  }
};
