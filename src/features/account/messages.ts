import { AuthError, type AuthErrorCode } from '../../domain/ports.ts';

export const MIN_PASSWORD = 8;

const messages: Record<AuthErrorCode, string> = {
  'invalid-credentials': 'E-mail ou senha incorretos.',
  'email-in-use': 'Já existe uma conta com esse e-mail. Tente entrar ou redefinir a senha.',
  'weak-password': `Escolha uma senha mais forte, com pelo menos ${MIN_PASSWORD} caracteres.`,
  'invalid-email': 'Confira o e-mail digitado.',
  offline: 'Sem conexão. Conecte-se à internet e tente de novo.',
  'too-many-attempts': 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
  unknown: 'Não deu certo. Tente de novo em instantes.',
};

export const describeAuthError = (error: unknown) => messages[error instanceof AuthError ? error.code : 'unknown'];
