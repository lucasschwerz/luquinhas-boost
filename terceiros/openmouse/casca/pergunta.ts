// O navegador não deixa um quadro abrir confirm() nem prompt(): eles voltam "não" sem mostrar nada. Aqui estão os dois, com a cara do app.
let sim = "Continuar", nao = "Cancelar"; export const botoes = (s: string, n: string) => { sim = s; nao = n; };
function abre(texto: string, inicial?: string): Promise<string | null> {
  return new Promise((ok) => {
    const d = document.createElement("dialog"), p = document.createElement("p"), linha = document.createElement("div"), nb = document.createElement("button"), sb = document.createElement("button"); d.className = "lb-pergunta";
    const [titulo, ...resto] = texto.split(/\n\n/); const h = document.createElement("h2"); h.textContent = titulo!; p.textContent = resto.join("\n\n"); d.append(h); if (p.textContent) d.append(p);
    const i = inicial === undefined ? null : Object.assign(document.createElement("input"), { type: "text", value: inicial, maxLength: 60 }); if (i) d.append(i);
    nb.className = "om-btn"; nb.textContent = nao; nb.type = "button"; sb.className = "om-btn is-primary"; sb.textContent = sim; sb.type = "button"; linha.append(nb, sb); d.append(linha);
    const fim = (v: string | null) => { d.close(); d.remove(); ok(v); }; nb.onclick = () => fim(null); sb.onclick = () => fim(i ? i.value : "sim"); d.oncancel = (e) => { e.preventDefault(); fim(null); }; if (i) i.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); fim(i.value); } };
    document.body.append(d); d.showModal(); (i ?? nb).focus(); if (i) i.select();
  });
}
(globalThis as any).__lbPergunta = async (texto: string) => (await abre(texto)) !== null;
(globalThis as any).__lbNome = (texto: string, inicial = "") => abre(texto, inicial);
