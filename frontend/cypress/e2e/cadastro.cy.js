// Cadastro SEM e-mail de verdade: a API é simulada, então dá para testar o
// formulário e as mensagens sem depender da confirmação por e-mail.
describe("Cadastro", () => {
  const preencherBasico = ({
    senha = "segredo1",
    confirmar = "segredo1",
  } = {}) => {
    cy.get('input[name="nome"]').type("Maria Teste");
    cy.get('input[name="email"]').type("maria@teste.com");
    cy.get('input[name="senha"]').type(senha);
    cy.get('input[name="confirmar"]').type(confirmar);
  };

  const enviar = () => cy.contains("button", "FINALIZAR CADASTRO").click();

  beforeEach(() => {
    cy.apiBase();
    cy.intercept("POST", "**/api/register", {
      statusCode: 201,
      body: {
        message: "Cadastro realizado.",
        user: { id: 5, nome: "Maria Teste" },
      },
    }).as("registrar");
    cy.visit("/cadastro");
  });

  it("começa como usuário comum, sem campos de CRP e CPF", () => {
    cy.get('select[name="tipo"]').should("have.value", "usuario");
    cy.get('select[name="crp_regiao"]').should("not.exist");
    cy.get('input[name="crp"]').should("not.exist");
    cy.get('input[name="cpf"]').should("not.exist");
  });

  it("escolher Psicólogo mostra região, CRP e CPF; voltar para Usuário esconde", () => {
    cy.get('select[name="tipo"]').select("psicologo");

    cy.get('select[name="crp_regiao"]').should("be.visible");
    cy.get('input[name="crp"]').should("be.visible");
    cy.get('input[name="cpf"]').should("be.visible");

    cy.get('select[name="tipo"]').select("usuario");
    cy.get('input[name="cpf"]').should("not.exist");
  });

  it("a senha exige pelo menos 6 caracteres", () => {
    cy.get('input[name="senha"]').should("have.attr", "minlength", "6");
  });

  it("recusa senhas diferentes sem chamar a API", () => {
    preencherBasico({ confirmar: "diferente1" });

    enviar();

    cy.contains("As senhas não coincidem").should("be.visible");
    cy.get("@registrar.all").should("have.length", 0);
  });

  it("não envia o formulário vazio e mostra o que está faltando em cada campo", () => {
    enviar();

    cy.get("@registrar.all").should("have.length", 0);
    cy.url().should("include", "/cadastro");

    cy.get("#cadastro-nome-erro").should("contain", "Informe seu nome");
    cy.get("#cadastro-email-erro").should("contain", "Informe seu e-mail");
    cy.get("#cadastro-senha-erro").should("contain", "Informe uma senha");
    cy.get("#cadastro-confirmar-erro").should("contain", "Confirme a senha");

    // O foco vai para o primeiro campo com problema
    cy.get('input[name="nome"]')
      .should("have.attr", "aria-invalid", "true")
      .and("be.focused");
  });

  it("o erro de um campo some quando a pessoa começa a corrigi-lo", () => {
    enviar();
    cy.get("#cadastro-nome-erro").should("be.visible");

    cy.get('input[name="nome"]').type("Maria");

    cy.get("#cadastro-nome-erro").should("not.exist");
    cy.get('input[name="nome"]').should("not.have.attr", "aria-invalid");
  });

  it("recusa e-mail com formato inválido sem chamar a API", () => {
    preencherBasico();
    cy.get('input[name="email"]').clear().type("maria@");

    enviar();

    cy.get("#cadastro-email-erro").should("contain", "e-mail válido");
    cy.get("@registrar.all").should("have.length", 0);
  });

  it("usuário comum: cadastra e avisa para confirmar o e-mail", () => {
    preencherBasico();

    enviar();

    cy.wait("@registrar")
      .its("request.headers.content-type")
      .should("include", "multipart/form-data");
    cy.contains("Enviamos um e-mail de confirmação").should("be.visible");
  });

  it("psicólogo: a região do CRP é obrigatória", () => {
    preencherBasico();
    cy.get('select[name="tipo"]').select("psicologo");
    cy.get('input[name="crp"]').type("12345");
    cy.get('input[name="cpf"]').type("52998224725");

    enviar();

    cy.get("@registrar.all").should("have.length", 0);
    cy.get('select[name="crp_regiao"]').then(($el) => {
      expect($el[0].checkValidity()).to.equal(false);
    });
  });

  it("psicólogo: recusa CPF inválido sem chamar a API", () => {
    preencherBasico();
    cy.get('select[name="tipo"]').select("psicologo");
    cy.get('select[name="crp_regiao"]').select(7);
    cy.get('input[name="crp"]').type("12345");
    cy.get('input[name="cpf"]').type("11111111111");

    enviar();

    cy.contains("CPF inválido").should("be.visible");
    cy.get("@registrar.all").should("have.length", 0);
  });

  it("psicólogo com dados válidos: cadastra e avisa para confirmar o e-mail", () => {
    preencherBasico();
    cy.get('select[name="tipo"]').select("psicologo");
    cy.get('select[name="crp_regiao"]').select(7);
    cy.get('input[name="crp"]').type("12345");
    cy.get('input[name="cpf"]').type("52998224725");

    enviar();

    cy.wait("@registrar");
    cy.contains("Enviamos um e-mail de confirmação").should("be.visible");
  });

  it("mostra a mensagem geral do servidor quando o erro não indica um campo", () => {
    cy.intercept("POST", "**/api/register", {
      statusCode: 422,
      body: { message: "O e-mail já está em uso." },
    }).as("recusado");
    preencherBasico();

    enviar();

    cy.wait("@recusado");
    cy.contains("O e-mail já está em uso.").should("be.visible");
  });

  it("e-mail já cadastrado: o aviso aparece embaixo do campo de e-mail", () => {
    cy.intercept("POST", "**/api/register", {
      statusCode: 422,
      body: {
        message:
          "Este e-mail já está cadastrado. Faça login ou recupere sua senha.",
        errors: {
          email: [
            "Este e-mail já está cadastrado. Faça login ou recupere sua senha.",
          ],
        },
      },
    }).as("duplicado");
    preencherBasico();

    enviar();

    cy.wait("@duplicado");
    cy.get("#cadastro-email-erro").should("contain", "já está cadastrado");
    cy.get('input[name="email"]')
      .should("have.attr", "aria-invalid", "true")
      .and("be.focused");
    // Erro de campo não abre o modal
    cy.contains("Não foi possível cadastrar").should("not.exist");
  });

  it("mostra juntos os erros de vários campos devolvidos pelo servidor", () => {
    cy.intercept("POST", "**/api/register", {
      statusCode: 422,
      body: {
        message: "Este CRP já está cadastrado nesta região. (and 1 more error)",
        errors: {
          crp: ["Este CRP já está cadastrado nesta região."],
          cpf: ["CPF inválido. Confira os 11 dígitos."],
        },
      },
    }).as("varios");
    preencherBasico();
    cy.get('select[name="tipo"]').select("psicologo");
    cy.get('select[name="crp_regiao"]').select(7);
    cy.get('input[name="crp"]').type("12345");
    cy.get('input[name="cpf"]').type("52998224725");

    enviar();

    cy.wait("@varios");
    cy.get("#cadastro-crp-erro").should("contain", "CRP já está cadastrado");
    cy.get("#cadastro-cpf-erro").should("contain", "CPF inválido");
    cy.get('input[name="crp"]').should("be.focused");
  });

  it("sem conexão com o servidor: avisa em um modal", () => {
    cy.intercept("POST", "**/api/register", { forceNetworkError: true }).as(
      "semRede",
    );
    preencherBasico();

    enviar();

    cy.wait("@semRede");
    cy.contains("Não foi possível conectar ao servidor").should("be.visible");
  });
});
