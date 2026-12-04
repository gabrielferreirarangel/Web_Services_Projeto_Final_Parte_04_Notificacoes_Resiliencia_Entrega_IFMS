import { produtosRepository } from "../repositories/produtos.repository.js";
import { AppError } from "../errors/app.error.js";
import { CriarProdutoInput, ReservaResponse } from "../types.js";

// Service contendo as regras de negócio do Catálogo
export const produtosService = {
  // Lista todos os produtos convertendo o Decimal do Prisma para Number
  async listar() {
    const produtos = await produtosRepository.listar();
    return produtos.map((p) => ({
      id: p.id,
      nome: p.nome,
      preco: Number(p.preco),
      estoque: p.estoque,
      criadoEm: p.criadoEm
    }));
  },

  // Busca produto por ID e valida se existe
  async buscarPorId(id: number) {
    if (typeof id !== "number" || isNaN(id) || id <= 0) {
      throw new AppError("ID do produto é inválido", 400, "DADOS_INVALIDOS");
    }

    const produto = await produtosRepository.buscarPorId(id);
    if (!produto) {
      throw new AppError("Produto não encontrado", 404, "PRODUTO_NAO_ENCONTRADO");
    }

    return {
      id: produto.id,
      nome: produto.nome,
      preco: Number(produto.preco),
      estoque: produto.estoque,
      criadoEm: produto.criadoEm
    };
  },

  // Cria um novo produto validando os dados recebidos
  async criar(dados: CriarProdutoInput) {
    const { nome, preco, estoque } = dados || {};

    if (
      typeof nome !== "string" ||
      !nome.trim() ||
      typeof preco !== "number" ||
      !Number.isFinite(preco) ||
      preco <= 0 ||
      typeof estoque !== "number" ||
      !Number.isInteger(estoque) ||
      estoque < 0
    ) {
      throw new AppError("Dados do produto são inválidos", 400, "DADOS_INVALIDOS");
    }

    const novoProduto = await produtosRepository.criar({
      nome: nome.trim(),
      preco,
      estoque
    });

    return {
      id: novoProduto.id,
      nome: novoProduto.nome,
      preco: Number(novoProduto.preco),
      estoque: novoProduto.estoque,
      criadoEm: novoProduto.criadoEm
    };
  },

  // Reserva de estoque persistente (Fluxo obrigatório da Seção 7)
  async reservar(
    id: number,
    quantidade: number,
    correlationId = "",
    clienteDesconectou?: () => boolean
  ): Promise<ReservaResponse> {
    const atrasoMs = Number(process.env.SIMULAR_ATRASO_MS || 0);
    if (atrasoMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, atrasoMs));
      if (clienteDesconectou?.()) {
        console.log(
          JSON.stringify({
            service: "catalogo",
            correlationId,
            action: "reservar_estoque",
            produtoId: id,
            quantidade,
            status: "cancelado_timeout"
          })
        );
        throw new AppError("Requisição cancelada pelo cliente", 408, "TIMEOUT_CLIENTE");
      }
    }

    // 1. Validar se a quantidade é positiva e inteira
    if (typeof quantidade !== "number" || !Number.isInteger(quantidade) || quantidade <= 0) {
      console.log(
        JSON.stringify({
          service: "catalogo",
          correlationId,
          action: "reservar_estoque",
          produtoId: id,
          quantidade,
          status: "erro",
          motivo: "Dados inválidos"
        })
      );
      throw new AppError("Dados inválidos", 400, "DADOS_INVALIDOS");
    }

    // 2. Buscar o produto no banco de dados
    const produto = await produtosRepository.buscarPorId(id);
    if (!produto) {
      console.log(
        JSON.stringify({
          service: "catalogo",
          correlationId,
          action: "reservar_estoque",
          produtoId: id,
          quantidade,
          status: "erro",
          motivo: "Produto não encontrado"
        })
      );
      throw new AppError("Produto não encontrado", 404, "PRODUTO_NAO_ENCONTRADO");
    }

    // 3. Comparar estoque disponível com a quantidade solicitada
    if (produto.estoque < quantidade) {
      console.log(
        JSON.stringify({
          service: "catalogo",
          correlationId,
          action: "reservar_estoque",
          produtoId: id,
          quantidade,
          status: "erro",
          motivo: "Estoque insuficiente"
        })
      );
      throw new AppError("Estoque insuficiente", 409, "ESTOQUE_INSUFICIENTE");
    }

    // 4. Atualizar o estoque persistido no banco de dados
    const atualizado = await produtosRepository.decrementarEstoque(id, quantidade);

    console.log(
      JSON.stringify({
        service: "catalogo",
        correlationId,
        action: "reservar_estoque",
        produtoId: id,
        quantidade,
        status: "sucesso"
      })
    );

    // 5. Devolver o contrato REST da Parte 2
    return {
      produtoId: atualizado.id,
      reservado: quantidade,
      precoUnitario: Number(atualizado.preco),
      estoqueRestante: atualizado.estoque
    };
  }
};
