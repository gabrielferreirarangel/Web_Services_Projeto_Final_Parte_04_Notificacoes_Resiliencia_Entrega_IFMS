import { Router } from "express";
import { notificacoesController } from "../controllers/notificacoes.controller.js";

const router = Router();

router.post("/notificacoes", notificacoesController.criar);
router.get("/notificacoes", notificacoesController.listar);
router.get("/notificacoes/:id", notificacoesController.buscarPorId);

export default router;
