// =========================================================
// Comunicação: três frentes (cliente, documentação, time)
// No computador a seção fica presa: a rolagem acende uma frente por vez
// e monta o exemplo dela ao lado. Clicar numa frente leva até ela.
// No celular, ou com "reduzir movimento", vira abas: toca e troca.
// =========================================================
(function () {
    const secao = document.getElementById("comunicacao");
    const lista = document.getElementById("frentes");
    const resultado = document.getElementById("comunica-resultado");
    if (!secao || !lista) return;

    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frentes = Array.prototype.slice.call(lista.querySelectorAll(".frente"));
    const botoes = frentes.map(function (f) { return f.querySelector("button"); });
    const telas = Array.prototype.slice.call(secao.querySelectorAll(".ctela"));
    const N = telas.length;
    const itens = telas.map(function (tela) {
        return Array.prototype.map.call(tela.querySelectorAll("[data-em]"), function (el) {
            return { el: el, em: parseFloat(el.getAttribute("data-em")) || 0, on: false };
        });
    });

    function limitar(v, min, max) { return Math.max(min, Math.min(max, v)); }
    function topoNaPagina(el) {
        let y = 0;
        while (el) {
            y += el.offsetTop;
            el = el.offsetParent;
        }
        return y;
    }

    let modo = null;
    let topo = 0;
    let curso = 1;
    let atual = -1;
    let falou = false;
    let ultimoP = null;

    function medir() {
        topo = topoNaPagina(secao);
        curso = Math.max(1, secao.offsetHeight - window.innerHeight);
        ultimoP = null;
    }

    function mostrar(i) {
        if (i === atual) return;
        const anterior = atual;
        atual = i;
        telas.forEach(function (t, k) {
            t.classList.toggle("atual", k === i);
            t.classList.toggle("saiu", k < i);
        });
        frentes.forEach(function (f, k) {
            f.classList.toggle("atual", k === i);
            f.classList.toggle("feita", k < i);
            botoes[k].setAttribute("aria-pressed", k === i ? "true" : "false");
        });
        if (anterior >= 0 && i > anterior && modo === "preso" && window.Som) window.Som.tocar("bloco");
    }

    function montar(k, t) {
        itens[k].forEach(function (item) {
            const on = t > item.em;
            if (on !== item.on) {
                item.on = on;
                item.el.classList.toggle("on", on);
            }
        });
    }

    function decidirModo() {
        const novo = semMovimento || window.innerWidth < 900 ? "abas" : "preso";
        if (novo === modo) {
            medir();
            return;
        }
        modo = novo;
        secao.classList.toggle("comunica-presa", modo === "preso");
        medir();
        if (modo === "abas") {
            itens.forEach(function (_, k) { montar(k, 1.01); });
            if (resultado) resultado.classList.add("vis");
            atual = -1;
            mostrar(0);
        }
    }

    // ---------- computador: a rolagem conduz ----------
    function atualizar() {
        if (modo !== "preso") return;
        const p = (window.scrollY - topo) / curso;
        if (p === ultimoP) return;
        ultimoP = p;

        const f = limitar(p, 0, 1) * N;
        const i = Math.min(N - 1, Math.floor(f));
        mostrar(i);

        // a tela atual se monta; as que já passaram ficam completas
        for (let k = 0; k < N; k++) {
            if (k < i) montar(k, 1.01);
            else if (k > i) montar(k, 0);
            else montar(k, limitar((f - i) / 0.75 + 0.05, 0, 1.01));
        }

        const fim = p > 0.92;
        if (resultado) resultado.classList.toggle("vis", fim);
        if (fim && p < 1.2 && !falou) {
            falou = true;
            if (window.Robo) {
                window.Robo.emocao("feliz", 1600);
                window.Robo.falar("Conversa boa dá nisso.", 2400, true);
            }
        }
        if (p < 0.5) falou = false;
    }

    // clicar numa frente: no computador rola até ela, no celular troca a aba
    botoes.forEach(function (b, k) {
        b.addEventListener("click", function () {
            if (modo === "abas") {
                mostrar(k);
                return;
            }
            const y = topo + curso * ((k + 0.72) / N);
            if (window.rolarPara) window.rolarPara(y);
            else window.scrollTo({ top: y, behavior: "smooth" });
        });
    });

    function quadro() {
        atualizar();
        requestAnimationFrame(quadro);
    }

    decidirModo();
    if (modo === "preso") mostrar(0);
    window.addEventListener("resize", decidirModo);
    window.addEventListener("load", medir);
    if (document.fonts) document.fonts.ready.then(medir);
    if (window.ResizeObserver) new ResizeObserver(medir).observe(document.body);
    requestAnimationFrame(quadro);
})();
