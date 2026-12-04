import { Router } from "express";
import { produtosController } from "../controllers/produtos.controller.js";

const router = Router();

// Endpoints da API de Catálogo
router.get("/produtos", produtosController.listar);
router.get("/produtos/:id", produtosController.buscarPorId);
router.post("/produtos", produtosController.criar);
router.post("/produtos/:id/reservas", produtosController.reservar);

export default router;
