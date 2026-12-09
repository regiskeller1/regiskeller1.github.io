// =========================================================
// Demo 1: bot de atendimento da "Fibra Ipê" (provedor fictício)
// Mostra a conversa, o mapa do fluxo e um log do que acontece por trás.
// O greeting pergunta o assunto direto e o log compara duas leituras da
// mesma mensagem: um NLP clássico (frases treinadas) e um classificador com
// poucos exemplos e contexto, como o Jev que eu propus. As duas são regras no
// navegador que imitam o que encontrei em mensagem real.
// =========================================================
(function () {
    const conversa = document.getElementById("chat-conversa");
    const sugestoes = document.getElementById("chat-sugestoes");
    const form = document.getElementById("chat-form");
    const input = document.getElementById("chat-input");
    const status = document.getElementById("chat-status");
    const log = document.getElementById("log");
    const mapa = document.getElementById("mapa");

    // ---------- mapa do fluxo ----------
    // Colunas por momento da conversa, como os blocos ficam no Builder.
    const LARGURA = 92;
    const ALTURA = 30;
    const COLUNAS = [8, 118, 228, 338, 448, 558];

    const NOS = {
        inicio:      { rotulo: "Greeting",      col: 0, y: 95 },
        entender:    { rotulo: "Intenção (IA)", col: 1, y: 95 },
        naoEntendi:  { rotulo: "Não entendi",   col: 1, y: 255 },
        pedirCpf:    { rotulo: "Pedir CPF",     col: 2, y: 35 },
        pedirCep:    { rotulo: "Pedir CEP",     col: 2, y: 135 },
        transbordo:  { rotulo: "Transbordo",    col: 2, y: 255 },
        apiContrato: { rotulo: "API contratos", col: 3, y: 35 },
        viabilidade: { rotulo: "Viabilidade",   col: 3, y: 135 },
        filas:       { rotulo: "Filas online",  col: 3, y: 255 },
        fatura:      { rotulo: "Fatura e Pix",  col: 4, y: 15 },
        diagnostico: { rotulo: "Diagnóstico",   col: 4, y: 75 },
        agendarOs:   { rotulo: "Agendar OS",    col: 4, y: 135 },
        maisAlgo:    { rotulo: "Algo mais?",    col: 5, y: 95 },
        avaliacao:   { rotulo: "Avaliação",     col: 5, y: 175 },
        fim:         { rotulo: "Fim",           col: 5, y: 255 }
    };

    const ARESTAS = [
        ["inicio", "entender"], ["inicio", "pedirCpf"], ["inicio", "transbordo"],
        ["entender", "naoEntendi"], ["entender", "pedirCpf"], ["entender", "transbordo"],
        ["naoEntendi", "inicio"], ["naoEntendi", "transbordo"],
        ["pedirCpf", "apiContrato"], ["apiContrato", "fatura"], ["apiContrato", "diagnostico"],
        ["apiContrato", "pedirCep"], ["pedirCep", "viabilidade"], ["viabilidade", "agendarOs"],
        ["diagnostico", "transbordo"], ["transbordo", "filas"], ["filas", "fim"],
        ["fatura", "maisAlgo"], ["diagnostico", "maisAlgo"], ["agendarOs", "maisAlgo"],
        ["maisAlgo", "inicio"], ["maisAlgo", "avaliacao"], ["avaliacao", "fim"]
    ];

    const NOMES_COLUNAS = ["entrada", "intenção", "identificar", "sistema", "resposta", "fechamento"];
    const SVG = "http://www.w3.org/2000/svg";

    function desenharMapa() {
        mapa.innerHTML = "";

        NOMES_COLUNAS.forEach(function (nome, i) {
            const t = document.createElementNS(SVG, "text");
            t.setAttribute("class", "coluna");
            t.setAttribute("x", COLUNAS[i] + LARGURA / 2);
            t.setAttribute("y", 320);
            t.setAttribute("text-anchor", "middle");
            t.textContent = nome;
            mapa.appendChild(t);
        });

        ARESTAS.forEach(function (par) {
            const caminho = document.createElementNS(SVG, "path");
            caminho.setAttribute("class", "aresta");
            caminho.setAttribute("d", tracado(NOS[par[0]], NOS[par[1]]));
            caminho.dataset.aresta = par[0] + ">" + par[1];
            mapa.appendChild(caminho);
        });

        Object.keys(NOS).forEach(function (id) {
            const no = NOS[id];
            const g = document.createElementNS(SVG, "g");
            g.setAttribute("class", "no" + (id === "entender" ? " no-ia" : ""));
            g.dataset.no = id;

            const r = document.createElementNS(SVG, "rect");
            r.setAttribute("x", COLUNAS[no.col]);
            r.setAttribute("y", no.y);
            r.setAttribute("width", LARGURA);
            r.setAttribute("height", ALTURA);
            r.setAttribute("rx", 7);

            const t = document.createElementNS(SVG, "text");
            t.setAttribute("x", COLUNAS[no.col] + LARGURA / 2);
            t.setAttribute("y", no.y + ALTURA / 2 + 4);
            t.setAttribute("text-anchor", "middle");
            t.textContent = no.rotulo;

            g.appendChild(r);
            g.appendChild(t);
            mapa.appendChild(g);
        });
    }

    function tracado(de, para) {
        const x1 = COLUNAS[de.col];
        const x2 = COLUNAS[para.col];

        // mesma coluna: desce reto, ou volta por um laço à esquerda
        if (de.col === para.col) {
            const cx = x1 + LARGURA / 2;
            if (para.y > de.y) {
                return "M" + cx + "," + (de.y + ALTURA) + " L" + cx + "," + para.y;
            }
            return "M" + x1 + "," + (de.y + ALTURA / 2) +
                " C" + (x1 - 30) + "," + (de.y + ALTURA / 2) + " " + (x1 - 30) + "," + (para.y + ALTURA / 2) +
                " " + x1 + "," + (para.y + ALTURA / 2);
        }

        // voltando para uma coluna anterior: passa por cima
        if (para.col < de.col) {
            const sx = x1 + LARGURA / 2;
            const tx = x2 + LARGURA / 2;
            return "M" + sx + "," + de.y + " C" + sx + ",-12 " + tx + ",-12 " + tx + "," + para.y;
        }

        // seguindo em frente
        const sy = de.y + ALTURA / 2;
        const ty = para.y + ALTURA / 2;
        const meio = (x1 + LARGURA + x2) / 2;
        return "M" + (x1 + LARGURA) + "," + sy + " C" + meio + "," + sy + " " + meio + "," + ty + " " + x2 + "," + ty;
    }

    // ---------- estado da conversa ----------
    let estado = {};

    function estadoInicial() {
        return {
            atual: null,
            etapa: "menu",
            assunto: null,
            tentativasCpf: 0,
            tentativasCep: 0,
            naoEntendi: 0,
            inputs: 0,
            ocupado: false
        };
    }

    function irPara(id) {
        const anterior = estado.atual;
        estado.atual = id;

        if (anterior) {
            const aresta = mapa.querySelector('[data-aresta="' + anterior + ">" + id + '"]');
            if (aresta) aresta.classList.add("visitada");
        }

        mapa.querySelectorAll(".no").forEach(function (g) {
            g.classList.remove("atual");
        });
        const no = mapa.querySelector('[data-no="' + id + '"]');
        no.classList.add("atual", "visitado");

        registrar("bloco", NOS[id].rotulo);
    }

    // ---------- log ----------
    function registrar(tipo, texto, classe) {
        const linha = document.createElement("div");
        linha.className = "log-linha " + (classe || "");

        const t = document.createElement("span");
        t.className = "log-tipo";
        t.textContent = tipo;

        const x = document.createElement("span");
        x.className = "log-texto";
        x.textContent = typeof texto === "string" ? texto : JSON.stringify(texto);

        linha.appendChild(t);
        linha.appendChild(x);
        log.appendChild(linha);
        log.scrollTop = log.scrollHeight;
    }

    // ---------- mensagens ----------
    function formatar(texto) {
        const seguro = texto
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
        return seguro.replace(/\*([^*]+)\*/g, "<strong>$1</strong>");
    }

    function hora() {
        const d = new Date();
        return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    }

    function adicionarMensagem(texto, quem) {
        const div = document.createElement("div");
        div.className = "msg msg-" + quem;
        div.innerHTML = formatar(texto) + (quem === "sistema" ? "" : "<small>" + hora() + "</small>");
        conversa.appendChild(div);
        conversa.scrollTop = conversa.scrollHeight;
    }

    function esperar(ms) {
        return new Promise(function (resolver) { setTimeout(resolver, ms); });
    }

    async function bot(texto, pausa) {
        const digitando = document.createElement("div");
        digitando.className = "msg msg-bot msg-digitando";
        digitando.innerHTML = "<i></i><i></i><i></i>";
        conversa.appendChild(digitando);
        conversa.scrollTop = conversa.scrollHeight;
        status.textContent = "digitando...";

        await esperar(pausa || Math.min(450 + texto.length * 9, 1300));

        digitando.remove();
        status.textContent = "online";
        adicionarMensagem(texto, "bot");
    }

    function desativarBotoes() {
        conversa.querySelectorAll(".msg-botoes button").forEach(function (b) {
            b.disabled = true;
        });
    }

    function botoes(lista) {
        const grupo = document.createElement("div");
        grupo.className = "msg-botoes";

        lista.forEach(function (item) {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = item.titulo;
            b.addEventListener("click", function () {
                if (estado.ocupado) return;
                estado.viaTexto = false;
                desativarBotoes();
                adicionarMensagem(item.titulo, "eu");
                contarInput();
                registrar("escolha", item.id);
                executar(item.acao);
            });
            grupo.appendChild(b);
        });

        conversa.appendChild(grupo);
        conversa.scrollTop = conversa.scrollHeight;
    }

    function sugerir(lista) {
        sugestoes.innerHTML = "";
        lista.forEach(function (item) {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = item.titulo;
            b.addEventListener("click", function () {
                if (estado.ocupado) return;
                enviarTexto(typeof item.texto === "function" ? item.texto() : item.texto);
            });
            sugestoes.appendChild(b);
        });
    }

    // Roda um passo do bot sem deixar o usuário atropelar.
    async function executar(passo) {
        estado.ocupado = true;
        input.disabled = true;
        try {
            await passo();
        } catch (erro) {
            registrar("erro", String(erro), "erro");
        } finally {
            estado.ocupado = false;
            input.disabled = false;
            // devolve o foco só para quem está digitando, não para quem clicou num botão
            if (estado.viaTexto && window.matchMedia("(pointer: fine)").matches) input.focus({ preventScroll: true });
        }
    }

    // quantas mensagens a pessoa precisou mandar até resolver
    function contarInput() {
        estado.inputs++;
    }

    // ---------- CPF ----------
    function cpfValido(cpf) {
        if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
        return digitoCpf(cpf.slice(0, 9)) === Number(cpf[9]) &&
            digitoCpf(cpf.slice(0, 10)) === Number(cpf[10]);
    }

    function digitoCpf(base) {
        let soma = 0;
        for (let i = 0; i < base.length; i++) {
            soma += Number(base[i]) * (base.length + 1 - i);
        }
        const resto = (soma * 10) % 11;
        return resto === 10 ? 0 : resto;
    }

    function gerarCpf() {
        let base = "";
        for (let i = 0; i < 9; i++) base += Math.floor(Math.random() * 10);
        base += digitoCpf(base);
        base += digitoCpf(base);
        return base.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    }

    function mascararCpf(cpf) {
        return "***." + cpf.slice(3, 6) + "." + cpf.slice(6, 9) + "-**";
    }

    function gerarCep() {
        return "140" + (10 + Math.floor(Math.random() * 80)) + "-" + String(Math.floor(Math.random() * 900) + 100);
    }

    // ---------- datas ----------
    function data(dias) {
        const d = new Date();
        d.setDate(d.getDate() + dias);
        return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0");
    }

    function proximosDiasUteis(qtd) {
        const nomes = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
        const dias = [];
        const d = new Date();
        while (dias.length < qtd) {
            d.setDate(d.getDate() + 1);
            if (d.getDay() === 0 || d.getDay() === 6) continue;
            dias.push(nomes[d.getDay()] + " " + String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0"));
        }
        return dias;
    }

    // ---------- intenção: duas leituras da mesma mensagem ----------
    function semAcento(texto) {
        return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    }

    function limpar(texto) {
        return " " + semAcento(texto).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ") + " ";
    }

    function tem(limpo, palavras) {
        return palavras.some(function (p) {
            return p.length <= 3 ? limpo.includes(" " + p + " ") : limpo.includes(p);
        });
    }

    // NLP clássico: frases treinadas por intenção, sem contexto da conversa.
    // Erra os casos que eu via na curadoria: palavra forte de outra intenção
    // ganha, e resposta de menu ("1") vira reclamação.
    const TREINO = [
        { nome: "FINANCEIRO", palavras: ["fatura", "boleto", "segunda via", "2 via", "pagar", "paguei", "pagamento", "pix", "conta"] },
        { nome: "SUPORTE",    palavras: ["sem internet", "internet caiu", "sem sinal", "lenta"] },
        { nome: "MUDANCA",    palavras: ["mudanca de endereco", "mudar endereco"] },
        { nome: "ATENDENTE",  palavras: ["atendente", "humano"] },
        { nome: "ENCERRAR",   palavras: ["tchau", "obrigad"] }
    ];

    function nlpClassico(texto) {
        const limpo = limpar(texto);
        if (/^ \d $/.test(limpo)) return { intent: "RECLAMACAO", confianca: 0.38 };

        let melhor = { intent: "NAO_ENTENDI", confianca: 0.22 };
        TREINO.forEach(function (i, ordem) {
            const acertos = i.palavras.filter(function (p) { return tem(limpo, [p]); }).length;
            if (!acertos) return;
            // a primeira intenção treinada com mais frases leva vantagem
            const confianca = Number(Math.min(0.36 + acertos * 0.09 + (ordem === 0 ? 0.08 : 0), 0.79).toFixed(2));
            if (confianca > melhor.confianca) melhor = { intent: i.nome, confianca: confianca };
        });
        return melhor;
    }

    // classificador com poucos exemplos e saída em JSON: lê a frase inteira e o contexto.
    const MENU = ["FINANCEIRO", "SUPORTE", "MUDANCA", "ATENDENTE"];

    function llm(texto) {
        const limpo = limpar(texto);
        const r = function (intent, confianca, motivo) {
            return { intent: intent, confianca: Number((confianca + Math.random() * 0.03).toFixed(2)), motivo: motivo };
        };

        const numero = limpo.match(/^ ([1-4]) $/);
        if (numero && estado.etapa === "menu") {
            return r(MENU[Number(numero[1]) - 1], 0.95, "resposta de menu: opção " + numero[1]);
        }
        if (tem(limpo, ["caiu", "sem internet", "sem net", "nao funciona", "nao conecta", "lenta", "lento", "sem sinal", "oscilando", "wifi", "wi fi", "travando", "fora do ar"])) {
            return r("SUPORTE", 0.92, tem(limpo, ["paguei", "pago", "fatura", "boleto"])
                ? "o problema é a conexão; o pagamento é só contexto"
                : "relato de falha na conexão");
        }
        if (tem(limpo, ["mudei", "mudando", "mudanca", "mudar", "casa nova", "novo endereco", "outro endereco", "endereco novo"])) {
            return r("MUDANCA", 0.93, "troca de endereço do serviço");
        }
        if (tem(limpo, ["fatura", "boleto", "segunda via", "2 via", "2a via", "pagar", "pix", "conta", "codigo de barras", "debito", "vencimento"])) {
            return r("FINANCEIRO", 0.94, "quer a fatura ou pagar");
        }
        if (tem(limpo, ["atendente", "humano", "pessoa", "alguem", "falar com", "reclamar", "ouvidoria"])) {
            return r("ATENDENTE", 0.9, "pediu uma pessoa");
        }
        if (tem(limpo, ["tchau", "obrigad", "valeu", "so isso", "encerrar"])) {
            return r("ENCERRAR", 0.9, "despedida");
        }
        if (tem(limpo, ["oi", "ola", "bom dia", "boa tarde", "boa noite", "menu", "inicio", "opcoes"])) {
            return r("SAUDACAO", 0.88, "cumprimento, sem assunto ainda");
        }
        return { intent: "NAO_ENTENDI", confianca: 0.31, motivo: "nenhum assunto do provedor" };
    }

    // ---------- passos do fluxo ----------
    // o Ping (robô do site) reage ao que acontece na demo
    function avisarRobo(detalhe) {
        window.dispatchEvent(new CustomEvent("robo", { detail: detalhe }));
    }

    function botoesMenu() {
        botoes([
            { id: "segunda_via", titulo: "2ª via da fatura", acao: function () { return pedirCpf("FINANCEIRO"); } },
            { id: "sem_internet", titulo: "Estou sem internet", acao: function () { return pedirCpf("SUPORTE"); } },
            { id: "mudanca", titulo: "Mudei de endereço", acao: function () { return pedirCpf("MUDANCA"); } },
            { id: "atendente", titulo: "Falar com atendente", acao: function () { return transbordo("pedido do cliente", "atendimento"); } }
        ]);
    }

    async function inicio() {
        irPara("inicio");
        estado.etapa = "menu";
        await bot("Oi! Eu sou a Ipê, assistente virtual da *Fibra Ipê*.", 700);
        await bot("Me conta em poucas palavras: em que posso ajudar?");
        botoesMenu();
        sugerir([
            { titulo: "a net caiu e eu já paguei", texto: "a net caiu de novo e eu já paguei" },
            { titulo: "me manda o boleto", texto: "me manda o boleto desse mês" },
            { titulo: "mudei de casa", texto: "mudei de casa, como faço?" }
        ]);
    }

    async function menuDeNovo() {
        irPara("inicio");
        estado.etapa = "menu";
        estado.naoEntendi = 0;
        await bot("Certo! Em que mais posso ajudar?");
        botoesMenu();
    }

    const PERGUNTA_CPF = {
        FINANCEIRO: "Vou buscar sua fatura.",
        SUPORTE: "Vou olhar sua conexão.",
        MUDANCA: "Vamos ver o novo endereço."
    };

    async function pedirCpf(assunto) {
        estado.assunto = assunto;
        sugerir([]);

        // já identificado nesta conversa: atalho direto para o contrato
        if (estado.cpf) {
            registrar("atalho", "contrato já identificado · sem pedir CPF de novo");
            await seguirAssunto();
            return;
        }

        irPara("pedirCpf");
        estado.etapa = "cpf";
        estado.tentativasCpf = 0;
        await bot(PERGUNTA_CPF[assunto] + " Me manda o *CPF* do titular, só os números.");
        sugerir([{ titulo: "usar CPF de exemplo", texto: gerarCpf }]);
    }

    async function validarCpf(texto) {
        const cpf = texto.replace(/\D/g, "");

        if (!cpfValido(cpf)) {
            estado.tentativasCpf++;
            const motivo = cpf.length !== 11 ? "tamanho " + cpf.length + " (esperado 11)" : "dígito verificador não confere";
            registrar("validação", "cpf inválido: " + motivo + " · tentativa " + estado.tentativasCpf + "/3", "erro");

            if (estado.tentativasCpf >= 3) {
                sugerir([]);
                await bot("Não consegui validar o CPF. Vou te passar para alguém da equipe, tá?");
                await transbordo("cpf inválido 3x", "atendimento");
                return;
            }
            avisarRobo({ fala: "Opa, CPF errado!", emocao: "susto", ms: 900 });
            await bot("Hmm, esse CPF não parece válido. Confere e me manda de novo?");
            return;
        }

        sugerir([]);
        estado.cpf = cpf;
        registrar("variável", "cpf = " + mascararCpf(cpf));
        await consultarContrato(cpf);
    }

    async function consultarContrato(cpf) {
        irPara("apiContrato");
        estado.etapa = "aguardando";
        registrar("api", "GET /v1/contratos?cpf=" + mascararCpf(cpf), "api");
        await esperar(700);
        registrar("resposta", "200 OK · 1 contrato ativo · " + (180 + Math.floor(Math.random() * 140)) + " ms", "api");
        registrar("atalho", "1 contrato ativo · selecionado sem perguntar");
        await seguirAssunto();
    }

    async function seguirAssunto() {
        if (estado.assunto === "FINANCEIRO") return fatura();
        if (estado.assunto === "SUPORTE") return diagnostico();
        if (estado.assunto === "MUDANCA") return pedirCep();
    }

    // ---------- financeiro: fatura em 2 inputs ----------
    async function fatura() {
        irPara("fatura");
        estado.etapa = "pagamento";
        registrar("api", "GET /v1/faturas?contrato=2041&status=aberta", "api");
        await bot("Achei! Fatura do plano *Fibra 500 Mega*:\n\n" +
            "*R$ 99,90* · vence *" + data(4) + "*\n\n" +
            "Como prefere pagar?", 1200);
        registrar("resposta", "200 OK · 1 fatura aberta", "api");
        registrar("métrica", "fatura entregue com " + estado.inputs + " input" + (estado.inputs === 1 ? "" : "s"), "ok");
        if (estado.inputs <= 2) avisarRobo({ fala: estado.inputs + " inputs. Rápido!", emocao: "feliz", ms: 1400 });
        botoes([
            { id: "pix", titulo: "Pix copia e cola", acao: pix },
            { id: "boleto", titulo: "Boleto em PDF", acao: boleto }
        ]);
    }

    async function pix() {
        registrar("api", "POST /v1/faturas/2041/pix", "api");
        await bot("Aqui está o seu *Pix copia e cola*. É só colar no app do banco:", 900);
        adicionarMensagem("00020126DEMO0014BR.GOV.BCB.PIX0136fibraipe-demo520400005303986540599.905802BR6304DEMO", "bot");
        registrar("resposta", "201 Created · pix gerado", "api");
        registrar("tracking", "financeiro · pix_copia_e_cola");
        await maisAlgo();
    }

    async function boleto() {
        registrar("api", "GET /v1/faturas/2041/pdf", "api");
        await bot("Prontinho, te mandei o PDF da fatura 📄\n(na demo, de mentirinha)", 900);
        registrar("tracking", "financeiro · boleto_pdf");
        await maisAlgo();
    }

    // ---------- suporte: diagnóstico da conexão ----------
    async function diagnostico() {
        irPara("diagnostico");
        estado.etapa = "aguardando";
        registrar("api", "GET /v1/diagnostico?contrato=2041", "api");
        const msg = bot("Deixa eu olhar sua conexão...", 900);
        await esperar(600);
        registrar("resposta", "200 OK · onu = online · sinal = -27 dBm (fraco)", "api");
        await msg;
        registrar("api", "POST /v1/onu/2041/reiniciar", "api");
        await bot("Encontrei: seu equipamento está ligado, mas com *sinal fraco*. Já reiniciei ele daqui.\n\nEspera 2 minutinhos e testa de novo?", 1300);
        registrar("resposta", "202 Accepted · reinício enviado", "api");
        estado.etapa = "teste";
        botoes([
            { id: "voltou", titulo: "Voltou!", acao: function () {
                avisarRobo({ comemorar: true, fala: "Resolvido no 1º contato!" });
                registrar("métrica", "FCR · resolvido no primeiro contato", "ok");
                return maisAlgo();
            } },
            { id: "continua", titulo: "Continua sem", acao: function () { return transbordo("sem conexão após reinício", "suporte"); } }
        ]);
    }

    // ---------- mudança de endereço: viabilidade e OS ----------
    async function pedirCep() {
        irPara("pedirCep");
        estado.etapa = "cep";
        estado.tentativasCep = 0;
        await bot("Qual o *CEP* do novo endereço?");
        sugerir([{ titulo: "usar CEP de exemplo", texto: gerarCep }]);
    }

    async function validarCep(texto) {
        const cep = texto.replace(/\D/g, "");
        if (cep.length !== 8) {
            estado.tentativasCep++;
            registrar("validação", "cep inválido: tamanho " + cep.length + " (esperado 8)", "erro");
            if (estado.tentativasCep >= 3) {
                await transbordo("cep inválido 3x", "atendimento");
                return;
            }
            await bot("O CEP tem 8 números. Me manda de novo?");
            return;
        }
        sugerir([]);
        registrar("variável", "cep = " + cep.slice(0, 5) + "-" + cep.slice(5));
        await viabilidade(cep);
    }

    async function viabilidade(cep) {
        irPara("viabilidade");
        estado.etapa = "aguardando";
        registrar("api", "GET /v1/viabilidade?cep=" + cep, "api");
        await esperar(700);
        registrar("resposta", "200 OK · cobertura = fibra · porta livre", "api");
        await agendar();
    }

    async function agendar() {
        irPara("agendarOs");
        estado.etapa = "agenda";
        const dias = proximosDiasUteis(3);
        await bot("Boa notícia: a Fibra Ipê *atende o novo endereço*! 🎉\n\nEscolhe o melhor dia para a visita técnica (de manhã):", 1200);
        botoes(dias.map(function (dia) {
            return { id: "visita_" + dia, titulo: dia, acao: function () { return abrirOs(dia); } };
        }));
    }

    async function abrirOs(dia) {
        const os = String(48000 + Math.floor(Math.random() * 900));
        registrar("api", 'POST /v1/os {"tipo":"mudanca_endereco","turno":"manha"}', "api");
        await esperar(600);
        registrar("resposta", "201 Created · OS " + os, "api");
        await bot("Visita agendada! ✅\n\n*OS " + os + "* · " + dia + ", de manhã.\nO técnico leva tudo e o serviço no endereço antigo encerra no mesmo dia.", 1200);
        avisarRobo({ fala: "OS aberta sem ninguém digitar!", emocao: "feliz", ms: 1600 });
        await maisAlgo();
    }

    // ---------- transbordo em cascata ----------
    const CASCATA = {
        suporte: ["suporte_tecnico", "padrao_operacao", "padrao_parceira"],
        atendimento: ["financeiro", "padrao_operacao", "padrao_parceira"]
    };

    async function transbordo(motivo, origem) {
        irPara("transbordo");
        estado.etapa = "fim";
        sugerir([]);
        await bot("Certo! Vou te passar para alguém da equipe.", 800);
        irPara("filas");
        const filas = CASCATA[origem];
        for (let i = 0; i < filas.length; i++) {
            await esperar(350);
            const online = i === filas.length - 1 ? 2 : 0;
            registrar("fila", filas[i] + " · " + online + " agente" + (online === 1 ? "" : "s") + " online" + (online ? " ✓" : ""), online ? "ok" : "erro");
            if (online) break;
        }
        registrar("transbordo", "fila = padrao_parceira · motivo = " + motivo);
        avisarRobo({ fala: "Achou uma fila com gente!", ms: 1800 });
        irPara("fim");
        adicionarMensagem("Conversa transferida para a fila com atendente online\n(na demo, termina aqui · ↺ para recomeçar)", "sistema");
    }

    // ---------- fechamento ----------
    async function maisAlgo() {
        irPara("maisAlgo");
        estado.etapa = "maisAlgo";
        await bot("Posso ajudar em algo mais?", 700);
        botoes([
            { id: "sim", titulo: "Sim", acao: menuDeNovo },
            { id: "nao", titulo: "Não, obrigado", acao: avaliacao }
        ]);
    }

    async function avaliacao() {
        irPara("avaliacao");
        estado.etapa = "avaliacao";
        await bot("Que bom que pude ajudar! Como foi o atendimento?", 800);
        botoes([
            { id: "otimo", titulo: "Ótimo", acao: function () { return fim("otimo"); } },
            { id: "bom", titulo: "Bom", acao: function () { return fim("bom"); } },
            { id: "ruim", titulo: "Ruim", acao: function () { return fim("ruim"); } }
        ]);
    }

    async function fim(nota) {
        registrar("tracking", "avaliacao = " + nota);
        irPara("fim");
        estado.etapa = "fim";
        if (nota === "ruim") {
            registrar("api", 'POST /v1/protocolos {"origem":"pesquisa","nota":"ruim","destino":"ouvidoria"}', "api");
            avisarRobo({ fala: "Foi para a ouvidoria.", ms: 1400 });
            await bot("Poxa, obrigada por avisar. Abri um protocolo na *ouvidoria* e alguém vai te procurar.", 900);
        } else {
            if (nota === "otimo") avisarRobo({ comemorar: true, fala: "Nota máxima!" });
            await bot("Obrigada! Até a próxima.", 900);
        }
        adicionarMensagem("Conversa encerrada · toque em ↺ para recomeçar", "sistema");
    }

    async function naoEntendi() {
        irPara("naoEntendi");
        estado.naoEntendi++;

        if (estado.naoEntendi >= 2) {
            await bot("Desculpa, ainda não consegui entender.");
            await transbordo("não entendeu 2x", "atendimento");
            return;
        }
        await bot("Hmm, não entendi muito bem. Pode me contar de outro jeito ou escolher uma opção?");
        irPara("inicio");
        estado.etapa = "menu";
        botoesMenu();
    }

    // ---------- texto livre ----------
    async function entender(texto) {
        desativarBotoes();
        irPara("entender");
        const classico = nlpClassico(texto);
        const ia = llm(texto);
        registrar("nlp clássico", classico.intent + " · " + classico.confianca.toFixed(2), "nlp");
        registrar("jev", ia.intent + " · " + ia.confianca.toFixed(2) + " · " + ia.motivo, "ia");
        if (classico.intent !== ia.intent && ia.intent !== "NAO_ENTENDI") {
            avisarRobo({ fala: "O NLP antigo erraria essa!", ms: 1800 });
        }

        if (ia.intent === "FINANCEIRO" || ia.intent === "SUPORTE" || ia.intent === "MUDANCA") return pedirCpf(ia.intent);
        if (ia.intent === "ATENDENTE") return transbordo("pedido do cliente", "atendimento");
        if (ia.intent === "ENCERRAR") return avaliacao();
        if (ia.intent === "SAUDACAO") return menuDeNovo();
        return naoEntendi();
    }

    async function responderTexto(texto) {
        if (estado.etapa === "cpf") return validarCpf(texto);
        if (estado.etapa === "cep") return validarCep(texto);

        if (estado.etapa === "fim") {
            reiniciar();
            return;
        }

        const limpo = semAcento(texto);

        if (estado.etapa === "pagamento") {
            if (limpo.includes("pix")) { desativarBotoes(); await pix(); return; }
            if (limpo.includes("boleto") || limpo.includes("pdf")) { desativarBotoes(); await boleto(); return; }
        }

        if (estado.etapa === "teste") {
            if (/voltou|funcion|ok|deu certo/.test(limpo)) { desativarBotoes(); registrar("métrica", "FCR · resolvido no primeiro contato", "ok"); await maisAlgo(); return; }
            if (/continua|nao|ainda/.test(limpo)) { desativarBotoes(); await transbordo("sem conexão após reinício", "suporte"); return; }
        }

        if (estado.etapa === "maisAlgo") {
            if (/^(sim|s|quero)\b/.test(limpo)) { desativarBotoes(); await menuDeNovo(); return; }
            if (/^(nao|n)\b/.test(limpo)) { desativarBotoes(); await avaliacao(); return; }
        }

        if (estado.etapa === "avaliacao") {
            desativarBotoes();
            await fim(/ruim|pessim|horrivel/.test(limpo) ? "ruim" : "bom");
            return;
        }

        await entender(texto);
    }

    function enviarTexto(texto) {
        texto = texto.trim();
        if (!texto || estado.ocupado) return;
        estado.viaTexto = true;
        adicionarMensagem(texto, "eu");
        contarInput();
        executar(function () { return responderTexto(texto); });
    }

    form.addEventListener("submit", function (e) {
        e.preventDefault();
        enviarTexto(input.value);
        input.value = "";
    });

    // ---------- começo ----------
    let iniciado = false;

    function reiniciar() {
        conversa.innerHTML = "";
        sugestoes.innerHTML = "";
        log.innerHTML = "";
        estado = estadoInicial();
        desenharMapa();
        executar(inicio);
    }

    document.getElementById("chat-reiniciar").addEventListener("click", function () {
        if (!estado.ocupado) reiniciar();
    });

    document.getElementById("log-limpar").addEventListener("click", function () {
        log.innerHTML = "";
    });

    // Só começa a conversa quando a demo aparece na tela.
    estado = estadoInicial();
    desenharMapa();

    const observador = new IntersectionObserver(function (entradas) {
        if (entradas[0].isIntersecting && !iniciado) {
            iniciado = true;
            executar(inicio);
            observador.disconnect();
        }
    }, { threshold: 0.35 });
    observador.observe(conversa);
})();
