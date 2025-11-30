// UID Editing Tool — lightweight client-side parser
const fileInput = document.getElementById('fileInput');
const dropzone = document.getElementById('dropzone');
const parseBtn = document.getElementById('parseBtn');
const clearBtn = document.getElementById('clearBtn');
const downloadBtn = document.getElementById('downloadBtn');
const statusEl = document.getElementById('status');

const results = document.getElementById('results');
const uidsEl = document.getElementById('uids');
const hexsEl = document.getElementById('hexs');
const otherEl = document.getElementById('other');
const copyBtn = document.getElementById('copyBtn');
const editBtn = document.getElementById('editBtn');
const downloadResults = document.getElementById('downloadResults');

const editorModal = document.getElementById('editorModal');
const closeEditor = document.getElementById('closeEditor');
const saveEdit = document.getElementById('saveEdit');
const cancelEdit = document.getElementById('cancelEdit');
const editUIDs = document.getElementById('editUIDs');
const editHEX = document.getElementById('editHEX');

let lastText = '';

dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  if(e.dataTransfer.files && e.dataTransfer.files[0]){
    fileInput.files = e.dataTransfer.files;
    onFileSelected();
  }
});
dropzone.addEventListener('dragover', (e) => { e.preventDefault(); });

fileInput.addEventListener('change', onFileSelected);

function onFileSelected(){
  parseBtn.disabled = !fileInput.files.length;
  clearBtn.disabled = !fileInput.files.length;
  downloadBtn.disabled = !fileInput.files.length;
  statusEl.textContent = fileInput.files.length ? `Selected: ${fileInput.files[0].name}` : '';
}

parseBtn.addEventListener('click', async () => {
  if(!fileInput.files.length) return;
  setStatus('Reading file…');
  try {
    const file = fileInput.files[0];
    const text = await file.text().catch(() => null);
    if(text === null){
      setStatus('Unable to read file as text.');
      return;
    }
    lastText = text;
    setStatus('Parsing content…');

    const uidRegex = /\b(?:UID|Uid|uid)[\s:=_-]*([A-Za-z0-9\-\_:.]{4,50})\b/g;
    const hexRegex = /\b0x[a-fA-F0-9]{4,64}\b|\b[A-Fa-f0-9]{6,}\b/g;

    const uids = new Set();
    const hexs = new Set();
    const readable = [];

    const lines = text.split(/\r?\n/);
    for(const l of lines){
      const t = l.trim();
      if(t && t.length < 900) readable.push(t);

      let m;
      while((m = uidRegex.exec(l)) !== null){
        uids.add(m[1]);
      }
      while((m = hexRegex.exec(l)) !== null){
        const val = m[0];
        if(/\d/.test(val) && /[A-Fa-f]/.test(val) || val.startsWith('0x')){
          hexs.add(val);
        }
      }
    }

    // fallback UID search
    if(uids.size === 0){
      const tokenRegex = /\b[A-Za-z0-9\-_]{8,40}\b/g;
      let mm;
      while((mm = tokenRegex.exec(text)) !== null){
        if(mm[0].length >= 10) uids.add(mm[0]);
        if(uids.size >= 50) break;
      }
    }

    uidsEl.value = uids.size ? Array.from(uids).join('\n') : 'No UIDs detected.';
    hexsEl.value = hexs.size ? Array.from(hexs).join('\n') : 'No HEX codes detected.';
    otherEl.value = readable.slice(0,1000).join('\n');

    results.style.display = 'block';
    setStatus(`Parsed: UIDs=${uids.size} • HEX=${hexs.size} • Lines=${readable.length}`);
    downloadBtn.disabled = false;

  } catch(err){
    console.error(err);
    setStatus('Error parsing file: ' + (err.message || String(err)));
  }
});

clearBtn.addEventListener('click', () => {
  fileInput.value = '';
  parseBtn.disabled = true;
  clearBtn.disabled = true;
  downloadBtn.disabled = true;
  results.style.display = 'none';
  statusEl.textContent = '';
  lastText = '';
});

downloadBtn.addEventListener('click', () => {
  if(!lastText) return;
  const blob = new Blob([lastText], {type:'text/plain;charset=utf-8'});
  triggerDownload(blob, 'uploaded-file.txt');
});

downloadResults.addEventListener('click', () => {
  const content = [
    '----UIDs----',
    uidsEl.value,
    '',
    '----HEX Codes----',
    hexsEl.value,
    '',
    '----Readable----',
    otherEl.value
  ].join('\n');
  const blob = new Blob([content], {type:'text/plain;charset=utf-8'});
  triggerDownload(blob, 'extracted-results.txt');
});

copyBtn.addEventListener('click', async () => {
  const all = [
    'UIDs:\n', uidsEl.value,
    '\n\nHEX:\n', hexsEl.value,
    '\n\nReadable:\n', otherEl.value
  ].join('');
  try {
    await navigator.clipboard.writeText(all);
    setStatus('Copied to clipboard');
  } catch(e){
    setStatus('Copy failed — manually copy.');
  }
});

// Editor modal
editBtn.addEventListener('click', () => {
  editUIDs.value = uidsEl.value === 'No UIDs detected.' ? '' : uidsEl.value;
  editHEX.value = hexsEl.value === 'No HEX codes detected.' ? '' : hexsEl.value;
  editorModal.setAttribute('aria-hidden','false');
});
closeEditor.addEventListener('click', () => editorModal.setAttribute('aria-hidden','true'));
cancelEdit.addEventListener('click', () => editorModal.setAttribute('aria-hidden','true'));
saveEdit.addEventListener('click', () => {
  uidsEl.value = editUIDs.value || 'No UIDs detected.';
  hexsEl.value = editHEX.value || 'No HEX codes detected.';
  editorModal.setAttribute('aria-hidden','true');
  setStatus('Edits saved');
});

function triggerDownload(blob, name){
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function setStatus(msg){
  statusEl.textContent = msg;
}