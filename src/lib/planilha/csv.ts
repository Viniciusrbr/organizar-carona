/**
 * Parser CSV (RFC 4180): vírgula como separador, campos entre aspas podem ter
 * vírgulas, quebras de linha e aspas escapadas (""). Linhas totalmente vazias
 * são descartadas.
 */
export function parseCsv(texto: string): string[][] {
  const linhas: string[][] = [];
  let linha: string[] = [];
  let campo = "";
  let entreAspas = false;

  // remove BOM
  const t = texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto;

  const fecharLinha = () => {
    linha.push(campo);
    if (linha.some((c) => c.trim() !== "")) linhas.push(linha);
    linha = [];
    campo = "";
  };

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (entreAspas) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          campo += '"';
          i++;
        } else {
          entreAspas = false;
        }
      } else {
        campo += c;
      }
    } else if (c === '"') {
      entreAspas = true;
    } else if (c === ",") {
      linha.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      fecharLinha();
    } else {
      campo += c;
    }
  }
  if (campo !== "" || linha.length > 0) fecharLinha();

  return linhas;
}
