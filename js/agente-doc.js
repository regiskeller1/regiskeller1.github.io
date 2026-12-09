// =========================================================
// Demo 3: o agente que documenta o bot (projeto vencedor do Mund IA)
// À esquerda, o que mudou no builder. Ao gerar, o agente escreve a
// documentação: resumo, blocos, condições, o que o script novo faz e a
// requisição nova com exemplos de status code e response.
// Aqui a doc já vem pronta no código e só é "escrita" na tela; o agente de
// verdade lê a alteração e monta tudo com um LLM.
// =========================================================
(function () {
    const abas = document.getElementById("agente-abas");
    const diff = document.getElementById("agente-diff");
    const gerar = document.getElementById("agente-gerar");
    const doc = document.getElementById("agente-doc");
    const estado = document.getElementById("agente-estado");
    if (!abas || !diff || !doc) return;

    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ALTERACOES = [
        {
            id: "pix",
            titulo: "Pix na fatura",
            bot: "fibra-ipe / atendimento",
            linhas: [
                ["+", "bloco askPaymentMethod", "menu: Pix copia e cola | Boleto em PDF"],
                ["+", "bloco showPixCode", "envia o código e segue para anythingElse"],
                ["+", "script gerarPixJs", "monta a mensagem a partir da resposta da API"],
                ["+", "requisição POST /v1/faturas/{id}/pix", "timeout 8s, 2 tentativas"],
                ["~", "condição em showInvoice", "pagamento = \"pix\" → showPixCode"],
                ["~", "fraseologia showInvoice", "\"Como prefere pagar?\""]
            ],
            doc: {
                resumo: "A fatura agora oferece Pix copia e cola além do boleto. O cliente escolhe a forma de pagamento logo depois de ver o valor, sem sair da conversa.",
                blocos: [
                    ["askPaymentMethod", "novo", "Pergunta a forma de pagamento com dois botões."],
                    ["showPixCode", "novo", "Envia o código Pix e segue para \"algo mais?\"."],
                    ["showInvoice", "alterado", "Texto final trocado por \"Como prefere pagar?\" e nova saída para o Pix."]
                ],
                condicoes: [
                    "showInvoice → showPixCode quando pagamento = \"pix\"",
                    "showInvoice → sendInvoicePdf quando pagamento = \"boleto\" (já existia)",
                    "erro na requisição → transbordo para a fila financeira"
                ],
                script: {
                    nome: "gerarPixJs",
                    faz: "Recebe a resposta da API, valida se veio o código e monta a mensagem com valor e vencimento. Sem código, devolve erro para o bot seguir pelo transbordo.",
                    entrada: '{ "valor": 99.9, "vencimento": "2026-12-14", "pix": "000201..." }',
                    saida: '"Valor: R$ 99,90 · vence 14/12\\nCódigo: 000201..."'
                },
                requisicao: {
                    linha: "POST /v1/faturas/{id}/pix",
                    faz: "Gera o Pix copia e cola da fatura aberta do contrato.",
                    exemplos: [
                        ["201", '{ "pix": "000201...", "expira_em": "2026-12-14T23:59:00" }'],
                        ["404", '{ "erro": "fatura_nao_encontrada" }'],
                        ["409", '{ "erro": "fatura_ja_paga" }']
                    ]
                },
                desfazer: "Apagar a saída \"pix\" de showInvoice. Os blocos novos ficam sem entrada e podem ser removidos depois."
            }
        },
        {
            id: "greeting",
            titulo: "Greeting por intenção",
            bot: "fibra-ipe / atendimento",
            linhas: [
                ["-", "bloco greetingMenu", "menu fixo: já sou cliente | ofertas | pedido"],
                ["+", "bloco askUserIntent", "\"Me conta em poucas palavras: em que posso ajudar?\""],
                ["+", "script classificarIntencaoJs", "exemplos por intenção + saída em JSON"],
                ["+", "requisição POST /v1/intencao", "classificador de intenção, timeout 5s"],
                ["~", "condição em checkIntent", "confiança < 0.6 → askUserIntent (máx. 2x)"],
                ["~", "condição em checkIntent", "contrato relembrado → pula a identificação"]
            ],
            doc: {
                resumo: "O greeting deixa de mostrar um menu fixo e pergunta o assunto direto. A primeira mensagem do cliente já é classificada por um modelo de IA, e quem já foi identificado pula a etapa do CPF.",
                blocos: [
                    ["greetingMenu", "removido", "Menu de perfil com 3 opções. Saía da jornada sempre pelo mesmo caminho."],
                    ["askUserIntent", "novo", "Pergunta aberta. Guarda o texto em userIntentText."],
                    ["checkIntent", "alterado", "Duas saídas novas: baixa confiança e atalho de contrato."]
                ],
                condicoes: [
                    "confiança ≥ 0.6 → fluxo da intenção (financeiro, suporte, vendas…)",
                    "confiança < 0.6 → askUserIntent de novo, no máximo 2 vezes",
                    "2 tentativas sem entender → transbordo",
                    "contrato relembrado → pula identifyCustomer"
                ],
                script: {
                    nome: "classificarIntencaoJs",
                    faz: "Monta o pedido com exemplos curtos de cada intenção e as últimas mensagens da conversa, e lê a resposta em JSON. Se o JSON vier quebrado, trata como baixa confiança.",
                    entrada: '"a net caiu de novo e eu já paguei"',
                    saida: '{ "intencao": "suporte_sem_conexao", "confianca": 0.93 }'
                },
                requisicao: {
                    linha: "POST /v1/intencao",
                    faz: "Classifica a mensagem e devolve a intenção e a confiança.",
                    exemplos: [
                        ["200", '{ "intencao": "financeiro_segunda_via", "confianca": 0.94 }'],
                        ["422", '{ "erro": "mensagem_vazia" }'],
                        ["504", '{ "erro": "timeout_modelo" }  → segue pelo menu antigo']
                    ]
                },
                desfazer: "Religar a saída do greeting para greetingMenu. O bloco antigo continua no histórico de versões."
            }
        }
    ];

    let atual = ALTERACOES[0];
    let geracao = 0;

    function el(tag, classe, texto) {
        const e = document.createElement(tag);
        if (classe) e.className = classe;
        if (texto !== undefined) e.textContent = texto;
        return e;
    }

    // ---------- abas e diff ----------
    function desenharAbas() {
        abas.innerHTML = "";
        ALTERACOES.forEach(function (a) {
            const b = el("button", "agente-aba", a.titulo);
            b.type = "button";
            b.setAttribute("aria-pressed", String(a === atual));
            b.addEventListener("click", function () {
                atual = a;
                desenharAbas();
                desenharDiff();
                limparDoc();
            });
            abas.appendChild(b);
        });
    }

    function desenharDiff() {
        diff.innerHTML = "";
        diff.appendChild(el("p", "diff-bot", atual.bot));
        atual.linhas.forEach(function (l) {
            const linha = el("div", "diff-linha diff-" + ({ "+": "mais", "-": "menos", "~": "muda" })[l[0]]);
            linha.appendChild(el("span", "diff-sinal", l[0]));
            const txt = el("span", "diff-txt");
            txt.appendChild(el("b", null, l[1]));
            txt.appendChild(el("small", null, l[2]));
            linha.appendChild(txt);
            diff.appendChild(linha);
        });
    }

    function limparDoc() {
        geracao++;
        doc.innerHTML = "";
        const vazio = el("p", "doc-vazio", "Toque em Gerar documentação. O agente lê as " + atual.linhas.length + " mudanças ao lado e escreve a doc aqui.");
        doc.appendChild(vazio);
        estado.textContent = "agente pronto";
        estado.className = "agente-estado";
        gerar.disabled = false;
    }

    // ---------- geração ----------
    function esperar(ms) {
        return new Promise(function (r) { setTimeout(r, semMovimento ? 0 : ms); });
    }

    async function escrever(alvo, texto, id) {
        if (semMovimento) { alvo.textContent = texto; return; }
        const passo = Math.max(2, Math.round(texto.length / 40));
        for (let i = passo; i < texto.length + passo; i += passo) {
            if (id !== geracao) return;
            alvo.textContent = texto.slice(0, i);
            doc.scrollTop = doc.scrollHeight;
            await esperar(16);
        }
    }

    async function bloco(titulo, id) {
        if (id !== geracao) return null;
        const sec = el("section", "doc-sec");
        sec.appendChild(el("h4", null, titulo));
        doc.appendChild(sec);
        doc.scrollTop = doc.scrollHeight;
        await esperar(220);
        return sec;
    }

    async function gerarDoc() {
        const id = ++geracao;
        const d = atual.doc;
        doc.innerHTML = "";
        gerar.disabled = true;
        estado.className = "agente-estado lendo";

        estado.textContent = "lendo " + atual.linhas.length + " mudanças…";
        await esperar(700);
        if (id !== geracao) return;
        estado.textContent = "escrevendo…";

        const topo = el("p", "doc-meta");
        topo.textContent = atual.bot + " · gerado agora · revisar antes de publicar";
        doc.appendChild(topo);

        let sec = await bloco("Resumo", id);
        if (!sec) return;
        const p = el("p");
        sec.appendChild(p);
        await escrever(p, d.resumo, id);

        sec = await bloco("Blocos", id);
        if (!sec) return;
        const tabela = el("table", "doc-tabela");
        sec.appendChild(tabela);
        for (const b of d.blocos) {
            if (id !== geracao) return;
            const tr = el("tr");
            tr.appendChild(el("td", null, b[0]));
            const tag = el("td");
            tag.appendChild(el("span", "doc-tag doc-" + b[1], b[1]));
            tr.appendChild(tag);
            tr.appendChild(el("td", null, b[2]));
            tabela.appendChild(tr);
            await esperar(260);
        }

        sec = await bloco("Condições de saída", id);
        if (!sec) return;
        const ul = el("ul");
        sec.appendChild(ul);
        for (const c of d.condicoes) {
            if (id !== geracao) return;
            const li = el("li");
            ul.appendChild(li);
            await escrever(li, c, id);
        }

        sec = await bloco("Script novo: " + d.script.nome, id);
        if (!sec) return;
        const sp = el("p");
        sec.appendChild(sp);
        await escrever(sp, d.script.faz, id);
        const ex = el("dl", "doc-exemplo");
        ex.appendChild(el("dt", null, "entrada"));
        ex.appendChild(el("dd", null, d.script.entrada));
        ex.appendChild(el("dt", null, "saída"));
        ex.appendChild(el("dd", null, d.script.saida));
        sec.appendChild(ex);
        await esperar(300);

        sec = await bloco("Requisição nova", id);
        if (!sec) return;
        sec.appendChild(el("code", "doc-rota", d.requisicao.linha));
        const rp = el("p");
        sec.appendChild(rp);
        await escrever(rp, d.requisicao.faz, id);
        for (const e of d.requisicao.exemplos) {
            if (id !== geracao) return;
            const linha = el("div", "doc-resp");
            linha.appendChild(el("span", "doc-status s" + e[0][0], e[0]));
            linha.appendChild(el("code", null, e[1]));
            sec.appendChild(linha);
            await esperar(260);
        }

        sec = await bloco("Como desfazer", id);
        if (!sec) return;
        const dp = el("p");
        sec.appendChild(dp);
        await escrever(dp, d.desfazer, id);

        if (id !== geracao) return;
        doc.scrollTop = doc.scrollHeight;
        estado.textContent = "doc pronta ✓";
        estado.className = "agente-estado pronto";
        gerar.disabled = false;
        window.dispatchEvent(new CustomEvent("robo", { detail: { comemorar: true, fala: "Doc escrita sozinha!" } }));
    }

    gerar.addEventListener("click", gerarDoc);

    desenharAbas();
    desenharDiff();
    limparDoc();
})();
