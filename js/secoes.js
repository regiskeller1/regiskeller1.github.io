// =========================================================
// Seções: perfil em forma de objeto e escala das prévias dos sites.
// =========================================================
(function () {
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function quandoAparecer(el, fazer) {
        if (!el) return;
        const obs = new IntersectionObserver(function (entradas) {
            if (entradas[0].isIntersecting) {
                obs.disconnect();
                fazer();
            }
        }, { threshold: 0.3 });
        obs.observe(el);
    }

    // =====================================================
    // 1. Perfil: const regis = { ... }
    // =====================================================
    const perfil = document.getElementById("perfil");

    function t(texto) { return '<span class="p-texto">"' + texto + '"</span>'; }
    function p(texto) { return '<span class="p-pont">' + texto + "</span>"; }
    function chave(nome) { return '<span class="p-chave">' + nome + "</span>" + p(": "); }
    function lista(itens) {
        return p("[") + itens.map(t).join(p(", ")) + p("]");
    }

    // Cada linha: { html, nivel } ou um grupo que abre e fecha.
    const LINHAS = [
        { nivel: 0, html: '<span class="p-kw">const</span> <span class="p-nome">regis</span> ' + p("= {") },
        { nivel: 1, html: chave("cargo") + t("Chatbot Developer V · Tech Lead") + p(",") },
        { nivel: 1, html: chave("empresa") + t("Mundiale, BSP oficial do WhatsApp") + p(",") },
        { nivel: 1, html: chave("time") + t("8 devs em 4 times") + p(",") },
        {
            grupo: "faz", abre: "{", fecha: "},", resumo: "4 coisas",
            filhos: [
                chave("bots") + t("vendas e atendimento de centenas de provedores no WhatsApp") + p(","),
                chave("ia") + t("mensagens reais analisadas e classificação com poucos exemplos proposta no lugar do NLP clássico") + p(","),
                chave("agentes") + t("Claude Code no time, com guardrails, skills e testes") + p(","),
                chave("escala") + t("mudanças em massa com rollout em etapas, backup e reversão")
            ]
        },
        {
            grupo: "comoTrabalho", abre: "[", fecha: "],", resumo: "4 etapas",
            filhos: [
                '<span class="p-com">// o que o cliente escreve de verdade, não o que a gente acha</span>',
                t("ler mensagem real") + p(","),
                '<span class="p-com">// moqups, caminhos, exceções e a hora de chamar uma pessoa</span>',
                t("desenhar") + p(","),
                '<span class="p-com">// homologação antes de produção, sempre com jeito de desfazer</span>',
                t("publicar com segurança") + p(","),
                '<span class="p-com">// Grafana, FCR e o que o cliente respondeu na pesquisa</span>',
                t("medir")
            ]
        },
        { nivel: 1, html: chave("stack") + lista(["JavaScript", "Node.js", "APIs REST", "Grafana"]) + p(",") },
        { nivel: 1, html: chave("ia") + lista(["LLM", "NLP", "Claude Code", "MCP"]) + p(",") },
        { nivel: 1, html: chave("premio") + t("Mund IA, 2ª edição") + p(",") },
        { nivel: 1, html: chave("base") + t("Ribeirão Preto") },
        { nivel: 0, html: p("};") }
    ];

    function linha(html, nivel) {
        const div = document.createElement("div");
        div.className = "p-linha";
        div.style.setProperty("--nivel", nivel);
        div.innerHTML = html;
        return div;
    }

    function montarPerfil() {
        const visiveis = [];

        LINHAS.forEach(function (item) {
            if (!item.grupo) {
                const l = linha(item.html, item.nivel);
                perfil.appendChild(l);
                visiveis.push(l);
                return;
            }

            // cabeçalho clicável: ▸ faz: { … 4 coisas },
            const cabeca = linha("", 1);
            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "p-abrir";
            botao.setAttribute("aria-expanded", "false");
            botao.innerHTML = '<span class="p-seta">▸</span>' + chave(item.grupo) + p(item.abre);
            const resumo = document.createElement("span");
            resumo.className = "p-resumo";
            resumo.textContent = " … " + item.resumo + " " + item.fecha;
            cabeca.appendChild(botao);
            cabeca.appendChild(resumo);

            const grupo = document.createElement("div");
            grupo.className = "p-grupo";
            grupo.hidden = true;
            item.filhos.forEach(function (html, i) {
                const l = linha(html, 2);
                l.style.setProperty("--i", i);
                grupo.appendChild(l);
            });
            const fecha = linha(p(item.fecha), 1);
            fecha.style.setProperty("--i", item.filhos.length);
            grupo.appendChild(fecha);

            botao.addEventListener("click", function () {
                const aberto = botao.getAttribute("aria-expanded") === "true";
                botao.setAttribute("aria-expanded", String(!aberto));
                grupo.hidden = aberto;
                resumo.hidden = !aberto;
            });

            perfil.appendChild(cabeca);
            perfil.appendChild(grupo);
            visiveis.push(cabeca);
        });

        return visiveis;
    }

    if (perfil) {
        const linhas = montarPerfil();
        const cursor = document.createElement("span");
        cursor.className = "p-cursor";

        if (semMovimento) {
            linhas.forEach(function (l) { l.classList.add("vis"); });
            linhas[linhas.length - 1].appendChild(cursor);
        } else {
            // o robô "digita" o objeto quando a seção aparece
            quandoAparecer(perfil, function () {
                linhas.forEach(function (l, i) {
                    setTimeout(function () {
                        l.classList.add("vis");
                        l.appendChild(cursor);
                    }, 350 + i * 110);
                });
            });
        }
    }

    // =====================================================
    // 2. Prévias dos sites: iframe de 1280px encolhido
    // =====================================================
    const previas = document.querySelectorAll(".projeto-previa");

    function ajustarPrevias() {
        previas.forEach(function (el) {
            el.style.setProperty("--escala", (el.clientWidth / 1280).toFixed(4));
        });
    }

    if (previas.length) {
        ajustarPrevias();
        if (window.ResizeObserver) {
            const ro = new ResizeObserver(ajustarPrevias);
            previas.forEach(function (el) { ro.observe(el); });
        } else {
            window.addEventListener("resize", ajustarPrevias);
        }
    }
})();
