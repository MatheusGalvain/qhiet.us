/** Para onde ir depois do login. Só aceita caminho interno do site: um link
 *  adulterado (/login?redirect=https://...) não leva ninguém para fora. */
export function destinoSeguro(valor: string | null | undefined, padrao = '/perfil'): string {
  if (!valor || !/^\/(?![/\\])/.test(valor) || /[\u0000-\u001f\\]/.test(valor)) return padrao
  return valor
}
