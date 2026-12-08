export type ResultadoIdadeReal =
  | { valida: true; idadeAnos: number }
  | { valida: false; motivo: string };

/**
 * Calcula a idade real em anos completos a partir da data de nascimento e
 * da data de referência (padrão: data atual).
 * Proibido usar rótulos genéricos como "criança" ou "adulto".
 */
export function calcularIdadeRealAnos(
  dataNascimento?: string,
  dataReferencia?: string,
): ResultadoIdadeReal {
  if (!dataNascimento || typeof dataNascimento !== 'string' || dataNascimento.trim() === '') {
    return { valida: false, motivo: 'Data de nascimento não informada.' };
  }

  const dn = Date.parse(dataNascimento);
  if (Number.isNaN(dn)) {
    return { valida: false, motivo: 'Data de nascimento inválida.' };
  }

  const refTime = dataReferencia ? Date.parse(dataReferencia) : Date.now();
  if (Number.isNaN(refTime)) {
    return { valida: false, motivo: 'Data de referência inválida.' };
  }

  if (dn > refTime) {
    return { valida: false, motivo: 'Data de nascimento posterior à data de referência.' };
  }

  const d1 = new Date(dn);
  const d2 = new Date(refTime);

  let anos = d2.getUTCFullYear() - d1.getUTCFullYear();
  const mesDiff = d2.getUTCMonth() - d1.getUTCMonth();
  if (mesDiff < 0 || (mesDiff === 0 && d2.getUTCDate() < d1.getUTCDate())) {
    anos -= 1;
  }

  return { valida: true, idadeAnos: anos };
}
