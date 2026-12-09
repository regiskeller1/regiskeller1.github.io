// =========================================================
// Cursor: um anel que segue o mouse com um pouco de atraso.
// O cursor normal continua; o anel cresce sobre o que dá para clicar,
// fica âmbar sobre o Ping e some em campos de texto.
// Só com mouse, e nunca para quem pede menos movimento.
// =========================================================
(function () {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const anel = document.createElement("div");
    anel.className = "cursor-anel";
    anel.setAttribute("aria-hidden", "true");
    document.body.appendChild(anel);
    document.documentElement.classList.add("com-cursor");

    const CLICAVEL = "a, button, [role='button'], summary, label, select, .bit-chip, .bit-acao";
    const TEXTO = "input, textarea, [contenteditable='true']";

    const alvo = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    let rodando = false;
    let visivel = false;

    function passo() {
        pos.x += (alvo.x - pos.x) * 0.22;
        pos.y += (alvo.y - pos.y) * 0.22;
        anel.style.transform = "translate3d(" + pos.x.toFixed(1) + "px," + pos.y.toFixed(1) + "px,0)";
        if (Math.abs(alvo.x - pos.x) + Math.abs(alvo.y - pos.y) > 0.3) {
            requestAnimationFrame(passo);
        } else {
            rodando = false;
        }
    }

    function estado(el) {
        const robo = el && el.closest && el.closest(".robo-alvo");
        const texto = el && el.closest && el.closest(TEXTO);
        const clicavel = !robo && !texto && el && el.closest && el.closest(CLICAVEL);
        anel.classList.toggle("no-bit", !!robo);
        anel.classList.toggle("em-texto", !!texto);
        anel.classList.toggle("clicavel", !!clicavel);
    }

    window.addEventListener("pointermove", function (ev) {
        if (ev.pointerType !== "mouse") return;
        alvo.x = ev.clientX;
        alvo.y = ev.clientY;
        if (!visivel) {
            visivel = true;
            pos.x = alvo.x;
            pos.y = alvo.y;
            anel.classList.add("visivel");
        }
        estado(ev.target);
        if (!rodando) {
            rodando = true;
            requestAnimationFrame(passo);
        }
    }, { passive: true });

    document.addEventListener("pointerleave", function () {
        visivel = false;
        anel.classList.remove("visivel");
    });
    window.addEventListener("blur", function () {
        visivel = false;
        anel.classList.remove("visivel");
    });

    window.addEventListener("pointerdown", function () { anel.classList.add("apertado"); }, { passive: true });
    window.addEventListener("pointerup", function () { anel.classList.remove("apertado"); }, { passive: true });
})();
