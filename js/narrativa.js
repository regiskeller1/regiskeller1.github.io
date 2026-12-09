// =========================================================
// Narrativa da rolagem
// 1. Letras do título: ao descer, o feixe do Bit suga uma a uma
//    (as mais perto primeiro). Subindo, ele devolve.
// 2. Manifesto: a frase fica presa na tela e acende palavra por palavra.
// 3. "Como um bot nasce": a seção prende e corre na horizontal, uma cena
//    por tela. Cada cena se monta com a rolagem, a linha do tempo
//    embaixo acompanha e o Bit voa até cada cena.
// Tudo é guiado pela posição da rolagem (vai e volta junto).
// =========================================================
(function () {
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function limitar(v, min, max) { return Math.max(min, Math.min(max, v)); }
    function suave(t) { return t * t * (3 - 2 * t); }
    function robo() { return window.Robo || null; }

    function posNaPagina(el, ate) {
        let x = 0;
        let y = 0;
        while (el && el !== ate) {
            x += el.offsetLeft;
            y += el.offsetTop;
            el = el.offsetParent;
        }
        return { x: x, y: y };
    }

    // =====================================================
    // 1. LETRAS SUGADAS PELO FEIXE
    // =====================================================
    const titulo = document.getElementById("titulo");
    const heroConteudo = document.querySelector(".hero-conteudo");
    let letras = [];

    if (titulo && heroConteudo && !semMovimento && titulo.querySelector(".palavra")) {
        titulo.querySelectorAll(".palavra").forEach(function (palavra) {
            const texto = palavra.textContent;
            palavra.textContent = "";
            Array.from(texto).forEach(function (ch) {
                const s = document.createElement("span");
                s.className = "letra";
                s.textContent = ch;
                palavra.appendChild(s);
            });
        });
        letras = Array.prototype.map.call(titulo.querySelectorAll(".letra"), function (el) {
            return { el: el, giro: (Math.random() - 0.5) * 320, rx: 0, ry: 0, ordem: 0 };
        });
        document.documentElement.classList.add("letras-sugadas");
    }

    function medirLetras() {
        if (!letras.length) return;
        letras.forEach(function (l) {
            // posição dentro do .hero-conteudo, sem transform
            const p = posNaPagina(l.el, heroConteudo);
            l.rx = p.x + l.el.offsetWidth / 2;
            l.ry = p.y + l.el.offsetHeight / 2;
        });

        // ordem: as letras mais perto do robô vão primeiro
        const base = posNaPagina(heroConteudo, null);
        const r = robo() ? robo().topo() : { x: window.innerWidth, y: window.innerHeight / 2 };
        const dist = letras.map(function (l) {
            return Math.hypot(base.x + l.rx - r.x, base.y + l.ry - r.y);
        });
        const min = Math.min.apply(null, dist);
        const max = Math.max.apply(null, dist);
        letras.forEach(function (l, i) { l.ordem = (dist[i] - min) / Math.max(1, max - min); });
    }

    let letrasEstado = "";

    function atualizarLetras() {
        if (!letras.length) return;
        const vh = window.innerHeight;
        const q = limitar(window.scrollY / (vh * 0.75), 0, 1);
        const b = robo();

        // feixe ligado enquanto suga (no celular o robô fica em cima do título: sem feixe)
        if (b) b.feixe(window.innerWidth >= 900 && q > 0.03 && q < 0.9);

        if (q === 0) {
            if (letrasEstado !== "repouso") {
                letras.forEach(function (l) { l.el.style.transform = ""; l.el.style.opacity = ""; });
                letrasEstado = "repouso";
            }
            return;
        }
        if (q === 1) {
            if (letrasEstado !== "fim") {
                letras.forEach(function (l) { l.el.style.opacity = "0"; });
                letrasEstado = "fim";
            }
            return;
        }
        letrasEstado = "";

        const r = b ? b.posicao() : { x: window.innerWidth * 0.8, y: vh * 0.4, s: 1 };
        const alvoX = r.x;
        const alvoY = r.y - 20 * r.s;
        // o .hero-conteudo também anda e encolhe (profundidade.js): compensa
        const c = heroConteudo.getBoundingClientRect();
        const k = c.width / Math.max(1, heroConteudo.offsetWidth);

        letras.forEach(function (l) {
            const t = limitar((q - l.ordem * 0.55) / 0.45, 0, 1);
            if (t === 0) {
                if (l.el.style.transform) {
                    l.el.style.transform = "";
                    l.el.style.opacity = "";
                }
                return;
            }
            const e = t * t; // acelera ao ser puxada
            const bx = c.left + l.rx * k;
            const by = c.top + l.ry * k;
            const dx = (alvoX - bx) / k * e;
            const dy = (alvoY - by) / k * e;
            l.el.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) rotate(" +
                (l.giro * e).toFixed(1) + "deg) scale(" + (1 - 0.85 * e).toFixed(3) + ")";
            l.el.style.opacity = (1 - limitar((e - 0.7) / 0.3, 0, 1)).toFixed(3);
        });
    }

    // =====================================================
    // 2. MANIFESTO
    // =====================================================
    const manifesto = document.getElementById("manifesto");
    const frase = document.getElementById("manifesto-frase");
    let palavrasM = [];
    let manifestoTopo = 0;
    let manifestoCurso = 1;
    let ouviu = false;

    if (manifesto && frase) {
        const completo = frase.textContent.trim().replace(/\s+/g, " ");
        const visual = document.createElement("span");
        visual.setAttribute("aria-hidden", "true");

        Array.from(frase.childNodes).forEach(function (no) {
            const rosa = no.nodeType === 1;
            no.textContent.split(/(\s+)/).forEach(function (parte) {
                if (!parte) return;
                if (/^\s+$/.test(parte)) {
                    if (visual.childNodes.length) visual.appendChild(document.createTextNode(" "));
                    return;
                }
                const s = document.createElement("span");
                s.className = "mpal" + (rosa ? " ambar" : "");
                s.textContent = parte;
                visual.appendChild(s);
            });
        });

        // leitores de tela leem a frase inteira, uma vez
        const leitor = document.createElement("span");
        leitor.className = "so-leitor";
        leitor.textContent = completo;
        frase.textContent = "";
        frase.appendChild(leitor);
        frase.appendChild(visual);

        palavrasM = Array.prototype.map.call(visual.querySelectorAll(".mpal"), function (el) {
            return { el: el, l: -1 };
        });
        if (semMovimento) manifesto.classList.add("estatico");
    }

    function medirManifesto() {
        if (!manifesto) return;
        manifestoTopo = posNaPagina(manifesto, null).y;
        manifestoCurso = Math.max(1, manifesto.offsetHeight - window.innerHeight);
    }

    function atualizarManifesto() {
        if (!palavrasM.length || semMovimento) return;
        const p = (window.scrollY - manifestoTopo) / manifestoCurso;
        const n = palavrasM.length;
        const aceso = limitar((p - 0.04) / 0.74, 0, 1) * (n + 0.8);

        palavrasM.forEach(function (w, i) {
            const l = Math.round(limitar(aceso - i, 0, 1) * 100) / 100;
            if (l !== w.l) {
                w.l = l;
                w.el.style.setProperty("--l", l);
            }
        });

        // a frase fala de robô... e o Bit está ouvindo
        if (p > 0.84 && p < 1.1 && !ouviu) {
            ouviu = true;
            const b = robo();
            if (b) {
                b.emocao("susto", 900);
                b.falar("Ei, eu ouvi isso!", 2600, true);
            }
        }
        if (p < 0.3) ouviu = false;
    }

    // =====================================================
    // 3. COMO UM BOT NASCE
    // =====================================================
    // Uma cena por tela. A câmera para em cada cena enquanto ela se
    // monta (itens com data-em entre 0 e 1) e depois desliza para a próxima.
    const nasce = document.getElementById("nasce");
    const janela = document.getElementById("nasce-janela");
    const trilho = document.getElementById("nasce-trilho");
    const linha = document.getElementById("nasce-linha");
    const cenas = trilho ? Array.prototype.slice.call(trilho.querySelectorAll(".cena")) : [];
    const N = Math.max(0, cenas.length - 1); // a última é o convite para a demo
    const marcos = linha ? Array.prototype.slice.call(linha.children) : [];
    const PARADA = 0.58; // fração de cada trecho em que a câmera fica parada

    const pecas = cenas.map(function (cena) {
        return {
            cena: cena,
            visual: cena.querySelector(".cena-visual") || cena.querySelector(".cena-texto"),
            fala: cena.getAttribute("data-fala"),
            itens: Array.prototype.map.call(cena.querySelectorAll("[data-em]"), function (el) {
                return { el: el, em: parseFloat(el.getAttribute("data-em")) || 0, on: false };
            }),
            contas: Array.prototype.map.call(cena.querySelectorAll("[data-conta]"), function (el) {
                return { el: el, alvo: parseInt(el.getAttribute("data-conta"), 10) || 0, v: -1 };
            })
        };
    });

    let nasceTopo = 0;
    let nasceCurso = 1;
    let nasceAtiva = false;
    let indiceRobo = -1;
    let comemorou = false;
    let ultimoA = null;

    function medirNasce() {
        if (!nasce || !N) return;
        nasce.style.setProperty("--passos", N);
        nasceTopo = posNaPagina(nasce, null).y;
        nasceCurso = Math.max(1, nasce.offsetHeight - window.innerHeight);
        ultimoA = null;
    }

    // monta a cena até o ponto t (0 a 1); volta junto se a rolagem subir
    function montarCena(peca, t) {
        peca.itens.forEach(function (item) {
            const on = t > item.em;
            if (on !== item.on) {
                item.on = on;
                item.el.classList.toggle("on", on);
            }
        });
        peca.contas.forEach(function (c) {
            const v = Math.round(c.alvo * suave(limitar(t / 0.45, 0, 1)));
            if (v !== c.v) {
                c.v = v;
                c.el.textContent = v;
            }
        });
    }

    function atualizarNasce() {
        if (!nasce || !N) return;
        const vw = window.innerWidth;

        if (semMovimento) {
            if (ultimoA === null) {
                nasce.classList.add("estatico");
                pecas.forEach(function (peca) { montarCena(peca, 1.01); });
                ultimoA = N;
            }
            return;
        }

        const p = (window.scrollY - nasceTopo) / nasceCurso;
        nasceAtiva = p > -0.18 && p < 1.04;
        const a = limitar(p * N, -1, N);
        if (a === ultimoA) return;
        ultimoA = a;

        // câmera: parada no começo de cada trecho, desliza no fim
        const ac = limitar(a, 0, N);
        const k = Math.floor(ac);
        const cam = k >= N ? N : k + suave(limitar((ac - k - PARADA) / (1 - PARADA), 0, 1));
        const deslocamento = -cam * vw;
        trilho.style.transform = "translate3d(" + deslocamento.toFixed(1) + "px,0,0)";
        janela.style.backgroundPosition = deslocamento.toFixed(1) + "px 0";

        // cada cena começa a se montar enquanto ainda está chegando
        pecas.forEach(function (peca, i) {
            montarCena(peca, limitar((a - i + 0.3) / 0.85, 0, 1));
        });

        const atual = Math.round(cam);
        cenas.forEach(function (c, i) { c.classList.toggle("ativa", i === atual); });

        // linha do tempo embaixo
        if (linha) {
            linha.style.setProperty("--prog", limitar(cam / (N - 1), 0, 1).toFixed(4));
            marcos.forEach(function (m, i) {
                m.classList.toggle("feito", i < atual);
                m.classList.toggle("agora", i === atual);
            });
        }

        // o Bit acompanha: fala ao chegar numa cena nova e solta o feixe
        const novo = a < -0.3 ? -1 : atual;
        if (novo !== indiceRobo) {
            const anterior = indiceRobo;
            indiceRobo = novo;
            const b = robo();
            if (b && nasceAtiva && novo >= 0) {
                if (novo === N) {
                    if (!comemorou) {
                        comemorou = true;
                        b.comemorar("Bot pronto!");
                    }
                } else if (novo > anterior) {
                    // no celular não fala: o balão cobriria o texto da cena
                    if (vw >= 900) {
                        if (pecas[novo].fala && novo > 0) b.falar(pecas[novo].fala, 2000);
                        b.pegar(1200);
                    }
                    if (window.Som) window.Som.tocar("bloco");
                }
            }
        }
        if (a < N - 1) comemorou = false;
    }

    function alvoDoRobo() {
        if (!nasceAtiva || indiceRobo < 0) return null;
        const peca = pecas[indiceRobo];
        const el = peca && peca.visual;
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        if (vw < 900) {
            // pequeno, na linha do título da seção, à direita
            const t = document.getElementById("nasce-titulo");
            const rt = t ? t.getBoundingClientRect() : { top: 90, height: 30 };
            return { x: vw - 42, y: limitar(rt.top + rt.height / 2, 80, vh - 60), s: 0.3 };
        }
        if (indiceRobo === N) {
            return { x: limitar(r.right + 90, 90, vw - 70), y: limitar(r.top + 40, 130, vh - 120), s: 0.6 };
        }
        return {
            x: limitar(r.right + 115, 90, vw - 70),
            y: limitar(r.top + 50, 130, vh - 140),
            s: 0.56
        };
    }

    // =====================================================
    // laço e medidas
    // =====================================================
    function medirTudo() {
        medirLetras();
        medirManifesto();
        medirNasce();
    }

    function quadro() {
        atualizarLetras();
        atualizarManifesto();
        atualizarNasce();
        requestAnimationFrame(quadro);
    }

    if (robo() && !semMovimento) robo().seguir(alvoDoRobo);

    medirTudo();
    window.addEventListener("resize", medirTudo);
    window.addEventListener("load", medirTudo);
    if (document.fonts) document.fonts.ready.then(medirTudo);
    if (window.ResizeObserver) new ResizeObserver(medirTudo).observe(document.body);
    requestAnimationFrame(quadro);
})();
