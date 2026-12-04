import { Request, Response, NextFunction } from "express";
import { produtosService } from "../services/produtos.service.js";

// Controller responsável por receber a requisição HTTP e enviar a resposta
export const produtosController = {
  async listar(_req: Request, res: Response, next: NextFunction) {
    try {
      const produtos = await produtosService.listar();
      res.status(200).json(produtos);
    } catch (error) {
      next(error);
    }
  },

  async buscarPorId(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const produto = await produtosService.buscarPorId(id);
      res.status(200).json(produto);
    } catch (error) {
      next(error);
    }
  },

  async criar(req: Request, res: Response, next: NextFunction) {
    try {
      const novoProduto = await produtosService.criar(req.body);
      res.status(201).json(novoProduto);
    } catch (error) {
      next(error);
    }
  },

  async reservar(req: Request, res: Response, next: NextFunction) {
    let clienteCancelou = false;
    res.on("close", () => {
      if (!res.writableEnded) {
        clienteCancelou = true;
      }
    });

    try {
      const id = Number(req.params.id);
      const { quantidade } = req.body || {};
      const resultado = await produtosService.reservar(
        id,
        quantidade,
        req.correlationId || "",
        () => clienteCancelou
      );
      if (clienteCancelou) {
        return;
      }
      res.status(200).json(resultado);
    } catch (error) {
      if (clienteCancelou) {
        return;
      }
      next(error);
    }
  }
};
