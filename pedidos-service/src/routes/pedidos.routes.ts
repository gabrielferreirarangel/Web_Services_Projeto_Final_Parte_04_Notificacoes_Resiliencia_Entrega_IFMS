import { Router } from "express";
import { pedidosController } from "../controllers/pedidos.controller.js";

const router = Router();

// Endpoints da API de Pedidos
router.post("/pedidos", pedidosController.criar);
router.get("/pedidos", pedidosController.listar);
router.get("/pedidos/:id", pedidosController.buscarPorId);

export default router;
