/** Mensagens do Supabase em português, sem detalhe técnico para o visitante. */
export function mensagemDeErro(erro: { message?: string; code?: string } | null | undefined): string {
  const m = `${erro?.code ?? ''} ${erro?.message ?? ''}`.toLowerCase()
  if (/invalid login credentials|invalid_credentials/.test(m)) return 'E-mail ou senha incorretos.'
  if (/email not confirmed|email_not_confirmed/.test(m)) return 'Falta confirmar seu e-mail. Procure a mensagem que enviamos quando você criou a conta.'
  if (/already registered|already been registered|already exists/.test(m)) return 'Este e-mail já tem uma conta. É só entrar.'
  if (/rate limit|security purposes|too many|over_/.test(m)) return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.'
  if (/sending .*email/.test(m)) return 'Não conseguimos enviar o e-mail agora. Tente de novo em alguns minutos.'
  if (/different from the old|same_password/.test(m)) return 'A nova senha precisa ser diferente da atual.'
  if (/password should|weak_password|pwned/.test(m)) return 'Escolha uma senha mais forte, com pelo menos 8 caracteres.'
  if (/validate email|invalid.*email|email.*invalid/.test(m)) return 'Confira o e-mail: esse endereço não parece válido.'
  if (/session|jwt|token/.test(m)) return 'Seu acesso venceu. Peça um novo link e tente de novo.'
  if (/fetch|network/.test(m)) return 'Sem conexão. Confira sua internet e tente de novo.'
  return 'Algo deu errado do nosso lado. Tente de novo em instantes.'
}
