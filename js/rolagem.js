// =========================================================
// Rolagem
// 1. Inércia com Lenis (se carregou do CDN e não há "reduzir movimento").
//    O toque no celular continua nativo. Caixas com rolagem própria
//    (conversas, log, chat do Bit) ficam de fora.
// 2. window.rolarPara(y): usado pelos links internos e pelo Bit.
// 3. Trilha: o progresso da página desenhado como um fluxo de blocos.
// =========================================================
(function () {
    const raiz = document.documentElement;
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ALTURA_TOPO = 72; // mesmo valor do scroll-padding-top

    function limitar(v, min, max) { return Math.max(min, Math.min(max, v)); }
    function topoNaPagina(el) {
        let y = 0;
        while (el) {
            y += el.offsetTop;
            el = el.offsetParent;
        }
        return y;
    }

    // partes da página (trilha e nome que aparece na transição)
    const PARTES = [
        { id: "inicio", rotulo: "Início" },
        { id: "manifesto", rotulo: "Manifesto" },
        { id: "sobre", rotulo: "Sobre" },
        { id: "nasce", rotulo: "Processo" },
        { id: "demos", rotulo: "Demos" },
        { id: "comunicacao", rotulo: "Comunicação" },
        { id: "projetos", rotulo: "Projetos" },
        { id: "contato", rotulo: "Contato" }
    ].filter(function (p) { return document.getElementById(p.id); });

    // ---------- Lenis ----------
    const CAIXAS_COM_ROLAGEM = ".cel-conversa, .log, .flow-corpo, .bit-conversa";
    document.querySelectorAll(CAIXAS_COM_ROLAGEM).forEach(function (el) {
        el.setAttribute("data-lenis-prevent", "");
    });

    let lenis = null;
    if (!semMovimento && typeof window.Lenis === "function") {
        try {
            lenis = new window.Lenis({
                lerp: 0.09,
                smoothWheel: true,
                wheelMultiplier: 1,
                prevent: function (no) {
                    return !!(no && no.closest && no.closest(CAIXAS_COM_ROLAGEM));
                }
            });
            raiz.classList.add("com-inercia");
            const passo = function (t) {
                lenis.raf(t);
                requestAnimationFrame(passo);
            };
            requestAnimationFrame(passo);
        } catch (e) {
            lenis = null;
        }
    }

    // janela por cima (pedido): a página para de rolar por trás
    window.travarRolagem = function (travar) {
        if (lenis) {
            if (travar) lenis.stop();
            else lenis.start();
        }
        raiz.classList.toggle("rolagem-travada", !!travar);
    };

    window.rolarPara = function (destino) {
        const y = typeof destino === "number" ? destino : topoNaPagina(destino) - ALTURA_TOPO;
        if (lenis) {
            lenis.scrollTo(Math.max(0, y), { duration: 1.5, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
        } else {
            window.scrollTo({ top: Math.max(0, y), behavior: semMovimento ? "auto" : "smooth" });
        }
    };

    // ---------- transição: o Bit puxa uma cortina e troca a seção ----------
    // Fase A: voa até a borda direita. Fase B: atravessa para a esquerda e a
    // cortina vem atrás dele. Fase C: a página pula por trás. Fase D: volta
    // da esquerda para a direita e a cortina recolhe, revelando a seção nova.
    const cortina = document.createElement("div");
    cortina.className = "cortina";
    cortina.setAttribute("aria-hidden", "true");
    cortina.innerHTML = '<span class="cortina-rotulo"></span><i class="cortina-borda"></i>';
    document.body.appendChild(cortina);
    const cortinaRotulo = cortina.querySelector(".cortina-rotulo");
    const cortinaBorda = cortina.querySelector(".cortina-borda");
    let emTransicao = false;

    function suaveIO(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

    function pularPara(y) {
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo({ top: y, behavior: "instant" });
    }

    function focar(alvo) {
        if (!alvo.hasAttribute("tabindex")) alvo.setAttribute("tabindex", "-1");
        alvo.focus({ preventScroll: true });
    }

    function transicao(alvo, rotulo) {
        const bit = window.Robo;
        const destino = alvo.id === "inicio" ? 0 : Math.max(0, topoNaPagina(alvo) - ALTURA_TOPO);
        if (semMovimento || !bit || emTransicao || Math.abs(destino - window.scrollY) < window.innerHeight * 0.6) {
            window.rolarPara(destino);
            return;
        }
        emTransicao = true;
        if (window.BitChat && window.BitChat.aberto()) window.BitChat.fechar(true);
        if (lenis) lenis.stop();
        if (window.Som) window.Som.tocar("vento");

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const de = bit.posicao();
        const escala = vw < 700 ? 0.45 : 0.62;
        const meio = vh * 0.5;
        const A = 300, B = 560, C = 260, D = 620;
        const t0 = performance.now();
        let pulou = false;
        let acabou = false;

        cortinaRotulo.textContent = rotulo;
        cortina.classList.add("ativa");
        cortina.style.clipPath = "inset(0 0 0 100%)";

        function cobrir(x) {
            const corte = Math.max(0, Math.min(vw, x));
            cortina.style.clipPath = "inset(0 0 0 " + corte.toFixed(1) + "px)";
            cortinaBorda.style.transform = "translateX(" + corte.toFixed(1) + "px)";
        }

        bit.conduzir(function (agora) {
            const t = agora - t0;
            let x;
            let y;
            if (t < A) {
                const p = suaveIO(t / A);
                x = de.x + (vw - 70 - de.x) * p;
                y = de.y + (meio - de.y) * p;
            } else if (t < A + B) {
                const p = suaveIO((t - A) / B);
                x = (vw - 70) + (-110 - (vw - 70)) * p;
                y = meio - Math.sin(p * Math.PI) * 50;
                cobrir(x);
                cortinaRotulo.style.opacity = Math.max(0, (p - 0.5) * 2).toFixed(2);
            } else if (t < A + B + C) {
                x = -110;
                y = meio;
                cobrir(0);
                cortinaRotulo.style.opacity = "1";
                if (!pulou) {
                    pulou = true;
                    pularPara(destino);
                }
            } else if (t < A + B + C + D) {
                const p = suaveIO((t - A - B - C) / D);
                x = -110 + (vw + 110 - -110) * p;
                y = meio + Math.sin(p * Math.PI) * 50;
                cobrir(x);
                cortinaRotulo.style.opacity = Math.max(0, 1 - p * 1.6).toFixed(2);
            } else {
                x = vw + 110;
                y = meio;
                if (!acabou) {
                    acabou = true;
                    cortina.classList.remove("ativa");
                    cortina.style.clipPath = "inset(0 0 0 100%)";
                    setTimeout(function () {
                        bit.conduzir(null);
                        if (lenis) lenis.start();
                        emTransicao = false;
                        focar(alvo);
                    }, 0);
                }
            }
            return { x: x, y: y, s: escala };
        });
    }

    // links internos (#secao): os do menu e da trilha usam a transição,
    // os outros só rolam
    document.addEventListener("click", function (ev) {
        const link = ev.target.closest && ev.target.closest('a[href^="#"]');
        if (!link || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey) return;
        const id = link.getAttribute("href").slice(1);
        const alvo = id ? document.getElementById(id) : null;
        if (!alvo) return;
        ev.preventDefault();
        history.replaceState(null, "", "#" + id);
        if (link.closest(".topo, .trilha")) {
            const parte = PARTES.find(function (p) { return p.id === id; });
            transicao(alvo, parte ? parte.rotulo : link.textContent.trim());
        } else {
            window.rolarPara(id === "inicio" ? 0 : alvo);
        }
    });

    // botões que pedem para o Bit guiar (ex.: fim do "Como um bot nasce")
    document.addEventListener("click", function (ev) {
        const botao = ev.target.closest && ev.target.closest("[data-guiar]");
        if (!botao) return;
        const id = botao.getAttribute("data-guiar");
        if (window.Robo) window.Robo.guiar(id, "Aqui! Manda um oi no chat.");
        else window.rolarPara(document.getElementById(id));
    });

    // ---------- trilha de blocos ----------
    const trilha = document.getElementById("trilha");
    if (!trilha || !PARTES.length) return;

    const itens = [];
    PARTES.forEach(function (parte, i) {
        if (i > 0) {
            const fio = document.createElement("i");
            fio.className = "trilha-fio";
            fio.setAttribute("aria-hidden", "true");
            trilha.appendChild(fio);
            itens[i - 1].fio = fio;
        }
        const a = document.createElement("a");
        a.className = "trilha-bloco";
        a.href = "#" + parte.id;
        a.innerHTML = '<span class="trilha-rotulo">' + parte.rotulo + "</span>";
        a.setAttribute("aria-label", parte.rotulo);
        trilha.appendChild(a);
        itens.push({ el: a, alvo: document.getElementById(parte.id), fio: null, topo: 0 });
    });

    function medir() {
        itens.forEach(function (item) { item.topo = topoNaPagina(item.alvo); });
        const topo = document.querySelector(".topo");
        if (topo) raiz.style.setProperty("--topo-h", topo.offsetHeight + "px");
    }

    let atual = -1;

    function atualizar() {
        const linha = window.scrollY + window.innerHeight * 0.45;
        const fim = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
        let indice = 0;
        itens.forEach(function (item, i) { if (item.topo <= linha) indice = i; });
        if (fim) indice = itens.length - 1;

        itens.forEach(function (item, i) {
            if (item.fio) {
                const proximo = itens[i + 1];
                const f = fim ? 1 : limitar((linha - item.topo) / Math.max(1, proximo.topo - item.topo), 0, 1);
                item.fio.style.setProperty("--f", f.toFixed(3));
            }
        });

        if (indice !== atual) {
            atual = indice;
            itens.forEach(function (item, i) {
                item.el.classList.toggle("passou", i < indice);
                item.el.classList.toggle("atual", i === indice);
                if (i === indice) item.el.setAttribute("aria-current", "true");
                else item.el.removeAttribute("aria-current");
            });
        }
    }

    medir();
    atualizar();
    window.addEventListener("scroll", atualizar, { passive: true });
    window.addEventListener("resize", function () { medir(); atualizar(); });
    window.addEventListener("load", function () { medir(); atualizar(); });
    if (window.ResizeObserver) new ResizeObserver(function () { medir(); atualizar(); }).observe(document.body);
    requestAnimationFrame(function () { trilha.classList.add("pronta"); });
})();
