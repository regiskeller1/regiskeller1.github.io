// =========================================================
// Demo 2: WhatsApp Flow de troca de vencimento (provedor fictício)
// As telas são desenhadas a partir do Flow JSON abaixo,
// com um subconjunto dos componentes da versão 7.1 da Meta.
// =========================================================
(function () {
    const conversa = document.getElementById("flow-conversa");
    const folha = document.getElementById("flow-folha");
    const titulo = document.getElementById("flow-titulo");
    const corpo = document.getElementById("flow-corpo");
    const rodape = document.getElementById("flow-rodape");
    const voltar = document.getElementById("flow-voltar");
    const ficha = document.getElementById("ficha");
    const etapas = document.getElementById("etapas");
    const nota = document.getElementById("resumo-nota");

    // ---------- dias de vencimento e a próxima fatura em cada um ----------
    function diasDeVencimento() {
        const hoje = new Date();
        return [5, 10, 15, 20, 25].map(function (dia) {
            const d = new Date(hoje.getFullYear(), hoje.getMonth() + 1, dia);
            const proxima = String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0");
            return { id: "Dia " + dia, title: "Dia " + dia, description: "próxima fatura em " + proxima };
        });
    }

    // ---------- o Flow JSON ----------
    // Sem endpoint: o Flow só coleta. O pedido chega pronto para o financeiro
    // e a adesão é medida antes de automatizar a troca no sistema.
    const FLOW = {
        version: "7.1",
        routing_model: {
            DIA: ["MOTIVO"],
            MOTIVO: ["CONFIRMA"],
            CONFIRMA: []
        },
        screens: [
            {
                id: "DIA",
                title: "Alterar vencimento",
                layout: {
                    type: "SingleColumnLayout",
                    children: [{
                        type: "Form",
                        name: "form",
                        children: [
                            { type: "TextHeading", text: "Qual dia fica melhor?" },
                            { type: "TextBody", text: "Hoje sua fatura vence no dia 10. A troca vale a partir da próxima." },
                            {
                                type: "RadioButtonsGroup",
                                name: "dia",
                                label: "Novo vencimento",
                                required: true,
                                "data-source": diasDeVencimento()
                            },
                            {
                                type: "Footer",
                                label: "Continuar",
                                "on-click-action": {
                                    name: "navigate",
                                    next: { type: "screen", name: "MOTIVO" },
                                    payload: { dia: "${form.dia}" }
                                }
                            }
                        ]
                    }]
                }
            },
            {
                id: "MOTIVO",
                title: "Alterar vencimento",
                data: {
                    dia: { type: "string", __example__: "Dia 15" }
                },
                layout: {
                    type: "SingleColumnLayout",
                    children: [{
                        type: "Form",
                        name: "form",
                        children: [
                            { type: "TextHeading", text: "Só mais duas coisas" },
                            { type: "TextBody", text: "A próxima fatura vem proporcional aos dias até o novo vencimento." },
                            {
                                type: "Dropdown",
                                name: "motivo",
                                label: "Por que quer trocar?",
                                required: true,
                                "data-source": [
                                    { id: "Recebo em outro dia", title: "Recebo em outro dia" },
                                    { id: "Juntar com outras contas", title: "Juntar com outras contas" },
                                    { id: "Esqueço de pagar", title: "Esqueço de pagar" },
                                    { id: "Outro motivo", title: "Outro motivo" }
                                ]
                            },
                            {
                                type: "TextInput",
                                name: "nome",
                                label: "Nome do titular",
                                "input-type": "text",
                                required: true,
                                "helper-text": "Para o financeiro conferir o contrato"
                            },
                            {
                                type: "Footer",
                                label: "Continuar",
                                "on-click-action": {
                                    name: "navigate",
                                    next: { type: "screen", name: "CONFIRMA" },
                                    payload: {
                                        dia: "${data.dia}",
                                        motivo: "${form.motivo}",
                                        nome: "${form.nome}"
                                    }
                                }
                            }
                        ]
                    }]
                }
            },
            {
                id: "CONFIRMA",
                title: "Confirmar",
                terminal: true,
                success: true,
                data: {
                    dia: { type: "string", __example__: "Dia 15" },
                    motivo: { type: "string", __example__: "Recebo em outro dia" },
                    nome: { type: "string", __example__: "Ana" }
                },
                layout: {
                    type: "SingleColumnLayout",
                    children: [{
                        type: "Form",
                        name: "form",
                        children: [
                            { type: "TextHeading", text: "Confere o pedido" },
                            { type: "TextCaption", text: "Novo vencimento" },
                            { type: "TextSubheading", text: "${data.dia}" },
                            { type: "TextCaption", text: "Motivo" },
                            { type: "TextSubheading", text: "${data.motivo}" },
                            { type: "TextCaption", text: "Titular" },
                            { type: "TextSubheading", text: "${data.nome}" },
                            { type: "OptIn", name: "email", label: "Quero receber a fatura também por e-mail" },
                            {
                                type: "Footer",
                                label: "Confirmar troca",
                                "on-click-action": {
                                    name: "complete",
                                    payload: {
                                        dia: "${data.dia}",
                                        motivo: "${data.motivo}",
                                        nome: "${data.nome}",
                                        email: "${form.email}"
                                    }
                                }
                            }
                        ]
                    }]
                }
            }
        ]
    };

    // ---------- estado ----------
    let tela = null;        // tela aberta
    let dados = {};         // "data" recebido pela tela
    let campos = {};        // valores do form da tela
    let historico = [];     // telas anteriores, para o botão voltar
    let resposta = null;    // respostas do Flow depois de concluído

    function acharTela(id) {
        return FLOW.screens.find(function (s) { return s.id === id; });
    }

    function filhos(t) {
        return t.layout.children[0].children;
    }

    // Troca ${data.x} e ${form.x} pelos valores reais.
    function resolver(valor) {
        if (typeof valor !== "string") return valor;
        const sozinho = valor.match(/^\$\{(data|form)\.(\w+)\}$/);
        if (sozinho) {
            const origem = sozinho[1] === "data" ? dados : campos;
            return origem[sozinho[2]];
        }
        return valor.replace(/\$\{(data|form)\.(\w+)\}/g, function (_, origem, chave) {
            const v = (origem === "data" ? dados : campos)[chave];
            return v === undefined ? "" : v;
        });
    }

    // ---------- desenho das telas ----------
    function abrirFlow() {
        historico = [];
        mostrarTela("DIA", {});
        folha.hidden = false;
    }

    function fecharFlow() {
        folha.hidden = true;
        tela = null;
        atualizarPainel();
    }

    function mostrarTela(id, novosDados) {
        tela = acharTela(id);
        dados = novosDados;
        campos = {};
        titulo.textContent = tela.title;
        voltar.textContent = historico.length ? "←" : "✕";
        voltar.setAttribute("aria-label", historico.length ? "Voltar" : "Fechar");
        corpo.innerHTML = "";
        rodape.innerHTML = "";
        corpo.scrollTop = 0;

        filhos(tela).forEach(function (c) {
            const el = criarComponente(c);
            if (el) corpo.appendChild(el);
        });

        validar();
    }

    function criarComponente(c) {
        const tipos = {
            TextHeading: function () { return texto("h2", "f-heading", c.text); },
            TextSubheading: function () { return texto("p", dados && c.text.indexOf("${data.") === 0 ? "f-valor" : "f-subheading", c.text); },
            TextBody: function () { return texto("p", "f-body", c.text); },
            TextCaption: function () { return texto("p", "f-caption", c.text); },
            RadioButtonsGroup: function () { return radio(c); },
            Dropdown: function () { return dropdown(c); },
            TextInput: function () { return caixaTexto(c); },
            OptIn: function () { return optIn(c); },
            Footer: function () { rodapeFlow(c); return null; }
        };
        return tipos[c.type] ? tipos[c.type]() : null;
    }

    function texto(tag, classe, valor) {
        const el = document.createElement(tag);
        el.className = classe;
        el.textContent = resolver(valor);
        return el;
    }

    function campo(c) {
        const div = document.createElement("div");
        div.className = "f-campo";
        const label = document.createElement("span");
        label.className = "f-label";
        label.textContent = c.label + (c.required ? "" : " (opcional)");
        div.appendChild(label);
        return div;
    }

    function radio(c) {
        const div = campo(c);
        div.classList.add("f-radio");
        c["data-source"].forEach(function (op) {
            const label = document.createElement("label");
            const r = document.createElement("input");
            r.type = "radio";
            r.name = c.name;
            r.value = op.id;
            r.addEventListener("change", function () {
                campos[c.name] = op.id;
                validar();
            });
            const txt = document.createElement("span");
            txt.textContent = op.title;
            if (op.description) {
                const d = document.createElement("small");
                d.textContent = op.description;
                txt.appendChild(d);
            }
            label.appendChild(r);
            label.appendChild(txt);
            div.appendChild(label);
        });
        return div;
    }

    function dropdown(c) {
        const div = campo(c);
        const s = document.createElement("select");
        const vazio = document.createElement("option");
        vazio.value = "";
        vazio.textContent = "Selecione";
        s.appendChild(vazio);
        c["data-source"].forEach(function (op) {
            const o = document.createElement("option");
            o.value = op.id;
            o.textContent = op.title;
            s.appendChild(o);
        });
        s.addEventListener("change", function () {
            campos[c.name] = s.value || undefined;
            validar();
        });
        div.appendChild(s);
        return div;
    }

    function caixaTexto(c) {
        const div = campo(c);
        const i = document.createElement("input");
        i.type = "text";
        i.maxLength = 40;
        i.addEventListener("input", function () {
            campos[c.name] = i.value.trim() || undefined;
            validar();
        });
        div.appendChild(i);
        if (c["helper-text"]) {
            const h = document.createElement("p");
            h.className = "f-ajuda";
            h.textContent = c["helper-text"];
            div.appendChild(h);
        }
        return div;
    }

    function optIn(c) {
        const label = document.createElement("label");
        label.className = "f-optin";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        campos[c.name] = false;
        cb.addEventListener("change", function () {
            campos[c.name] = cb.checked;
            atualizarPainel();
        });
        const txt = document.createElement("span");
        txt.textContent = c.label;
        label.appendChild(cb);
        label.appendChild(txt);
        return label;
    }

    function rodapeFlow(c) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = c.label;
        b.addEventListener("click", function () {
            executarAcao(c["on-click-action"]);
        });
        const aviso = document.createElement("small");
        aviso.textContent = "Gerenciado pela empresa (demo)";
        rodape.appendChild(b);
        rodape.appendChild(aviso);
    }

    // O botão do rodapé só libera com os obrigatórios preenchidos.
    function validar() {
        atualizarPainel();
        const b = rodape.querySelector("button");
        if (!b) return;
        const faltando = filhos(tela).some(function (c) {
            return c.required && !campos[c.name];
        });
        b.disabled = faltando;
    }

    function executarAcao(acao) {
        const payload = {};
        Object.keys(acao.payload || {}).forEach(function (chave) {
            payload[chave] = resolver(acao.payload[chave]);
        });

        if (acao.name === "navigate") {
            historico.push({ id: tela.id, dados: dados });
            mostrarTela(acao.next.name, payload);
            return;
        }

        if (acao.name === "complete") {
            concluir(payload);
        }
    }

    function concluir(payload) {
        resposta = payload;

        folha.hidden = true;
        tela = null;
        conversa.querySelectorAll(".msg-flow button").forEach(function (b) { b.disabled = true; });

        mensagem("Pedido enviado", "eu");
        setTimeout(function () {
            mensagem("Pronto, *" + payload.nome + "*!\n\n" +
                "Sua fatura passa a vencer no *" + payload.dia.toLowerCase() + "*.\n" +
                "A próxima vem proporcional, e o financeiro confirma por aqui em até 1 dia útil." +
                (payload.email ? "\n\nTambém vou mandar a fatura por e-mail." : ""), "bot");
        }, 700);

        atualizarPainel();

        // o Ping (robô do site) comemora junto
        window.dispatchEvent(new CustomEvent("robo", { detail: { comemorar: true, fala: "Vencimento trocado!" } }));
    }

    // ---------- conversa ----------
    function mensagem(texto, quem) {
        const div = document.createElement("div");
        div.className = "msg msg-" + quem;
        const seguro = texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        div.innerHTML = seguro.replace(/\*([^*]+)\*/g, "<strong>$1</strong>") + "<small>agora</small>";
        conversa.appendChild(div);
        conversa.scrollTop = conversa.scrollHeight;
    }

    function iniciar() {
        conversa.innerHTML = "";
        folha.hidden = true;
        tela = null;
        resposta = null;
        anteriores = {};

        const card = document.createElement("div");
        card.className = "msg-flow";
        const p = document.createElement("p");
        p.innerHTML = "Oi! Aqui é da <strong>Fibra Ipê</strong>.\nTroque o dia de vencimento da sua fatura em 1 minuto, sem sair do WhatsApp.";
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = "Alterar vencimento";
        b.addEventListener("click", abrirFlow);
        card.appendChild(p);
        card.appendChild(b);
        conversa.appendChild(card);

        atualizarPainel();
    }

    // ---------- resumo para o atendimento (sem JSON) ----------
    const CAMPOS = [
        ["dia", "Novo vencimento"],
        ["motivo", "Motivo"],
        ["nome", "Titular"],
        ["email", "Fatura por e-mail"]
    ];
    let anteriores = {};

    function valorDoCampo(chave, valores) {
        const v = valores[chave];
        if (chave === "email") {
            if (v === true) return "Sim";
            if (v === false) return "Não";
            return null;
        }
        return v || null;
    }

    function atualizarPainel() {
        const valores = resposta || (tela ? Object.assign({}, dados, campos) : {});

        // ficha com o que já foi respondido
        ficha.innerHTML = "";
        const agora = {};
        CAMPOS.forEach(function (par) {
            const valor = valorDoCampo(par[0], valores);
            agora[par[0]] = valor;

            const dt = document.createElement("dt");
            dt.textContent = par[1];
            const dd = document.createElement("dd");
            dd.textContent = valor || "ainda não respondido";
            if (!valor) dd.className = "vazio";
            else if (valor !== anteriores[par[0]]) dd.className = "novo";
            ficha.appendChild(dt);
            ficha.appendChild(dd);
        });
        anteriores = agora;

        // em que tela a pessoa está
        const indice = resposta ? FLOW.screens.length : (tela ? FLOW.screens.indexOf(tela) : -1);
        etapas.querySelectorAll("li").forEach(function (li, i) {
            li.classList.toggle("feita", i < indice);
            li.classList.toggle("atual", i === indice);
        });

        if (resposta) {
            nota.innerHTML = '<span class="selo">✓ Pedido recebido</span><br>' +
                "Sem nenhuma API: o pedido chega organizado para o financeiro, e o motivo mostra se vale automatizar a troca no sistema.";
        } else if (tela) {
            nota.textContent = "Tela " + (indice + 1) + " de " + FLOW.screens.length + ". O resumo vai se preenchendo enquanto você responde.";
        } else {
            nota.innerHTML = "Toque em <strong>Alterar vencimento</strong> no celular para começar.";
        }
    }

    voltar.addEventListener("click", function () {
        if (!historico.length) {
            fecharFlow();
            return;
        }
        const anterior = historico.pop();
        mostrarTela(anterior.id, anterior.dados);
    });

    document.getElementById("flow-reiniciar").addEventListener("click", iniciar);

    iniciar();
})();
