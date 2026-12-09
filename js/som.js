// =========================================================
// Sons do site (desligados por padrão)
// Tudo sintetizado na hora com Web Audio: nenhum arquivo de áudio.
// Bipes curtos do Bit quando fala, um "toc" quando um bloco é montado,
// um vento na transição e um arpejo curto quando ele comemora.
// O volume geral fica em VOLUME: é só mexer aqui para subir ou baixar.
// =========================================================
(function () {
    const botao = document.getElementById("som");
    if (!botao) return;

    const VOLUME = 0.22;
    const CHAVE = "som-ligado";
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) {
        botao.hidden = true;
        return;
    }

    let ctx = null;
    let mestre = null;
    let ligado = false;
    const ultimo = {};

    function criar() {
        ctx = new Contexto();
        mestre = ctx.createGain();
        mestre.gain.value = VOLUME;
        // segura picos: nada estoura mesmo com vários sons juntos
        const compressor = ctx.createDynamicsCompressor();
        mestre.connect(compressor);
        compressor.connect(ctx.destination);
    }

    function tom(freq, inicio, duracao, tipo, volume, freqFinal) {
        const osc = ctx.createOscillator();
        const ganho = ctx.createGain();
        osc.type = tipo || "sine";
        osc.frequency.setValueAtTime(freq, inicio);
        if (freqFinal) osc.frequency.exponentialRampToValueAtTime(freqFinal, inicio + duracao);
        ganho.gain.setValueAtTime(0.0001, inicio);
        ganho.gain.exponentialRampToValueAtTime(volume, inicio + 0.008);
        ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
        osc.connect(ganho);
        ganho.connect(mestre);
        osc.start(inicio);
        osc.stop(inicio + duracao + 0.02);
    }

    function vento(inicio, duracao, de, ate, volume) {
        const tamanho = Math.floor(ctx.sampleRate * duracao);
        const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
        const dados = buffer.getChannelData(0);
        for (let i = 0; i < tamanho; i++) dados[i] = Math.random() * 2 - 1;

        const fonte = ctx.createBufferSource();
        fonte.buffer = buffer;
        const filtro = ctx.createBiquadFilter();
        filtro.type = "bandpass";
        filtro.Q.value = 1.1;
        filtro.frequency.setValueAtTime(de, inicio);
        filtro.frequency.exponentialRampToValueAtTime(ate, inicio + duracao);
        const ganho = ctx.createGain();
        ganho.gain.setValueAtTime(0.0001, inicio);
        ganho.gain.exponentialRampToValueAtTime(volume, inicio + duracao * 0.45);
        ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);

        fonte.connect(filtro);
        filtro.connect(ganho);
        ganho.connect(mestre);
        fonte.start(inicio);
        fonte.stop(inicio + duracao);
    }

    const SONS = {
        // o Bit "fala": 2 a 5 bipes curtos, mais bipes para falas maiores
        fala: function (t, tamanhoTexto) {
            const qtd = Math.max(2, Math.min(5, Math.round((tamanhoTexto || 12) / 8)));
            for (let i = 0; i < qtd; i++) {
                const f = 620 + Math.random() * 420;
                tom(f, t + i * 0.075, 0.06, "sine", 0.32, f * (Math.random() < 0.5 ? 1.25 : 0.85));
            }
        },
        bloco: function (t) {
            tom(520, t, 0.09, "triangle", 0.38, 260);
            tom(1560, t, 0.03, "sine", 0.1);
        },
        vento: function (t) {
            vento(t, 0.6, 300, 2400, 0.45);
            vento(t + 0.85, 0.62, 2400, 320, 0.38);
        },
        festa: function (t) {
            [784, 988, 1175, 1568].forEach(function (f, i) { tom(f, t + i * 0.07, 0.16, "sine", 0.28); });
        },
        liga: function (t) {
            tom(660, t, 0.08, "sine", 0.32);
            tom(990, t + 0.09, 0.12, "sine", 0.32);
        }
    };

    function tocar(nome, extra) {
        if (!ligado || !ctx || !SONS[nome]) return;
        const agora = ctx.currentTime;
        // o mesmo som não empilha se vier em rajada
        if (ultimo[nome] && agora - ultimo[nome] < 0.12) return;
        ultimo[nome] = agora;
        if (ctx.state === "suspended") ctx.resume();
        SONS[nome](agora + 0.01, extra);
    }

    function marcar(v) {
        botao.setAttribute("aria-pressed", v ? "true" : "false");
        botao.setAttribute("aria-label", v ? "Desligar os sons do site" : "Ligar os sons do site");
        botao.title = v ? "Desligar os sons" : "Ligar os sons";
    }

    function definir(v) {
        ligado = v;
        marcar(v);
        try { localStorage.setItem(CHAVE, v ? "1" : "0"); } catch (e) { /* sem armazenamento, só não lembra */ }
        if (!v) return;
        if (!ctx) criar();
        ctx.resume();
        tocar("liga");
        if (window.Robo) window.Robo.falar("Som ligado. Baixinho, prometo.", 2200, true);
    }

    botao.addEventListener("click", function () { definir(!ligado); });

    // quem já ligou antes: o navegador só libera áudio depois de um gesto,
    // então o contexto é criado no primeiro clique ou tecla
    let salvo = false;
    try { salvo = localStorage.getItem(CHAVE) === "1"; } catch (e) { salvo = false; }
    if (salvo) {
        ligado = true;
        marcar(true);
        const destravar = function () {
            if (!ctx) criar();
            ctx.resume();
            window.removeEventListener("pointerdown", destravar);
            window.removeEventListener("keydown", destravar);
        };
        window.addEventListener("pointerdown", destravar);
        window.addEventListener("keydown", destravar);
    }

    window.Som = {
        tocar: tocar,
        ligado: function () { return ligado; }
    };
})();
