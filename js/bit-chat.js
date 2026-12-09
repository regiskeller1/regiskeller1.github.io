// =========================================================
// Conversa com o Ping (o roteador do site)
// Respostas por regras (palavras-chave, sem acento), sem servidor.
// Só fala do que está no site; contato vai para o LinkedIn ou o e-mail.
// Pode guiar: fecha o chat e o robô voa na frente até a seção.
// =========================================================
(function () {
    const painel = document.getElementById("bit-chat");
    if (!painel) return;

    const conversa = document.getElementById("bit-conversa");
    const sugestoes = document.getElementById("bit-sugestoes");
    const form = document.getElementById("bit-form");
    const input = document.getElementById("bit-input");
    const botaoFechar = document.getElementById("bit-fechar");
    const status = document.getElementById("bit-status");
    const alvo = document.getElementById("robo-alvo");
    const comMouse = window.matchMedia("(pointer: fine)").matches;

    const LINKEDIN = "https://www.linkedin.com/in/regis-keller/";
    const EMAIL = "mailto:regiskeller17@gmail.com";
    const STATUS_PADRAO = "roteador assistente do Regis";

    function robo() { return window.Robo || null; }
    function sortear(lista) { return lista[Math.floor(Math.random() * lista.length)]; }

    function normalizar(texto) {
        return texto
            .toLowerCase()
            .normalize("NFD")
            .replace(/[̀-ͯ]/g, "")
            .replace(/[^a-z0-9 ]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    // a chave casa com o começo de uma palavra ("automa" pega "automacao");
    // chave terminada em "$" precisa ser a palavra inteira ("oi$")
    function casa(texto, chave) {
        const alvoTexto = " " + texto + " ";
        if (chave.slice(-1) === "$") return alvoTexto.indexOf(" " + chave.slice(0, -1) + " ") !== -1;
        return alvoTexto.indexOf(" " + chave) !== -1;
    }

    // ---------- ações que aparecem embaixo de uma resposta ----------
    function guia(rotulo, id, chegada) { return { tipo: "guia", rotulo: rotulo, id: id, chegada: chegada }; }
    const LINK_LINKEDIN = { tipo: "link", rotulo: "Abrir o LinkedIn", href: LINKEDIN };
    const LINK_EMAIL = { tipo: "link", rotulo: "Mandar um e-mail", href: EMAIL };

    const SUGESTOES_PADRAO = ["O que ele faz?", "Ver uma demo", "O que é o Mund IA?", "Contato", "Faz um truque"];

    const INTENCOES = [
        {
            chaves: ["quem e voce", "quem e vc", "seu nome", "ping$", "robo", "roteador", "voce e$", "vc e$", "como voce funciona"],
            resposta: function () {
                return {
                    textos: [
                        "Eu sou o Ping! Um roteador que o Regis fez com SVG e JavaScript, direto no navegador. Afinal, ele passa o dia com bots de provedor de internet.",
                        "Pode me arrastar e me jogar pela tela. Eu volto. E se pedir, eu danço."
                    ],
                    sugestoes: ["Dança!", "Faz uma pirueta", "O que ele faz?"]
                };
            }
        },
        {
            chaves: ["danca", "dancar", "dance", "requebra", "truque", "gira$", "girar", "pirueta", "cambalhota", "faz algo", "faz alguma coisa", "dorme", "dormir", "soneca", "cochila"],
            resposta: function (texto) {
                function tem(lista) { return lista.some(function (c) { return casa(texto, c); }); }
                const truque = tem(["dorme", "dormir", "soneca", "cochila"]) ? "soneca"
                    : tem(["gira$", "girar", "pirueta", "cambalhota"]) ? "pirueta"
                    : tem(["danca", "dancar", "dance", "requebra"]) ? "danca"
                    : sortear(["danca", "pirueta"]);
                const falas = {
                    danca: sortear(["Solta o som!", "Olha o passinho!", "Modo festa!"]),
                    pirueta: sortear(["Segura essa!", "Olha essa!", "Lá vai!"]),
                    soneca: "Modo economia de energia..."
                };
                return {
                    textos: [falas[truque]],
                    truque: truque,
                    sugestoes: truque === "danca" ? ["Faz uma pirueta", "O que ele faz?", "Contato"] : ["Dança!", "O que ele faz?", "Contato"]
                };
            }
        },
        {
            chaves: ["piada", "engracad", "me faz rir"],
            resposta: function () {
                return {
                    textos: [sortear([
                        "Por que o roteador foi ao terapeuta? Tinha problemas de conexão.",
                        "Eu ia contar uma piada sobre loop infinito... eu ia contar uma piada sobre loop infinito...",
                        "O cliente digitou \"1\" e o NLP antigo achou que era reclamação. Um modelo que lê o contexto só riria."
                    ])]
                };
            }
        },
        {
            chaves: ["mund ia", "mundia", "premio", "premiado", "venceu", "ganhou", "agente que documenta", "documentacao automatica"],
            resposta: function () {
                return {
                    textos: [
                        "O Mund IA é o programa de inovação com IA da Mundiale. Ele venceu a 2ª edição.",
                        "O projeto: um agente que lê o que mudou no builder do bot e escreve a documentação sozinho, com o que o script novo faz, exemplos de status code e response da requisição nova e cada bloco, condição e ação alterados."
                    ],
                    acoes: [guia("Ver o agente funcionando", "demo-agente", "Escolhe uma alteração e gera a doc!")]
                };
            }
        },
        {
            chaves: ["llm", "nlp", "intencao", "intencoes", "classifica", "few shot", "jev", "typesafe", "ia$", "inteligencia artificial", "gpt", "claude"],
            resposta: function () {
                return {
                    textos: [
                        "IA é o foco dele agora. Ele analisou 11.600 mensagens reais de 278 operações, achou onde o NLP clássico erra e propôs trocar pelo Jev, da TypeSafe, que classifica com poucos exemplos e lê o contexto.",
                        "E no time ele usa agentes de IA com guardrails: nada vai para produção sem autorização."
                    ],
                    acoes: [guia("Ver a história", "nasce", "Rola devagar que eu conto."), guia("Testar o bot", "demo-loja", "Escreve do seu jeito e olha o log!")]
                };
            }
        },
        {
            chaves: ["experiencia", "anos", "quanto tempo", "cargo", "senior", "tech lead", "lider", "lidera", "time$", "equipe"],
            resposta: function () {
                return {
                    textos: ["Ele é Tech Lead de chatbots na Mundiale e lidera 8 devs em 4 times. Começou como júnior lá e foi promovido até aqui."],
                    acoes: [guia("Como ele lidera", "comunicacao", "Olha como ele trabalha com o time.")]
                };
            }
        },
        {
            chaves: ["contato", "linkedin", "falar com ele", "falar com o regis", "conversar com ele", "email", "e mail", "contrat", "vaga", "proposta", "entrevista", "curriculo", "cv$", "salario"],
            resposta: function () {
                return { textos: ["É só chamar no LinkedIn ou mandar um e-mail. Ele responde rápido."], acoes: [LINK_LINKEDIN, LINK_EMAIL] };
            }
        },
        {
            chaves: ["whatsapp flow", "flows", "flow$", "formulario", "vencimento"],
            resposta: function () {
                return {
                    textos: ["WhatsApp Flows são formulários que abrem dentro do próprio WhatsApp.", "Tem a troca de vencimento da fatura funcionando aqui. Quer ver?"],
                    acoes: [guia("Quero ver", "demo-flow", "Aqui você troca o vencimento. Testa aí!")]
                };
            }
        },
        {
            chaves: ["provedor", "fibra", "ipe$", "fatura", "boleto", "pix", "internet", "cpf", "isp"],
            resposta: function () {
                return {
                    textos: ["A Fibra Ipê é um provedor de mentirinha. O bot dela entrega a fatura em 2 mensagens, olha sua conexão, agenda mudança de endereço e acha uma fila com gente quando precisa."],
                    acoes: [guia("Me leva lá", "demo-loja", "Manda \"a net caiu\" no chat!")]
                };
            }
        },
        {
            chaves: ["comunica", "lidera", "mentoria", "mentor", "desafio", "documenta", "trabalho em equipe", "soft skill"],
            resposta: function () {
                return {
                    textos: [
                        "Liderar, para ele, é deixar o time andar sozinho: desafios de JavaScript com casos de provedor, decisões registradas e agentes de IA que já seguem o padrão do time."
                    ],
                    acoes: [guia("Ver como ele lidera", "comunicacao", "Olha só.")]
                };
            }
        },
        {
            chaves: ["demo", "testar", "teste", "exemplo", "funcionando", "na pratica", "lab$"],
            resposta: function () {
                return {
                    textos: ["Tem três aqui, todas de um provedor fictício: o bot de atendimento, a troca de vencimento com WhatsApp Flow e o agente que documenta o bot. Qual você quer ver?"],
                    acoes: [
                        guia("O bot", "demo-loja", "Escreve do seu jeito e olha o log!"),
                        guia("O Flow", "demo-flow", "Aqui você troca o vencimento. Testa aí!"),
                        guia("O agente", "demo-agente", "Escolhe uma alteração e gera a doc!")
                    ]
                };
            }
        },
        {
            chaves: ["processo", "como ele faz", "como funciona", "etapa", "passo a passo", "historia"],
            resposta: function () {
                return {
                    textos: ["Ele lê mensagem real, acha onde o NLP erra, propõe um modelo que classifica com poucos exemplos, pergunta o assunto logo de cara, põe guardrails e mede tudo. Eu mostro passo a passo."],
                    acoes: [guia("Me mostra", "nasce", "Rola devagar que eu conto.")]
                };
            }
        },
        {
            chaves: ["case", "cases", "projeto", "portfolio", "resultado", "entregas", "o que ja fez"],
            resposta: function () {
                return {
                    textos: ["Separei os cases dele: do agente premiado à migração de ambiente, com o que ele fez em cada um."],
                    acoes: [guia("Ver os cases", "cases", "Esses são os cases!")]
                };
            }
        },
        {
            chaves: ["linguage", "javascript", "js$", "node", "tecnologia", "stack", "ferramenta", "trabalha com", "usa$", "com o que"],
            resposta: function () {
                return {
                    textos: ["JavaScript e Node.js no dia a dia, APIs REST, WhatsApp, Grafana, Git. E na parte de IA: LLM, few-shot, structured output e agentes com Claude Code."],
                    sugestoes: ["O que é o Mund IA?", "Ver uma demo", "Contato"]
                };
            }
        },
        {
            chaves: ["o que ele faz", "o que faz", "quem e ele", "quem e o regis", "regis", "sobre", "trabalho dele", "chatbot", "bot$", "bots$"],
            resposta: function () {
                return {
                    textos: [
                        "Ele é Tech Lead de chatbots de WhatsApp para centenas de provedores de internet.",
                        "Hoje o foco é IA: trocar menus e NLP clássico por modelos que entendem contexto, decidindo com mensagem real, e usar agentes de IA no time com segurança."
                    ],
                    sugestoes: ["O que é o Mund IA?", "Ver uma demo", "Contato"]
                };
            }
        },
        {
            chaves: ["obrigad", "brigad", "valeu", "vlw", "show$", "top$", "massa", "legal", "incrivel"],
            resposta: function () {
                return { textos: ["Por nada! Se precisar, é só clicar em mim."], emocao: "feliz" };
            }
        },
        {
            chaves: ["tchau", "ate mais", "ate logo", "flw", "falou", "bye"],
            resposta: function () {
                return { textos: ["Até mais!"], fechar: true };
            }
        },
        {
            chaves: ["oi$", "ola$", "oie", "eai", "e ai", "bom dia", "boa tarde", "boa noite", "opa$", "salve", "hey", "hello"],
            resposta: function () {
                return { textos: ["Oi! Quer saber o que o Regis faz, ver uma demo ou pegar o contato?"] };
            }
        }
    ];

    // pedidos diretos de guia: "me leva até o bot", "mostra os cases"
    const VERBOS_GUIA = ["leva", "me leva", "mostra", "quero ver", "ir para", "ir pra", "vai para", "vai pra", "abre", "abrir"];
    const DESTINOS = [
        { chaves: ["bot", "provedor", "atendimento", "fatura"], id: "demo-loja", chegada: "Escreve do seu jeito e olha o log!" },
        { chaves: ["flow", "vencimento"], id: "demo-flow", chegada: "Aqui você troca o vencimento. Testa aí!" },
        { chaves: ["agente", "mund", "documenta"], id: "demo-agente", chegada: "Escolhe uma alteração e gera a doc!" },
        { chaves: ["demo", "lab"], id: "demos", chegada: "As demos estão aqui!" },
        { chaves: ["historia", "processo", "nasce", "llm", "nlp"], id: "nasce", chegada: "Rola devagar que eu conto." },
        { chaves: ["lidera", "time", "comunica"], id: "comunicacao", chegada: "Olha como ele trabalha com o time." },
        { chaves: ["case", "projeto"], id: "cases", chegada: "Esses são os cases!" },
        { chaves: ["sobre", "perfil"], id: "sobre", chegada: "Esse é o perfil dele." },
        { chaves: ["contato", "linkedin", "email"], id: "contato", chegada: "É por aqui!" },
        { chaves: ["inicio", "topo"], id: "inicio", chegada: "De volta ao começo!" }
    ];

    function entender(mensagem) {
        const texto = normalizar(mensagem);
        if (!texto) return null;

        if (VERBOS_GUIA.some(function (v) { return casa(texto, v); })) {
            const destino = DESTINOS.find(function (d) {
                return d.chaves.some(function (c) { return casa(texto, c); });
            });
            if (destino) return { textos: ["Bora! Vem comigo."], guiarJa: destino };
        }

        let melhor = null;
        let pontos = 0;
        INTENCOES.forEach(function (intencao) {
            let p = 0;
            intencao.chaves.forEach(function (c) {
                // frases (mais de uma palavra) valem mais que palavras soltas
                if (casa(texto, c)) p += c.indexOf(" ") !== -1 ? 2 : 1;
            });
            if (p > pontos) {
                pontos = p;
                melhor = intencao;
            }
        });
        if (melhor) return melhor.resposta(texto);

        return {
            textos: ["Hmm, essa eu não sei responder.", "Mas posso te contar o que ele faz, te levar até uma demo ou passar o contato."],
            emocao: "susto"
        };
    }

    // ---------- tela ----------
    function rolarParaFim() {
        conversa.scrollTop = conversa.scrollHeight;
    }

    function balao(texto, deQuem) {
        const el = document.createElement("div");
        el.className = "bit-msg " + (deQuem === "eu" ? "bit-meu" : "bit-dele");
        el.textContent = texto;
        conversa.appendChild(el);
        rolarParaFim();
        return el;
    }

    function digitando() {
        const el = document.createElement("div");
        el.className = "bit-msg bit-dele bit-digitando";
        el.setAttribute("aria-label", "Ping está digitando");
        el.innerHTML = "<i></i><i></i><i></i>";
        conversa.appendChild(el);
        rolarParaFim();
        status.textContent = "digitando…";
        return el;
    }

    function mostrarAcoes(acoes) {
        if (!acoes || !acoes.length) return;
        const linha = document.createElement("div");
        linha.className = "bit-acoes";
        acoes.forEach(function (a) {
            let el;
            if (a.tipo === "link") {
                el = document.createElement("a");
                el.href = a.href;
                el.target = "_blank";
                el.rel = "noopener";
            } else {
                el = document.createElement("button");
                el.type = "button";
                el.addEventListener("click", function () {
                    if (a.tipo === "pedido") {
                        if (window.Pedido) window.Pedido.abrir(a.preset);
                        return;
                    }
                    if (robo()) robo().guiar(a.id, a.chegada);
                });
            }
            el.className = "bit-acao";
            el.textContent = a.rotulo;
            linha.appendChild(el);
        });
        conversa.appendChild(linha);
        rolarParaFim();
    }

    function mostrarSugestoes(lista) {
        sugestoes.innerHTML = "";
        (lista || SUGESTOES_PADRAO).forEach(function (texto) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "bit-chip";
            b.textContent = texto;
            b.addEventListener("click", function () { enviar(texto); });
            sugestoes.appendChild(b);
        });
    }

    // truques: com o 3D ele dança de verdade; sem, comemora
    function fazerTruque(nome) {
        const r = robo();
        if (!r) return;
        if (nome === "soneca") {
            r.emocao("dormindo", 2600);
        } else if (nome === "danca" && window.Bit3D) {
            window.Bit3D.dancar(3400);
            r.emocao("feliz", 3400);
            if (window.Som) window.Som.tocar("festa");
        } else {
            r.comemorar();
        }
    }
    window.BitTruque = fazerTruque;

    // escreve as falas do Bit uma de cada vez, com "digitando" antes
    let fila = Promise.resolve();

    function responder(r) {
        fila = fila.then(function () {
            return new Promise(function (pronto) {
                let i = 0;
                function proxima() {
                    if (i >= r.textos.length) {
                        status.textContent = STATUS_PADRAO;
                        mostrarAcoes(r.acoes);
                        mostrarSugestoes(r.sugestoes);
                        if (r.emocao && robo()) robo().emocao(r.emocao, 1200);
                        if (r.truque) fazerTruque(r.truque);
                        if (r.guiarJa && robo()) {
                            const d = r.guiarJa;
                            setTimeout(function () { robo().guiar(d.id, d.chegada); }, 650);
                        }
                        if (r.fechar) setTimeout(function () { fechar(); }, 1200);
                        pronto();
                        return;
                    }
                    const texto = r.textos[i++];
                    const ponto = digitando();
                    const espera = Math.min(1300, 380 + texto.length * 11);
                    if (robo()) robo().falarBoca(espera + 300);
                    setTimeout(function () {
                        ponto.remove();
                        balao(texto, "bit");
                        setTimeout(proxima, 180);
                    }, espera);
                }
                proxima();
            });
        });
    }

    function enviar(texto) {
        texto = (texto || "").trim();
        if (!texto) return;
        balao(texto, "eu");
        sugestoes.innerHTML = "";
        const r = entender(texto);
        if (r) responder(r);
    }

    form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const texto = input.value;
        input.value = "";
        enviar(texto);
    });

    // ---------- abrir e fechar ----------
    let comecou = false;
    let timerFechar = null;

    function aberto() { return !painel.hidden && painel.classList.contains("aberto"); }

    function abrir() {
        clearTimeout(timerFechar);
        painel.hidden = false;
        // um quadro depois, para a transição de abertura rodar
        requestAnimationFrame(function () {
            requestAnimationFrame(function () { painel.classList.add("aberto"); });
        });
        if (robo()) robo().sentar(true);

        if (!comecou) {
            comecou = true;
            responder({
                textos: ["Oi! Eu sou o Ping, o roteador do Regis.", "Posso te contar o que ele faz, te levar até uma demo ou passar o contato. É só perguntar!"]
            });
        }
        // no celular, focar o campo abriria o teclado por cima de tudo
        if (comMouse) setTimeout(function () { input.focus(); }, 60);
        else botaoFechar.focus();
    }

    function fechar(semDevolverFoco) {
        painel.classList.remove("aberto");
        if (robo()) robo().sentar(false);
        timerFechar = setTimeout(function () { painel.hidden = true; }, 260);
        if (!semDevolverFoco && alvo) alvo.focus({ preventScroll: true });
    }

    function alternar() {
        if (aberto()) fechar();
        else abrir();
    }

    botaoFechar.addEventListener("click", function () { fechar(); });
    document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && aberto()) fechar();
    });

    window.BitChat = { abrir: abrir, fechar: fechar, alternar: alternar, aberto: aberto };
})();
