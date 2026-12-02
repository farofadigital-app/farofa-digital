// Datas do ciclo diário: semana ISO para o congelamento da sequência.

export function semanaISO(data = new Date()) {
  const alvo = new Date(Date.UTC(data.getFullYear(), data.getMonth(), data.getDate()));
  const diaDaSemana = alvo.getUTCDay() || 7;
  alvo.setUTCDate(alvo.getUTCDate() + 4 - diaDaSemana);
  const inicioDoAno = new Date(Date.UTC(alvo.getUTCFullYear(), 0, 1));
  const semana = Math.ceil(((alvo - inicioDoAno) / 86400000 + 1) / 7);
  return `${alvo.getUTCFullYear()}-S${String(semana).padStart(2, '0')}`;
}

export function diasEntre(dataISO, referencia = new Date()) {
  if (!dataISO) return null;
  const alvo = new Date(`${dataISO}T12:00:00`);
  if (Number.isNaN(alvo.getTime())) return null;
  const base = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate(), 12);
  return Math.round((base - alvo) / 86400000);
}
