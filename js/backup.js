/* =========================================================================
   SolicitaIF · backup.js — cópia de segurança e portabilidade (RF26, RF27)
   · Administrador: exporta o sistema inteiro (banco + arquivos anexados) num
     único .json e restaura em outro navegador ou computador.
   · Qualquer pessoa: baixa os próprios dados (LGPD, art. 18, II e V).
   ========================================================================= */
'use strict';

const BACKUP_FORMATO = 'solicitaif-backup', BACKUP_VERSAO = 1;

const paraB64 = buf => {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
};
const deB64 = str => { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const iso = t => (t ? new Date(t).toISOString() : null);
const hojeArq = () => chaveDia(new Date());
const baixarJSON = (obj, nome) => baixarBlob(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }), nome);

/* ---------- LGPD: meus dados ---------- */
function meusDados(u) {
  const titular = { nome: u.nome, email: u.email, perfil: papelTxt(u), criadoEm: iso(u.criadoEm) };
  if (u.papel === 'aluno') Object.assign(titular, { matricula: u.matricula, curso: u.curso });
  else Object.assign(titular, { siape: u.siape, setor: u.setor, administrador: !!u.admin });
  const out = {
    sistema: 'SolicitaIF — IFAM Campus Manaus Zona Leste', geradoEm: iso(Date.now()),
    aviso: 'Cópia dos seus dados pessoais guardados neste navegador (LGPD, art. 18, incisos II e V). Senhas não são incluídas: só existe o resumo criptográfico delas.',
    titular
  };
  if (u.papel === 'aluno') {
    out.solicitacoes = DB.chamados.filter(c => c.alunoId === u.id).map(c => ({
      protocolo: c.protocolo, tipo: tipo(c.tipoId).nome, assunto: c.assunto, descricao: c.descricao,
      status: c.status, prioridade: c.prioridade, abertoEm: iso(c.criadoEm), prazo: iso(c.prazo), concluidoEm: iso(c.resolvidoEm),
      avaliacao: c.avaliacao || null, anexos: c.anexos.map(a => a.nome),
      historico: c.eventos.filter(e => !e.interno).map(e => ({ em: iso(e.em), autor: e.autor, registro: e.txt }))
    }));
  } else {
    out.atendimentos = DB.chamados.flatMap(c => c.eventos.filter(e => e.autorId === u.id).map(e => ({ protocolo: c.protocolo, em: iso(e.em), registro: e.txt, notaInterna: !!e.interno })));
  }
  return out;
}
ACT['meus-dados'] = () => {
  const u = eu(); if (!u) return;
  baixarJSON(meusDados(u), `meus-dados-solicitaif-${hojeArq()}.json`);
  registrar(u.id, 'Baixou a cópia dos próprios dados (LGPD).'); salvar();
  toast('Arquivo com os seus dados baixado.');
};

/* ---------- administrador: backup completo ---------- */
async function gerarBackup() {
  const arquivos = {};
  for (const a of DB.chamados.flatMap(c => c.anexos).filter(a => a.id)) {
    const blob = await ARQ.ler(a.id).catch(() => null);
    if (blob) arquivos[a.id] = { tipo: FORMATOS[extensao(a.nome)]?.mime || blob.type, dados: paraB64(await blob.arrayBuffer()) };
  }
  return { formato: BACKUP_FORMATO, versao: BACKUP_VERSAO, geradoEm: Date.now(), geradoPor: eu()?.nome || '', banco: DB, arquivos };
}
/** Confere a estrutura antes de substituir qualquer coisa. Devolve '' se o arquivo é um backup válido. */
function validarBackup(b) {
  if (!b || b.formato !== BACKUP_FORMATO) return 'Este arquivo não é um backup do SolicitaIF.';
  if (b.versao !== BACKUP_VERSAO) return `Versão de backup não suportada (${String(b.versao)}).`;
  const d = b.banco;
  if (!d || d.v !== 3 || !['usuarios', 'tipos', 'chamados', 'logs'].every(k => Array.isArray(d[k]))) return 'O banco dentro do backup está incompleto.';
  if (!d.usuarios.every(u => u && typeof u.id === 'string' && ['aluno', 'servidor'].includes(u.papel) && typeof u.senha === 'string' && typeof u.sal === 'string')) return 'Há contas inválidas no backup.';
  if (!d.usuarios.some(u => u.papel === 'servidor' && u.ativo && !u.pendente)) return 'O backup não tem nenhum servidor ativo: ninguém conseguiria administrar o sistema.';
  if (!d.chamados.every(c => c && typeof c.id === 'string' && Array.isArray(c.eventos) && Array.isArray(c.anexos))) return 'Há chamados inválidos no backup.';
  if (b.arquivos && (typeof b.arquivos !== 'object' || !Object.values(b.arquivos).every(a => a && typeof a.dados === 'string'))) return 'Os arquivos anexados no backup estão corrompidos.';
  return '';
}
ACT['backup-exportar'] = async b => {
  if (!ehAdmin(eu())) return toast('Somente o administrador exporta o backup.', true);
  b.disabled = true;
  try {
    const bk = await gerarBackup();
    baixarJSON(bk, `solicitaif-backup-${hojeArq()}.json`);
    registrar(eu().id, `Exportou backup (${bk.banco.usuarios.length} contas, ${bk.banco.chamados.length} chamados, ${Object.keys(bk.arquivos).length} arquivos).`); salvar();
    toast('Backup exportado. Guarde o arquivo com cuidado: ele contém dados pessoais.');
  } catch (e) { toast(`Não foi possível gerar o backup (${e?.message || e}).`, true); }
  finally { b.disabled = false; }
};
ACT['backup-importar'] = () => { if (ehAdmin(eu())) $('#bk-arq')?.click(); };
CHANGE.push(async el => {
  if (el.id !== 'bk-arq' || !el.files[0]) return;
  const f = el.files[0]; el.value = '';
  if (!ehAdmin(eu())) return;
  let bk;
  try { bk = JSON.parse(await f.text()); } catch { return toast('O arquivo não é um JSON válido.', true); }
  const erro = validarBackup(bk);
  if (erro) return toast(erro, true);
  const d = bk.banco, quando = dt(bk.geradoEm);
  if (!await confirmar('Restaurar backup?', `Os dados deste navegador serão substituídos pelo backup de ${quando}: ${d.usuarios.length} contas, ${d.chamados.length} chamados e ${Object.keys(bk.arquivos || {}).length} arquivos. Não dá para desfazer.`, 'Restaurar', true)) return;
  try {
    await ARQ.limpar();
    for (const [id, a] of Object.entries(bk.arquivos || {})) await ARQ.guardar(id, new Blob([deB64(a.dados)], { type: a.tipo || '' }));
  } catch (e) { return toast(`Não foi possível restaurar os arquivos (${e?.message || e}).`, true); }
  const quem = eu()?.nome;
  DB = d; salvar(); carregar();                          // carregar aplica as migrações (calendário, administrador)
  Object.keys(localStorage).filter(k => k.startsWith('solicitaif:rascunho:')).forEach(k => store.del(k));
  if (!eu()) { encerrarSessao(); toast('Backup restaurado. Entre com uma conta que existe no backup.'); go('entrar'); return; }
  registrar(eu().id, `Restaurou backup de ${quando} (por ${quem}).`); salvar();
  toast('Backup restaurado.'); render();
});

/** Espaço usado pelo SolicitaIF neste navegador (Storage API). */
async function mostrarUso() {
  const el = $('#uso'); if (!el) return;
  const banco = (localStorage.getItem(DB_KEY) || '').length * 2;      // UTF-16: 2 bytes por caractere
  let txt = `Banco: ${fmtKB(banco)}`;
  try {
    const n = (await ARQ.chaves()).length, est = await navigator.storage?.estimate?.();
    txt += ` · ${n} arquivo${n === 1 ? '' : 's'} anexado${n === 1 ? '' : 's'}`;
    if (est?.quota) txt += ` · ${fmtKB(est.usage || 0)} usados de ${fmtKB(est.quota)} disponíveis no navegador`;
  } catch { /* sem Storage API: mostra só o banco */ }
  el.textContent = txt;
}
