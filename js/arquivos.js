/* =========================================================================
   SolicitaIF · arquivos.js — conteúdo dos anexos (RN10)
   O banco principal (localStorage) guarda só os dados do anexo: id, nome,
   tamanho, quem enviou. O arquivo em si fica no IndexedDB, o banco de dados
   transacional embutido no navegador, que comporta arquivos grandes e é
   compartilhado entre as abas — sem servidor e sem instalar nada.
   ========================================================================= */
'use strict';

/** Formatos aceitos: extensão → tipo MIME e assinatura (primeiros bytes do arquivo). */
const FORMATOS = {
  pdf: { mime: 'application/pdf', ass: [0x25, 0x50, 0x44, 0x46], abre: true },            // %PDF
  jpg: { mime: 'image/jpeg', ass: [0xFF, 0xD8, 0xFF], abre: true },
  jpeg: { mime: 'image/jpeg', ass: [0xFF, 0xD8, 0xFF], abre: true },
  png: { mime: 'image/png', ass: [0x89, 0x50, 0x4E, 0x47], abre: true },
  docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ass: [0x50, 0x4B, 0x03, 0x04] },  // ZIP
  doc: { mime: 'application/msword', ass: [0xD0, 0xCF, 0x11, 0xE0] }                      // OLE2
};
const ACEITA = Object.keys(FORMATOS).map(e => '.' + e).join(',');
const extensao = nome => (String(nome).split('.').pop() || '').toLowerCase();
const fmtKB = b => (b >= 1073741824 ? (b / 1073741824).toFixed(1).replace('.', ',') + ' GB'
  : b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

/** Confere formato, tamanho e conteúdo: um .exe renomeado para .pdf é recusado. Devolve '' se está tudo certo. */
async function validarArquivo(f) {
  const fmt = FORMATOS[extensao(f.name)];
  if (!fmt) return `${f.name}: formato não aceito. Envie PDF, JPG, PNG, DOC ou DOCX.`;
  if (!f.size) return `${f.name} está vazio.`;
  if (f.size > REGRAS.MAX_ANEXO_MB * 1048576) return `${f.name} passa de ${REGRAS.MAX_ANEXO_MB} MB.`;
  const b = new Uint8Array(await f.slice(0, 8).arrayBuffer());
  if (!fmt.ass.every((x, i) => b[i] === x)) return `${f.name}: o conteúdo não corresponde a um arquivo .${extensao(f.name)} de verdade.`;
  return '';
}

/** Acesso ao IndexedDB: uma conexão por aba, uma transação por operação. */
const ARQ = (() => {
  let conexao = null;
  const abrir = () => conexao || (conexao = new Promise((ok, falha) => {
    if (!globalThis.indexedDB) return falha(new Error('este navegador não oferece IndexedDB'));
    const r = indexedDB.open('solicitaif-arquivos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('arquivos');
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); conexao = null; }; ok(r.result); };
    r.onerror = () => { conexao = null; falha(r.error); };
  }));
  const tx = async (modo, fn) => {
    const db = await abrir();
    return new Promise((ok, falha) => {
      const t = db.transaction('arquivos', modo), req = fn(t.objectStore('arquivos'));
      t.oncomplete = () => ok(req?.result);
      t.onerror = t.onabort = () => falha(t.error || new Error('transação cancelada'));
    });
  };
  return {
    guardar: (id, blob) => tx('readwrite', s => s.put(blob, id)),
    ler: id => tx('readonly', s => s.get(id)),
    apagar: id => tx('readwrite', s => s.delete(id)),
    chaves: () => tx('readonly', s => s.getAllKeys()),
    limpar: () => tx('readwrite', s => s.clear()),
    /** Pede ao navegador que não apague os dados para liberar espaço (Storage API). */
    persistir: () => navigator.storage?.persist?.().catch(() => false)
  };
})();

/** Guarda o arquivo e devolve o registro do anexo para o chamado; null (com aviso) se não deu. */
async function guardarAnexo(f, autorId) {
  const erro = await validarArquivo(f);
  if (erro) { toast(erro, true); return null; }
  const id = uid('f');
  try { await ARQ.guardar(id, f); } catch (e) {
    toast(e?.name === 'QuotaExceededError' ? 'Sem espaço no navegador para este arquivo.' : `Não foi possível guardar o arquivo (${e?.message || e}).`, true);
    return null;
  }
  ARQ.persistir();
  sincronizar();                                         // a gravação do arquivo é assíncrona: outra aba pode ter salvo nesse meio-tempo
  return { id, nome: f.name, tam: f.size, tipo: FORMATOS[extensao(f.name)].mime, por: autorId, em: Date.now() };
}
/** Apaga do IndexedDB os arquivos de uma lista de anexos (chamado excluído, rascunho descartado). */
const apagarAnexos = lista => Promise.all((lista || []).filter(a => a.id).map(a => ARQ.apagar(a.id).catch(() => {})));

/** Lista de anexos: abrir (PDF e imagem) e baixar; no rascunho, remover. */
const filesHtml = (l, rm) => l.map((f, i) => {
  const fmt = FORMATOS[extensao(f.nome)];
  const quem = f.por && !rm ? ` · ${esc(first(pessoa(f.por).nome))}` : '';
  const acoes = rm ? `<button type="button" data-act="rm-file" data-i="${i}" aria-label="Remover ${esc(f.nome)}">Remover</button>`
    : f.id ? `${fmt?.abre ? `<button type="button" data-act="arq-abrir" data-id="${f.id}" aria-label="Abrir ${esc(f.nome)}">Abrir</button>` : ''}<button type="button" data-act="arq-baixar" data-id="${f.id}" aria-label="Baixar ${esc(f.nome)}">Baixar</button>`
    : '<small class="mut">sem cópia do arquivo</small>';
  return `<li>${ICON.clip}<span class="fnome">${esc(f.nome)}</span><small>${fmtKB(f.tam)}${quem}</small>${acoes}</li>`;
}).join('');

/** Seletor de arquivo com o visual do sistema: o nativo aparece no idioma do navegador ("Choose File")
    e sem estilo. O <input type="file"> continua no rótulo, alcançável por teclado e leitor de tela. */
const campoArquivo = ({ id = '', name = '', multiple = false, rotulo = 'Escolher arquivo', aria = '', semNome = false }) =>
  `<span class="arq-campo"><label class="btn sec arq-btn">${ICON.clip}<span>${rotulo}</span><input class="arq-input" type="file"${id ? ` id="${id}"` : ''}${name ? ` name="${name}"` : ''}${multiple ? ' multiple' : ''} accept="${ACEITA}"${aria ? ` aria-label="${aria}"` : ''}></label>${semNome ? '' : '<span class="arq-nome" aria-live="polite">Nenhum arquivo escolhido</span>'}</span>`;
CHANGE.push(el => {
  if (!el.matches?.('.arq-input')) return;
  const nome = el.closest('.arq-campo')?.querySelector('.arq-nome'); if (!nome) return;
  const n = el.files.length;
  nome.textContent = !n ? 'Nenhum arquivo escolhido' : n === 1 ? el.files[0].name : `${n} arquivos`;
});

/** Procura o registro do anexo nos chamados que o usuário pode ver (autorização também na leitura). */
function anexoVisivel(id) {
  for (const c of visiveis(eu())) { const a = c.anexos.find(x => x.id === id); if (a) return a; }
  return null;
}
async function blobDoAnexo(id) {
  const a = anexoVisivel(id);
  if (!a) { toast('Você não tem acesso a este arquivo.', true); return null; }
  const blob = await ARQ.ler(id).catch(() => null);
  if (!blob) { toast('O arquivo não está guardado neste navegador.', true); return null; }
  // tipo definido pela extensão validada, nunca pelo que veio no arquivo: um "PDF" não abre como página HTML
  return { a, blob: new Blob([blob], { type: FORMATOS[extensao(a.nome)]?.mime || 'application/octet-stream' }) };
}
function baixarBlob(blob, nome) {
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = nome; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
}
ACT['arq-baixar'] = async b => { const r = await blobDoAnexo(b.dataset.id); if (r) baixarBlob(r.blob, r.a.nome); };
ACT['arq-abrir'] = async b => {
  const r = await blobDoAnexo(b.dataset.id); if (!r) return;
  const url = URL.createObjectURL(r.blob);
  const w = window.open(url, '_blank');
  if (w) w.opener = null; else baixarBlob(r.blob, r.a.nome);   // bloqueador de pop-up: baixa em vez de abrir
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
};
