// =========================================================
// Pequenos segredos do Ping
// - saudação pela hora do dia, e "você voltou" para quem já veio antes
//   (a contagem fica só no navegador da pessoa, em localStorage)
// - digitar "ping" fora de um campo de texto: ele acena
// - código secreto (cima, cima, baixo, baixo, esquerda, direita,
//   esquerda, direita, B, A): festa
// =========================================================
(function () {
    const robo = document.getElementById("robo");
    const inicio = document.getElementById("inicio");
    if (!robo || !window.Robo) return;

    // ---------- saudação ----------
    function saudacaoDaHora() {
        const h = new Date().getHours();
        if (h >= 5 && h < 12) return "Bom dia!";
        if (h >= 12 && h < 18) return "Boa tarde!";
        return "Boa noite!";
    }

    let voltou = false;
    try {
        const agora = Date.now();
        const ultima = parseInt(localStorage.getItem("ping-ultima-visita") || "0", 10);
        // conta como volta depois de meia hora fora
        voltou = ultima > 0 && agora - ultima > 30 * 60 * 1000;
        localStorage.setItem("ping-ultima-visita", String(agora));
    } catch (e) { /* navegador sem armazenamento: segue sem lembrar */ }

    if (inicio) {
        const original = inicio.dataset.roboFala;
        inicio.dataset.roboFala = voltou ? "Você voltou! Desce comigo?" : saudacaoDaHora() + " Desce comigo?";
        // da segunda vez no topo em diante, a fala de sempre
        setTimeout(function () { inicio.dataset.roboFala = original; }, 6000);
    }

    // ---------- teclado ----------
    const CODIGO = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
    let progresso = 0;
    let letras = "";
    let pausa = 0;

    function digitandoEmCampo(alvo) {
        if (!alvo) return false;
        const tag = alvo.tagName;
        return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || alvo.isContentEditable;
    }

    function acenar() {
        const tinha = robo.classList.contains("acenando");
        robo.classList.add("acenando");
        window.Robo.falar("Me chamou?", 2000, true);
        setTimeout(function () {
            if (!tinha) robo.classList.remove("acenando");
        }, 2200);
    }

    function festa() {
        if (window.BitChat && window.BitChat.aberto()) window.BitChat.fechar(true);
        window.Robo.comemorar("Código secreto! Você é dos meus.");
    }

    document.addEventListener("keydown", function (ev) {
        if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
        if (digitandoEmCampo(ev.target)) return;
        const tecla = (ev.key || "").toLowerCase();

        // código secreto
        if (tecla === CODIGO[progresso]) {
            progresso++;
            if (progresso === CODIGO.length) {
                progresso = 0;
                festa();
                return;
            }
        } else {
            progresso = tecla === CODIGO[0] ? 1 : 0;
        }

        // "ping"
        if (tecla.length === 1) {
            letras = (letras + tecla).slice(-4);
            if (letras === "ping" && Date.now() > pausa) {
                pausa = Date.now() + 4000;
                acenar();
            }
        }
    });
})();
