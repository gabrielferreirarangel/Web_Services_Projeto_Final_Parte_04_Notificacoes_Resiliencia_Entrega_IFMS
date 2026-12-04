import { prisma } from "../src/lib/prisma.js";

async function main() {
  console.log("Iniciando seed do catalogo_db...");

  const produtosIniciais = [
    { nome: "Notebook Gamer", preco: 4500.0, estoque: 10 },
    { nome: "Mouse Sem Fio", preco: 80.0, estoque: 5 },
    { nome: "Teclado Mecânico", preco: 220.0, estoque: 2 }
  ];

  for (const item of produtosIniciais) {
    const existe = await prisma.produto.findFirst({
      where: { nome: item.nome }
    });

    if (!existe) {
      await prisma.produto.create({
        data: item
      });
      console.log(`Produto criado: ${item.nome}`);
    } else {
      console.log(`Produto já existente: ${item.nome}`);
    }
  }

  console.log("Seed concluído com sucesso!");
}

main()
  .catch((e) => {
    console.error("Erro ao executar seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
