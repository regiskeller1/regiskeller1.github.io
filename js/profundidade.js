// =========================================================
// Profundidade: a "câmera" desce pelo site.
// Cada [data-camada] vem do fundo (zoom + inclinação) ao entrar
// e recua um pouco ao sair. O fundo anda em velocidades diferentes.
// Só mexe em transform/opacity e desliga com "reduzir movimento".
// =========================================================
(function () {
    const raiz = document.documentElement;
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---------- título palavra por palavra (abertura do site) ----------
    const titulo = document.getElementById("titulo");
    if (titulo && !semMovimento) {
        const palavras = titulo.textContent.trim().split(/\s+/);
        titulo.setAttribute("aria-label", titulo.textContent.trim());
        titulo.innerHTML = "";
        palavras.forEach(function (p, i) {
            const s = document.createElement("span");
            s.className = "palavra";
            s.style.setProperty("--i", i);
            s.setAttribute("aria-hidden", "true");
            s.textContent = p;
            titulo.appendChild(s);
            if (i < palavras.length - 1) titulo.appendChild(document.createTextNode(" "));
        });
    }

    if (semMovimento) return;
    raiz.classList.add("com-profundidade");

    // ---------- camadas ----------
    const camadas = Array.prototype.map.call(document.querySelectorAll("[data-camada]"), function (el) {
        return { el: el, e: 0, s: 0, alvoE: 0, alvoS: 0 };
    });
    const heroConteudo = document.querySelector(".hero-conteudo");
    const piso = document.querySelector(".piso");
    // o título não some junto: as letras são sugadas pelo Bit (narrativa.js)
    const heroSomem = Array.prototype.slice.call(document.querySelectorAll(".hero .rotulo, .hero-texto, .hero-acoes"));

    function limitar(v) { return Math.max(0, Math.min(1, v)); }
    function suavizar(t) { return 1 - Math.pow(1 - t, 2); }

    // Posição no layout, sem o transform (offsetTop ignora transform;
    // getBoundingClientRect mediria o próprio efeito e faria tremer).
    function topoNaPagina(el) {
        let y = 0;
        while (el) {
            y += el.offsetTop;
            el = el.offsetParent;
        }
        return y;
    }

    function posicionar() {
        camadas.forEach(function (c) {
            c.topo = topoNaPagina(c.el);
            c.altura = c.el.offsetHeight;
        });
    }

    function medir() {
        const vh = window.innerHeight;
        const rolagemMaxima = document.documentElement.scrollHeight - vh;

        camadas.forEach(function (c) {
            const topo = c.topo - window.scrollY;
            const base = topo + c.altura;

            // No fim da página o último bloco não sobe até 25% da tela:
            // encurta o percurso para ele terminar de chegar quando a rolagem acaba.
            const topoNoFim = c.topo - rolagemMaxima;
            const percurso = Math.max(1, Math.min(vh * 0.75, vh - topoNoFim));

            // entra: do pé da tela até 25% de altura
            c.alvoE = suavizar(limitar((vh - topo) / percurso));
            // sai: quando a base passa de 22% do topo
            c.alvoS = limitar((vh * 0.22 - base) / (vh * 0.5));
        });
    }

    let rolagem = window.scrollY;
    let rolagemSuave = rolagem;
    let rodando = false;

    function quadro() {
        rolagemSuave += (rolagem - rolagemSuave) * 0.14;
        if (Math.abs(rolagem - rolagemSuave) < 0.3) rolagemSuave = rolagem;
        raiz.style.setProperty("--rolagem", rolagemSuave.toFixed(1));

        let parado = rolagemSuave === rolagem;

        camadas.forEach(function (c) {
            // mola simples: chega perto do alvo a cada quadro
            c.e += (c.alvoE - c.e) * 0.12;
            c.s += (c.alvoS - c.s) * 0.12;
            if (Math.abs(c.alvoE - c.e) < 0.001) c.e = c.alvoE;
            if (Math.abs(c.alvoS - c.s) < 0.001) c.s = c.alvoS;
            if (c.e !== c.alvoE || c.s !== c.alvoS) parado = false;
            c.el.style.setProperty("--e", c.e.toFixed(4));
            c.el.style.setProperty("--s", c.s.toFixed(4));
        });

        // hero: afasta e some enquanto a câmera desce
        const vh = window.innerHeight;
        const p = limitar(rolagemSuave / (vh * 0.85));
        if (heroConteudo) {
            heroConteudo.style.transform = "translate3d(0," + (p * -60).toFixed(1) + "px,0) scale(" + (1 - p * 0.12).toFixed(4) + ")";
            const opacidade = (1 - p * 1.1).toFixed(3);
            heroSomem.forEach(function (el) { el.style.opacity = opacidade; });
            if (!raiz.classList.contains("letras-sugadas") && titulo) titulo.style.opacity = opacidade;
        }
        if (piso) {
            piso.style.transform = "translate3d(0," + (p * 120).toFixed(1) + "px,0)";
            piso.style.opacity = (1 - p).toFixed(3);
        }

        if (parado) {
            rodando = false;
            return;
        }
        requestAnimationFrame(quadro);
    }

    function acordar() {
        rolagem = window.scrollY;
        medir();
        if (!rodando) {
            rodando = true;
            requestAnimationFrame(quadro);
        }
    }

    function reposicionar() {
        posicionar();
        acordar();
    }

    window.addEventListener("scroll", acordar, { passive: true });
    window.addEventListener("resize", reposicionar);
    window.addEventListener("load", reposicionar);
    if (document.fonts) document.fonts.ready.then(reposicionar);
    if (window.ResizeObserver) new ResizeObserver(reposicionar).observe(document.body);
    reposicionar();

    // ---------- inclinação 3D nos cartões de projeto (só com mouse) ----------
    if (!window.matchMedia("(pointer: fine)").matches) return;

    document.querySelectorAll(".inclina").forEach(function (el) {
        el.addEventListener("pointermove", function (ev) {
            const r = el.getBoundingClientRect();
            const x = (ev.clientX - r.left) / r.width;
            const y = (ev.clientY - r.top) / r.height;
            el.classList.add("mexendo");
            el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
            el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
            el.style.transform = "perspective(900px) rotateX(" + ((0.5 - y) * 7).toFixed(2) + "deg) rotateY(" + ((x - 0.5) * 9).toFixed(2) + "deg) translateZ(6px)";
        });
        el.addEventListener("pointerleave", function () {
            el.classList.remove("mexendo");
            el.style.transform = "";
        });
    });
})();
