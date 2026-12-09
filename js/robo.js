// =========================================================
// Ping, o roteador assistente do site
// No topo ele fica grande, girando nos anéis. Ao descer, voa pela margem
// lateral (o conteúdo fica centralizado) e "pega" a informação de cada seção.
// Tem física de mola, pode ser arrastado e jogado, tem emoções
// (dorme, fica tonto, se assusta, comemora) e deixa rastro do propulsor.
// Outros scripts falam com ele por window.Robo ou pelo evento "robo".
// =========================================================
(function () {
    const raiz = document.documentElement;
    const robo = document.getElementById("robo");
    if (!robo) return;

    const escala = robo.querySelector(".robo-escala");
    const entrada = robo.querySelector(".robo-entrada");
    const fala = document.getElementById("robo-fala");
    const alvo = document.getElementById("robo-alvo");
    const principal = document.querySelector("main");
    const canvas = document.getElementById("robo-rastro");
    const ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
    const estacoes = Array.prototype.slice.call(document.querySelectorAll("[data-robo-fala]"));
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const comMouse = window.matchMedia("(pointer: fine)").matches;

    raiz.classList.add("robo-ativo");

    function limitar(v, min, max) { return Math.max(min, Math.min(max, v)); }
    function suave(t) { return t * t * (3 - 2 * t); }
    function entre(a, b, t) { return a + (b - a) * t; }
    function sortear(lista) { return lista[Math.floor(Math.random() * lista.length)]; }
    function agora() { return performance.now(); }

    function topoNaPagina(el) {
        let y = 0;
        while (el) {
            y += el.offsetTop;
            el = el.offsetParent;
        }
        return y;
    }

    // ---------- onde o robô deve estar ----------
    // O conteúdo é sempre centralizado. Se sobra margem à direita, o robô
    // voa nela; se não sobra, fica pequeno no canto de baixo.
    function posicoes() {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const m = principal.getBoundingClientRect();
        const conteudoDir = Math.min(vw, m.right - 24);
        const margem = vw - conteudoDir;

        let topo;
        if (vw >= 1100) topo = { x: conteudoDir - 200, y: vh * 0.52, s: 1.3 };
        else if (vw >= 900) topo = { x: vw - 190, y: vh * 0.5, s: 1.0 };
        else topo = { x: vw / 2, y: 190, s: 0.72 };

        let pista;
        if (margem >= 160) pista = { x: conteudoDir + margem / 2, y: vh * 0.5, s: limitar(margem / 360, 0.45, 0.72) };
        else if (vw >= 900) pista = { x: vw - 64, y: vh - 98, s: 0.42 };
        else pista = { x: vw - 52, y: vh - 86, s: 0.34 };

        return { topo: topo, pista: pista };
    }

    // lugar do robô quando o chat está aberto: ao lado do painel
    function assento() {
        const painel = document.getElementById("bit-chat");
        if (!painel) return null;
        const r = painel.getBoundingClientRect();
        if (window.innerWidth < 640) return { x: window.innerWidth - 58, y: r.top - 50, s: 0.38 };
        return { x: r.left - 56, y: r.top + 78, s: 0.5 };
    }

    // ---------- estações (uma por seção) ----------
    let topos = [];

    function medirEstacoes() {
        topos = estacoes.map(topoNaPagina);
    }

    function estacaoNaTela() {
        const linha = window.scrollY + window.innerHeight * 0.5;
        let indice = 0;
        topos.forEach(function (topo, i) {
            if (topo <= linha) indice = i;
        });
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
            indice = estacoes.length - 1;
        }
        return indice;
    }

    // ---------- fala, boca e gestos ----------
    let timerFala = null;
    let timerBoca = null;
    let timerPega = null;
    let pegando = false;

    function falarBoca(ms) {
        robo.classList.add("falando");
        clearTimeout(timerBoca);
        timerBoca = setTimeout(function () { robo.classList.remove("falando"); }, ms || 900);
    }

    // falas de emoção e de reação têm a vez: a fala da seção espera elas acabarem
    let prioridadeAte = 0;

    function falar(texto, ms, prioritaria) {
        if (!texto) return;
        if (prioritaria) prioridadeAte = agora() + (ms || 2800);
        fala.textContent = texto;
        fala.classList.add("mostrar");
        falarBoca(Math.min(1600, 300 + texto.length * 45));
        if (window.Som) window.Som.tocar("fala", texto.length);
        clearTimeout(timerFala);
        timerFala = setTimeout(function () { fala.classList.remove("mostrar"); }, ms || 2800);
    }

    function calar() {
        clearTimeout(timerFala);
        fala.classList.remove("mostrar");
    }

    // feixe: por um tempo (pegar) ou preso enquanto alguém pedir (feixe(true))
    let feixeFixo = false;

    function marcarFeixe() {
        robo.classList.toggle("pegando", pegando || feixeFixo);
    }

    function pegar(ms) {
        pegando = true;
        marcarFeixe();
        clearTimeout(timerPega);
        timerPega = setTimeout(function () {
            pegando = false;
            marcarFeixe();
        }, ms || 1400);
    }

    function feixe(ligado) {
        if (feixeFixo === !!ligado) return;
        feixeFixo = !!ligado;
        marcarFeixe();
    }

    // ---------- emoções ----------
    const EMOCOES = ["feliz", "tonto", "dormindo", "susto"];
    let emocaoAtual = null;
    let timerEmocao = null;

    function emocao(nome, ms) {
        EMOCOES.forEach(function (e) { robo.classList.remove(e); });
        clearTimeout(timerEmocao);
        emocaoAtual = nome || null;
        if (!nome) return;
        robo.classList.add(nome);
        if (ms) timerEmocao = setTimeout(function () { emocao(null); }, ms);
    }

    // ---------- estado ----------
    let liberado = false;     // espera a chegada girando terminar
    let estacaoAtual = -1;
    let chatAberto = false;
    let guiando = null;       // { desde, chegada, parado, alvo }
    let seguidor = null;      // função que devolve {x, y, s} quando outra parte do site quer o robô
    let condutor = null;      // função(t) que devolve a posição exata (transição entre seções)
    let calmaAte = 0;         // depois de um pulo de página, ignora a "velocidade" por um instante
    let arrastando = false;
    let lancadoAte = 0;       // depois de jogado, a mola fica frouxa um tempo
    let ultimaAtividade = agora();
    let fugaPausa = 0;
    let tonturaPausa = 0;
    let tonturaQuadros = 0;
    let dicaPausa = 0;
    const fuga = { x: 0, y: 0 };

    function conferirEstacao() {
        if (!liberado || guiando || chatAberto || condutor || agora() < prioridadeAte) return;
        const i = estacaoNaTela();
        if (i === estacaoAtual) return;
        estacaoAtual = i;

        const el = estacoes[i];
        if (emocaoAtual !== "dormindo") falar(el.dataset.roboFala);
        robo.classList.toggle("acenando", el.id === "contato");
        if (i > 0 && el.id !== "contato") pegar();
    }

    // ---------- atividade (para dormir e acordar) ----------
    function atividade() {
        ultimaAtividade = agora();
        if (emocaoAtual === "dormindo") {
            emocao(null);
            falar("Opa! Cochilei aqui.", 2000, true);
        }
    }
    ["scroll", "keydown", "pointerdown", "touchstart", "wheel"].forEach(function (tipo) {
        window.addEventListener(tipo, atividade, { passive: true });
    });

    // ---------- mouse: olhos e susto ----------
    let mouse = null;
    let velMouse = 0;
    let dirMouse = { x: 0, y: 0 };
    if (comMouse) {
        window.addEventListener("pointermove", function (ev) {
            const t = ev.timeStamp || agora();
            if (mouse) {
                const dt = Math.max(1, t - mouse.t);
                const dx = ev.clientX - mouse.x;
                const dy = ev.clientY - mouse.y;
                const v = Math.hypot(dx, dy) / dt;
                velMouse = velMouse * 0.5 + v * 0.5;
                const n = Math.hypot(dx, dy) || 1;
                dirMouse = { x: dx / n, y: dy / n };
            }
            mouse = { x: ev.clientX, y: ev.clientY, t: t };
            // mexer o mouse devagar também conta como atividade
            if (agora() - ultimaAtividade > 1000) atividade();
        }, { passive: true });
        document.addEventListener("pointerleave", function () { mouse = null; });
    }

    // ---------- partículas: rastro do propulsor e confete ----------
    const particulas = [];
    let dpr = 1;
    let sujo = false;
    let acumulado = 0;

    function ajustarCanvas() {
        if (!ctx) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(window.innerWidth * dpr);
        canvas.height = Math.round(window.innerHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const CORES_CONFETE = ["#ffb000", "#e9eef5", "#8b7bff", "#8c98a8", "#ffb000"];

    function soltarConfete(cx, cy, quantos) {
        if (!ctx || semMovimento) return;
        for (let i = 0; i < quantos; i++) {
            const angulo = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
            const forca = 5 + Math.random() * 8;
            particulas.push({
                tipo: "confete",
                x: cx,
                y: cy,
                vx: Math.cos(angulo) * forca,
                vy: Math.sin(angulo) * forca,
                rot: Math.random() * Math.PI,
                vrot: (Math.random() - 0.5) * 0.4,
                w: 5 + Math.random() * 4,
                h: 8 + Math.random() * 6,
                vida: 0,
                max: 90 + Math.random() * 60,
                cor: sortear(CORES_CONFETE)
            });
        }
    }

    function desenharParticulas() {
        if (!ctx) return;
        if (!particulas.length && !sujo) return;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

        for (let i = particulas.length - 1; i >= 0; i--) {
            const p = particulas[i];
            p.vida++;
            if (p.vida >= p.max) {
                particulas.splice(i, 1);
                continue;
            }
            const resto = 1 - p.vida / p.max;

            if (p.tipo === "rastro") {
                p.x += p.vx;
                p.y += p.vy;
                p.vx *= 0.96;
                ctx.globalAlpha = resto * 0.5;
                ctx.fillStyle = p.cor;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r * (0.4 + resto * 0.6), 0, Math.PI * 2);
                ctx.fill();
            } else {
                // cai devagar, como papel
                p.vy = p.vy * 0.985 + 0.16;
                p.vx *= 0.985;
                p.x += p.vx;
                p.y += p.vy;
                p.rot += p.vrot;
                ctx.globalAlpha = Math.min(1, resto * 2.5);
                ctx.fillStyle = p.cor;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                // o "giro" do papel: a largura oscila
                ctx.fillRect(-p.w / 2, -p.h / 2, p.w * Math.abs(Math.cos(p.rot * 2)), p.h);
                ctx.restore();
            }
        }
        ctx.globalAlpha = 1;
        sujo = particulas.length > 0;
    }

    // ---------- comemorar ----------
    function pular() {
        if (semMovimento) return;
        entrada.classList.remove("pulo");
        void entrada.offsetWidth;
        entrada.classList.add("pulo");
        setTimeout(function () { entrada.classList.remove("pulo"); }, 900);
    }

    function comemorar(texto) {
        emocao("feliz", 2200);
        pular();
        soltarConfete(x, y - 20 * s, comMouse ? 70 : 40);
        if (window.Som) window.Som.tocar("festa");
        if (texto) falar(texto, 2600, true);
    }

    // ---------- guiar até uma parte do site ----------
    function guiar(id, chegada) {
        const el = document.getElementById(id);
        if (!el) return;
        if (window.BitChat && window.BitChat.aberto()) window.BitChat.fechar(true);
        emocao(null);
        guiando = { desde: agora(), chegada: chegada || "Chegamos!", parado: 0, alvo: el };
        falar("Vem comigo!", 1800, true);
        const destino = Math.max(0, topoNaPagina(el) - 90);
        if (window.rolarPara) window.rolarPara(destino);
        else window.scrollTo({ top: destino, behavior: semMovimento ? "auto" : "smooth" });
    }

    function terminarGuia() {
        const el = guiando.alvo;
        falar(guiando.chegada, 2600, true);
        emocao("feliz", 1400);
        guiando = null;
        estacaoAtual = estacaoNaTela();
        // leva o foco junto, para quem navega por teclado
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
        el.focus({ preventScroll: true });
    }

    // ---------- chat ----------
    function sentar(aberto) {
        chatAberto = !!aberto;
        alvo.setAttribute("aria-expanded", chatAberto ? "true" : "false");
        robo.classList.toggle("no-chat", chatAberto);
        robo.classList.remove("acenando");
        if (chatAberto) {
            calar();
            if (emocaoAtual === "dormindo") emocao(null);
        } else {
            estacaoAtual = estacaoNaTela();
            robo.classList.toggle("acenando", estacoes[estacaoAtual] && estacoes[estacaoAtual].id === "contato");
        }
    }

    // ---------- arrastar e jogar ----------
    let arraste = null;
    let ignorarClique = false;
    const ponteiro = { x: 0, y: 0 };

    alvo.addEventListener("pointerdown", function (ev) {
        if (ev.button !== 0) return;
        arraste = {
            id: ev.pointerId,
            x0: ev.clientX,
            y0: ev.clientY,
            dx: x - ev.clientX,
            dy: y - ev.clientY,
            px: ev.clientX,
            py: ev.clientY,
            vx: 0,
            vy: 0,
            ativo: false
        };
        try { alvo.setPointerCapture(ev.pointerId); } catch (e) { /* sem captura, segue igual */ }
    });

    alvo.addEventListener("pointermove", function (ev) {
        if (!arraste || ev.pointerId !== arraste.id) return;
        if (!arraste.ativo) {
            if (Math.hypot(ev.clientX - arraste.x0, ev.clientY - arraste.y0) < 6) return;
            arraste.ativo = true;
            arrastando = true;
            robo.classList.add("arrastado");
            if (emocaoAtual !== "tonto") emocao(null);
            falar(sortear(["Opa! Pra onde vamos?", "Eita, tô voando!", "Me leva junto!"]), 1500, true);
        }
        arraste.vx = arraste.vx * 0.5 + (ev.clientX - arraste.px) * 0.5;
        arraste.vy = arraste.vy * 0.5 + (ev.clientY - arraste.py) * 0.5;
        arraste.px = ev.clientX;
        arraste.py = ev.clientY;
        ponteiro.x = ev.clientX + arraste.dx;
        ponteiro.y = ev.clientY + arraste.dy;
    });

    function soltar(ev) {
        if (!arraste || ev.pointerId !== arraste.id) return;
        if (arraste.ativo) {
            ignorarClique = true;
            setTimeout(function () { ignorarClique = false; }, 0);
            arrastando = false;
            robo.classList.remove("arrastado");
            if (!semMovimento) {
                vx = limitar(arraste.vx * 1.4, -60, 60);
                vy = limitar(arraste.vy * 1.4, -60, 60);
                lancadoAte = agora() + 900;
            }
            if (Math.hypot(vx, vy) > 24) {
                emocao("tonto", 1500);
                falar("Uhuuul!", 1500, true);
            } else {
                falar("Valeu pelo passeio!", 1600, true);
            }
        }
        arraste = null;
    }
    alvo.addEventListener("pointerup", soltar);
    alvo.addEventListener("pointercancel", soltar);

    alvo.addEventListener("click", function () {
        if (ignorarClique) return;
        atividade();
        if (window.BitChat) window.BitChat.alternar();
    });

    alvo.addEventListener("pointerenter", function () {
        if (chatAberto || arrastando || agora() < dicaPausa || !liberado) return;
        dicaPausa = agora() + 12000;
        falar(sortear(["Clica em mim!", "Bora conversar? Clica!", "Pode me arrastar também!"]), 2000);
    });

    // ---------- movimento ----------
    let x = 0;
    let y = 0;
    let s = 1;
    let vx = 0;
    let vy = 0;
    let giro = 0;
    let anterior = window.scrollY;
    let velocidade = 0;

    (function posicaoInicial() {
        const p = posicoes();
        const saida = suave(limitar(window.scrollY / (window.innerHeight * 0.7), 0, 1));
        x = entre(p.topo.x, p.pista.x, saida);
        y = entre(p.topo.y, p.pista.y, saida);
        s = entre(p.topo.s, p.pista.s, saida);
    })();

    function quadro() {
        const t = agora();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const p = posicoes();

        // quanto já saímos do topo (0 = topo, 1 = já na pista)
        const saida = suave(limitar(window.scrollY / (vh * 0.7), 0, 1));

        // velocidade da rolagem, suavizada
        const passo = window.scrollY - anterior;
        anterior = window.scrollY;
        velocidade = velocidade * 0.86 + passo * 0.14;
        // na transição a página pula de uma vez: isso não é rolagem de verdade
        const conduzido = condutor ? condutor(t) : null;
        if (conduzido || t < calmaAte) velocidade = 0;

        // ----- alvo -----
        let tx;
        let ty;
        let ts;
        const lugar = chatAberto ? assento() : null;
        const seguir = !lugar && !guiando && seguidor ? seguidor() : null;
        if (lugar) {
            tx = lugar.x;
            ty = lugar.y;
            ts = lugar.s;
        } else if (seguir) {
            tx = seguir.x;
            ty = seguir.y;
            ts = seguir.s;
        } else {
            tx = entre(p.topo.x, p.pista.x, saida);
            ty = entre(p.topo.y, p.pista.y, saida);
            ts = entre(p.topo.s, p.pista.s, saida);
            if (!semMovimento) {
                // guiando, ele vai na frente; normalmente fica para trás e alcança
                if (guiando) ty += limitar(velocidade * 6, -vh * 0.28, vh * 0.28);
                else ty += limitar(-velocidade * 5, -130, 130);
            }
            if (emocaoAtual === "dormindo") ty += 16;
        }

        // susto: desvia do mouse que chega rápido demais
        if (comMouse && mouse && !semMovimento && !arrastando && !chatAberto && liberado &&
            t > fugaPausa && velMouse > 2.2 && t - mouse.t < 80) {
            const dx = x - mouse.x;
            const dy = (y - 20 * s) - mouse.y;
            const d = Math.hypot(dx, dy) || 1;
            const vindo = dirMouse.x * (dx / d) + dirMouse.y * (dy / d);
            if (d < 120 * s + 40 && vindo > 0.4) {
                // recua pouco: se a pessoa queria clicar, ele continua embaixo do cursor
                fuga.x += (dx / d) * 45;
                fuga.y += (dy / d) * 45;
                fugaPausa = t + 5000;
                emocao("susto", 800);
                falar(sortear(["Ei! Que susto!", "Opa, devagar!"]), 1500, true);
            }
        }
        velMouse *= 0.9;
        tx += fuga.x;
        ty += fuga.y;
        fuga.x *= 0.95;
        fuga.y *= 0.95;

        // ----- física -----
        const lancado = t < lancadoAte;
        if (conduzido) {
            // trajetória exata (transição entre seções): sem mola
            vx = conduzido.x - x;
            vy = conduzido.y - y;
            x = conduzido.x;
            y = conduzido.y;
            ts = conduzido.s;
        } else if (arrastando) {
            vx = ponteiro.x - x;
            vy = ponteiro.y - y;
            x = ponteiro.x;
            y = ponteiro.y;
        } else if (semMovimento) {
            x = tx;
            y = ty;
            vx = 0;
            vy = 0;
        } else {
            const k = lancado ? 0.012 : 0.07;
            const amortece = lancado ? 0.95 : 0.8;
            vx = vx * amortece + (tx - x) * k;
            vy = vy * amortece + (ty - y) * k;
            x += vx;
            y += vy;
            if (lancado) {
                // quica nas bordas da tela
                const r = 70 * s;
                if (x < r) { x = r; vx = Math.abs(vx) * 0.6; }
                if (x > vw - r) { x = vw - r; vx = -Math.abs(vx) * 0.6; }
                if (y < r) { y = r; vy = Math.abs(vy) * 0.6; }
                if (y > vh - r) { y = vh - r; vy = -Math.abs(vy) * 0.6; }
            }
        }
        s += (ts - s) * (semMovimento ? 1 : (conduzido ? 0.2 : 0.085));

        // ----- inclinação e propulsor -----
        let alvoGiro;
        if (semMovimento) alvoGiro = 0;
        else if (conduzido) alvoGiro = limitar(vx * 0.5, -32, 32);
        else if (arrastando || lancado) alvoGiro = limitar(vx * 1.1, -40, 40);
        else alvoGiro = limitar(-velocidade * 0.9, -16, 16) + limitar(vx * 0.8, -12, 12);
        giro += (alvoGiro - giro) * 0.14;

        let empuxo = limitar(1 - velocidade * 0.045 - vy * 0.05, 0.45, 2.1);
        if (emocaoAtual === "dormindo") empuxo = 0.35;

        robo.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
        escala.style.transform = "scale(" + s.toFixed(3) + ") rotate(" + giro.toFixed(2) + "deg)";
        robo.style.setProperty("--s", s.toFixed(3));
        robo.style.setProperty("--empuxo", empuxo.toFixed(2));
        robo.style.setProperty("--heroi", (chatAberto || guiando ? 0 : 1 - saida).toFixed(3));

        // ----- olhos -----
        let ox = 0;
        let oy = 0;
        if (pegando || feixeFixo) {
            ox = -7;
            oy = 1;
        } else if (chatAberto) {
            ox = vw < 640 ? -2 : 7;
            oy = vw < 640 ? 5 : 2;
        } else if (arrastando || lancado || conduzido) {
            ox = limitar(vx * 0.4, -7, 7);
            oy = limitar(vy * 0.4, -5, 5);
        } else if (mouse) {
            ox = limitar((mouse.x - x) / 160, -1, 1) * 7;
            oy = limitar((mouse.y - (y - 50 * s)) / 160, -1, 1) * 5;
        } else {
            oy = limitar(velocidade * 0.4, -4, 4);
        }
        robo.style.setProperty("--ox", ox.toFixed(1) + "px");
        robo.style.setProperty("--oy", oy.toFixed(1) + "px");

        // ----- emoções automáticas -----
        if (liberado && !semMovimento) {
            // tonto: rolagem muito rápida por um tempo
            if (!guiando && Math.abs(velocidade) > 45) tonturaQuadros++;
            else tonturaQuadros = Math.max(0, tonturaQuadros - 1);
            if (tonturaQuadros > 10 && t > tonturaPausa && !arrastando) {
                tonturaQuadros = 0;
                tonturaPausa = t + 9000;
                emocao("tonto", 1900);
                falar("Calma, tô ficando tonto!", 2200, true);
            }
        }
        // dorme depois de 20 s sem ninguém mexer
        if (liberado && !chatAberto && !arrastando && !guiando && !conduzido && emocaoAtual !== "dormindo" &&
            t - ultimaAtividade > 20000) {
            emocao("dormindo");
            calar();
        }

        // ----- guia -----
        if (guiando) {
            guiando.parado = Math.abs(passo) < 0.5 ? guiando.parado + 1 : 0;
            if (t - guiando.desde > 450 && guiando.parado > 18) terminarGuia();
        }

        // ----- rastro -----
        if (ctx && !semMovimento && emocaoAtual !== "dormindo") {
            acumulado += (comMouse ? 1.1 : 0.5) * Math.min(empuxo, 1.6);
            const rad = giro * Math.PI / 180;
            const dist = (100 + 18 * empuxo) * s;
            const fx = x - Math.sin(rad) * dist;
            const fy = y + Math.cos(rad) * dist;
            while (acumulado >= 1 && particulas.length < 160) {
                acumulado -= 1;
                particulas.push({
                    tipo: "rastro",
                    x: fx + (Math.random() - 0.5) * 10 * s,
                    y: fy,
                    vx: (Math.random() - 0.5) * 0.6 - vx * 0.12 - Math.sin(rad) * 1.2,
                    vy: (0.8 + Math.random() * 1.4) * Math.max(0.6, empuxo) - vy * 0.1,
                    r: (2 + Math.random() * 2.6) * s + 0.6,
                    vida: 0,
                    max: 22 + Math.random() * 18,
                    cor: Math.random() < 0.6 ? "#ffb000" : (Math.random() < 0.5 ? "#8b7bff" : "#e9eef5")
                });
            }
            if (acumulado > 1) acumulado = 0;
        }
        desenharParticulas();

        conferirEstacao();
        requestAnimationFrame(quadro);
    }

    // ---------- outros scripts pedem reações ----------
    // window.dispatchEvent(new CustomEvent("robo", { detail: { fala, emocao, ms, comemorar } }))
    window.addEventListener("robo", function (ev) {
        const d = ev.detail || {};
        if (chatAberto) return;
        atividade();
        if (d.comemorar) {
            comemorar(d.fala);
            return;
        }
        if (d.emocao) emocao(d.emocao, d.ms || 1600);
        if (d.fala) falar(d.fala, d.ms ? d.ms + 800 : 2600, true);
    });

    window.Robo = {
        falar: falar,
        calar: calar,
        emocao: emocao,
        comemorar: comemorar,
        guiar: guiar,
        sentar: sentar,
        falarBoca: falarBoca,
        pegar: pegar,
        feixe: feixe,
        seguir: function (fn) { seguidor = typeof fn === "function" ? fn : null; },
        conduzir: function (fn) {
            if (typeof fn === "function") {
                condutor = fn;
                calar();
                emocao(null);
                ultimaAtividade = agora();
            } else {
                condutor = null;
                calmaAte = agora() + 400;
                anterior = window.scrollY;
                estacaoAtual = -1; // fala a seção onde chegou
            }
        },
        posicao: function () { return { x: x, y: y, s: s }; },
        topo: function () { return posicoes().topo; },
        dormindo: function () { return emocaoAtual === "dormindo"; }
    };

    medirEstacoes();
    ajustarCanvas();
    window.addEventListener("resize", function () {
        medirEstacoes();
        ajustarCanvas();
    });
    // a página muda de altura (chaves do perfil abrindo, prévias carregando)
    if (window.ResizeObserver) new ResizeObserver(medirEstacoes).observe(document.body);
    window.addEventListener("load", medirEstacoes);
    if (document.fonts) document.fonts.ready.then(medirEstacoes);

    requestAnimationFrame(quadro);

    // libera as falas depois da chegada girando
    setTimeout(function () {
        liberado = true;
        robo.classList.add("chegou");
    }, semMovimento ? 0 : 1900);
})();
