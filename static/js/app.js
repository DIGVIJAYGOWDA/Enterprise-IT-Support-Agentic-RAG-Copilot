const API_BASE = window.API_BASE || '';
const $ = (id) => document.getElementById(id);
const messages = $('messages');
const input = $('questionInput');
const sendBtn = $('sendBtn');
let selectedFile = null;
let recentQueries = [];

function apiUrl(path) { return `${API_BASE}${path}`; }
function escapeText(value='') { return String(value); }
function showToast(message) { const toast=$('toast'); toast.textContent=message; toast.classList.add('show'); setTimeout(()=>toast.classList.remove('show'),2600); }
function setView(view) {
  $('chatView').classList.toggle('active', view==='chat');
  $('knowledgeView').classList.toggle('active', view==='knowledge');
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  $('pageTitle').textContent = view==='chat' ? 'AI Support Desk' : 'Knowledge Base';
  $('sidebar').classList.remove('open');
}
document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
$('mobileMenu').addEventListener('click',()=>$('sidebar').classList.toggle('open'));
$('newChatBtn').addEventListener('click',()=>{messages.innerHTML='';$('welcomeBlock').classList.remove('hidden');input.value='';updateCount();setView('chat');input.focus();});
document.querySelectorAll('.suggestion-card').forEach(card=>card.addEventListener('click',()=>{input.value=card.dataset.prompt;updateCount();sendQuestion();}));

function updateCount(){ $('charCount').textContent=`${input.value.length} / 3000`; input.style.height='auto'; input.style.height=Math.min(input.scrollHeight,130)+'px'; }
input.addEventListener('input',updateCount);
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendQuestion();}});
$('chatForm').addEventListener('submit',e=>{e.preventDefault();sendQuestion();});

function addMessage(role, text, meta='') {
  const row=document.createElement('div'); row.className=`message ${role}`;
  const avatar=document.createElement('div'); avatar.className='message-avatar'; avatar.textContent=role==='user'?'YOU':'✦';
  const body=document.createElement('div'); body.className='message-body';
  const metadata=document.createElement('div'); metadata.className='message-meta'; metadata.textContent=meta || (role==='user'?'You':'Northstar Copilot');
  const bubble=document.createElement('div'); bubble.className='bubble'; bubble.textContent=escapeText(text);
  body.append(metadata,bubble); row.append(avatar,body); messages.append(row); scrollToLatest(); return {row,body,bubble};
}
function scrollToLatest(){messages.scrollIntoView({behavior:'smooth',block:'end'});}
function addTyping(){const row=document.createElement('div');row.className='message assistant';row.id='typingIndicator';row.innerHTML='<div class="message-avatar">✦</div><div class="message-body"><div class="message-meta">Northstar Copilot is thinking</div><div class="bubble"><div class="typing"><i></i><i></i><i></i></div></div></div>';messages.append(row);scrollToLatest();}
function sourceLabel(source){const labels={private_kb:'Private knowledge base',web_search:'External web search',direct:'Direct response',insufficient_evidence:'Insufficient evidence',kb:'Knowledge base'};return labels[source]||source||'Response';}
function renderAnswerExtras(body,result){
  const meta=document.createElement('div');meta.className='answer-meta';
  const chip=document.createElement('span');chip.className='source-chip '+(result.source_used||'');chip.textContent=sourceLabel(result.source_used);meta.append(chip);body.append(meta);
  const citations=Array.isArray(result.citations)?result.citations:[];
  if(citations.length){const list=document.createElement('div');list.className='citation-list';citations.forEach(c=>{const item=document.createElement(c.url?'a':'span');item.className='citation';item.textContent=c.title||c.url||'Source';if(c.url){item.href=c.url;item.target='_blank';item.rel='noopener noreferrer';}list.append(item);});body.append(list);}
  const trace=Array.isArray(result.trace)?result.trace:[];
  if(trace.length){const toggle=document.createElement('button');toggle.className='trace-toggle';toggle.textContent='▸ View agent activity';const box=document.createElement('div');box.className='trace-box';box.hidden=true;trace.forEach(t=>{const line=document.createElement('div');line.textContent=t;box.append(line);});toggle.addEventListener('click',()=>{box.hidden=!box.hidden;toggle.textContent=box.hidden?'▸ View agent activity':'▾ Hide agent activity';});body.append(toggle,box);}
}
async function sendQuestion(){
  const question=input.value.trim(); if(question.length<2)return;
  $('welcomeBlock').classList.add('hidden'); addMessage('user',question); input.value='';updateCount();sendBtn.disabled=true;addTyping();
  try{
    const response=await fetch(apiUrl('/api/chat'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question})});
    const data=await response.json();$('typingIndicator')?.remove();
    if(!response.ok)throw new Error(data.detail||`Request failed (${response.status})`);
    const answer=addMessage('assistant',data.answer||'The agent returned an empty response.');renderAnswerExtras(answer.body,data);
    recentQueries.unshift(question);recentQueries=recentQueries.slice(0,5);renderRecent();
  }catch(err){$('typingIndicator')?.remove();addMessage('assistant',`I couldn't complete that request. ${err.message}\n\nCheck that the FastAPI backend is running and that the API keys and services are configured.`);}
  finally{sendBtn.disabled=false;input.focus();}
}
function renderRecent(){const list=$('recentList');list.innerHTML='';recentQueries.forEach(q=>{const b=document.createElement('button');b.className='recent-item';const dot=document.createElement('span');dot.className='recent-dot';const text=document.createElement('span');text.textContent=q.length>31?q.slice(0,31)+'…':q;b.append(dot,text);b.addEventListener('click',()=>{input.value=q;updateCount();setView('chat');input.focus();});list.append(b);});}

// Knowledge base upload UI
const dropZone=$('dropZone'), fileInput=$('fileInput');
function chooseFile(file){if(!file)return;const allowed=['.pdf','.docx','.txt','.md'];const ext='.'+file.name.split('.').pop().toLowerCase();if(!allowed.includes(ext)){showUploadFeedback('Unsupported file type. Choose PDF, DOCX, TXT or MD.',true);return;}selectedFile=file;$('selectedName').textContent=file.name;$('selectedSize').textContent=formatBytes(file.size);$('selectedFile').classList.remove('hidden');$('uploadBtn').disabled=false;showUploadFeedback('');}
function formatBytes(bytes){if(bytes<1024)return `${bytes} B`;if(bytes<1048576)return `${(bytes/1024).toFixed(1)} KB`;return `${(bytes/1048576).toFixed(1)} MB`;}
function showUploadFeedback(text,error=false){$('uploadFeedback').textContent=text;$('uploadFeedback').classList.toggle('error',error);}
$('browseBtn').addEventListener('click',e=>{e.stopPropagation();fileInput.click();});dropZone.addEventListener('click',()=>fileInput.click());dropZone.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fileInput.click();}});fileInput.addEventListener('change',()=>chooseFile(fileInput.files[0]));
$('removeFile').addEventListener('click',()=>{selectedFile=null;fileInput.value='';$('selectedFile').classList.add('hidden');$('uploadBtn').disabled=true;showUploadFeedback('');});
['dragenter','dragover'].forEach(evt=>dropZone.addEventListener(evt,e=>{e.preventDefault();dropZone.classList.add('dragover');}));['dragleave','drop'].forEach(evt=>dropZone.addEventListener(evt,e=>{e.preventDefault();dropZone.classList.remove('dragover');}));dropZone.addEventListener('drop',e=>chooseFile(e.dataTransfer.files[0]));
$('uploadBtn').addEventListener('click',async()=>{
  if(!selectedFile)return;const key=$('adminKey').value.trim();if(!key){showUploadFeedback('Enter the admin API key before uploading.',true);$('adminKey').focus();return;}
  const form=new FormData();form.append('file',selectedFile);const btn=$('uploadBtn');btn.disabled=true;btn.textContent='Uploading and indexing…';showUploadFeedback('Your document is being processed. This may take a moment.');
  try{const response=await fetch(apiUrl('/api/ingest'),{method:'POST',headers:{'x-admin-key':key},body:form});const data=await response.json();if(!response.ok)throw new Error(data.detail||`Upload failed (${response.status})`);showUploadFeedback(`${data.message||'Document indexed'} · ${data.chunks??0} chunks · ${data.ids_created??0} vectors created.`);$('kbFilesStat').textContent='✓';$('kbCount').textContent='Updated';showToast('Document indexed successfully');selectedFile=null;fileInput.value='';$('selectedFile').classList.add('hidden');
  }catch(err){showUploadFeedback(err.message,true);}finally{btn.innerHTML='<span>↑</span> Upload &amp; index document';btn.disabled=!selectedFile;}
});

async function checkHealth(){try{const r=await fetch(apiUrl('/api/health'));if(!r.ok)throw new Error();const d=await r.json();$('statusText').textContent='Online';$('statusText').style.color='#45d6a7';}catch{$('statusText').textContent='Offline';$('statusText').style.color='#f0a36b';}}
checkHealth();
