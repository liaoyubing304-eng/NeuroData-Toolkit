'use strict';
const $=id=>document.getElementById(id), el=$('main'), dlg=$('dlg'), M=Model;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(a,title,cls='',more='')=>'<button type=button class="'+cls+'" data-a="'+a+'" '+more+'>'+title+'</button>';
const cases=[], draft={},current=()=>cases[ix];
let ix=-1,dirty=false,inputting=true,tab='n',timer,after,restoreIndex=-1,busy=false;
const countDone=()=>cases.filter(x=>x.done).length;
function say(s){clearTimeout(timer);$('toast').textContent=s;timer=setTimeout(()=>$('toast').textContent='',3600)}
function modal(t,s,f=''){$('dt').textContent=t;$('dc').innerHTML=s;$('df').innerHTML=f;$('fail').textContent='';if(!dlg.open)dlg.showModal()}
function close(){dlg.close();$('dc').replaceChildren();$('df').replaceChildren()}
function error(e){const s=e.message||String(e);if(dlg.open)$('fail').textContent=s;else modal('请检查后重试','<p>'+esc(s)+'</p>',btn('close','知道了','main'))}
function download(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function write(sheets,prefix){download(new Blob([NDXlsx.build(sheets)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),prefix+'.xlsx')}
function choose(accept,fn){
 let f=$('file');f.value='';f.accept=accept;f.onchange=async()=>{if(!f.files.length)return;let a=f.files[0];f.value='';if(busy)return;busy=true;try{say('正在本机读取…');await fn(a)}catch(e){say('');error(e)}finally{busy=false}};f.click()
}
function state(){
 $('count').textContent=countDone()+' / '+cases.length+' 已核对';
 $('msg').textContent=(dirty?'● 尚未备份最新更改。':'')+'关闭或刷新会清空页面。Excel 不能恢复项目。';
 $('export').textContent='导出 Excel'+(countDone()?' · '+countDone():'');
}
function side(){
 state();let q=$('search').value.trim().toLowerCase();
 $('queue').innerHTML=cases.map((x,i)=>M.key(x).toLowerCase().includes(q)?btn('go','<b>'+esc(x.id)+'　<small style="display:inline">'+esc(x.visit)+'</small></b><small><span class="badge '+(x.done?'ok':'waiting')+'">'+(x.done?'已核对':'待核对')+'</span>　'+x.items.filter(r=>!r.omit).length+' 项</small>','case '+(i===ix?'sel':''),'data-i='+i):'').join('')||'<div class=empty>'+(cases.length?'没有匹配记录。':'还没有记录。<br>可先用虚构示例体验。')+'</div>';
}
$('search').oninput=side;
const hasDraft=()=>inputting&&['note','lab','id'].some(k=>$(k)?.value.trim());
function leave(){return !hasDraft()||confirm('当前输入尚未提取。放弃本次输入？')}
function enter(data={},old=-1){
 inputting=true;ix=old;
 el.innerHTML='<div class=bar><div><div class=brand>采集工作台　 /　01</div><h1>'+(old<0?'录入一次就诊':'重新编辑原文')+'</h1></div><div class=actions>'+ (old<0?btn('demo','载入虚构示例','light')+btn('template','下载批量模板','link'):btn('cancel','取消重提取'))+'</div></div><div class=titlehint>每次录入同一研究对象、同一次就诊。可只填病历或检验，多个表格可粘贴到同一栏。</div>'+
 '<div class=panel><div class=bar><h2>研究标识</h2><small>请先移除姓名、住院号、电话等标识</small></div><div class=grid style="margin-top:12px"><label>研究编号<input id=id maxlength=32 autocomplete=off placeholder="例如 PD001" value="'+esc(data.id)+'"></label><label>就诊序号<input id=visit maxlength=32 autocomplete=off value="'+esc(data.visit||'V1')+'"></label></div></div>'+
 '<div class=grid>'+['note','lab'].map((k,i)=>'<section><div class=bar><h2>'+(i?'检验数据':'病历文本')+'</h2>'+btn('file','＋ 导入文件','link','data-k='+k)+'</div><textarea class=entry id='+k+' placeholder="'+(i?'粘贴检验表，可含项目、结果、单位、参考范围与采样时间。&#10;&#10;例如&#10;白细胞计数　6.35　10^9/L&#10;血红蛋白　138　g/L':'粘贴已去标识的入院记录或出院记录。&#10;&#10;例如&#10;性别：男　年龄：65岁&#10;主诉：右手震颤3年。&#10;既往史：否认糖尿病史。')+'">'+esc(data[k])+'</textarea><small>'+ (i?'支持从 Excel 粘贴整表，建议保留表头。':'使用“主诉、既往史、入院诊断”等标题有助识别。')+'</small></section>').join('')+'</div>'+
 '<div class=info>本地导入　 TXT · CSV · TSV · DOCX · 单表 XLSX · 文字 PDF　｜　图片请先用随包 OCR 转为文字。</div>'+
 '<div class=bar style="margin-top:20px"><span class=sub>规则提取可能漏项或错列，下一步请对照原文。</span><div class=flex>'+btn('erase','清空输入','link')+btn('extract','提取并核对　→','main')+'</div></div>';
 side();window.scrollTo(0,0)
}
function go(i,t){
 if(i<0||!cases[i])return enter();ix=i;inputting=false;
 const x=current();tab=t||(x.note?'n':'l');
 el.innerHTML='<div class=bar><div><div class=brand>逐项核对　 /　02</div><h1>'+esc(x.id)+'　<span class=sub>'+esc(x.visit)+'</span></h1></div><div class="actions tools">'+btn('redo','修改原文')+btn('new','＋ 下一例','light')+btn('delete','删除','link danger')+'</div></div>'+
 '<div class=info>对照原文检查漏项、小数点、单位与时间。改值自动保留初值，未勾选“纳入”的行仍在核对记录中。重复检验默认不进宽表。</div><div class=panel><div id=tabs class=tabs></div><div class=result><div class=source><b>输入原文</b><pre id=raw></pre><small>点击提取项下方的证据可定位原文。</small><div id=stats></div></div><div><div id=list></div><div class=bar style="margin:14px 0">'+btn('add','＋ 补录一项','light')+btn('toggle','切换另一栏','link')+'</div></div></div><div id=confirm class="confirm bar"></div></div>';
 render();side();window.scrollTo(0,0)
}
function stats(){
 const x=current(),g=M.groups(x),dupes=[...g.values()].filter(a=>a.length>1&&!a.some(r=>r.pick)).length;
 $('stats').innerHTML='<p class=hint>'+(dupes?dupes+' 组重复项未选择，宽表对应值将留空。':'')+'</p>';
 $('confirm').innerHTML=x.done?'<b style="color:#007568">✓ 本次已核对，修改会重置核对状态。</b>'+btn('next','下一条待核对','main'):'<label class=flex><input type=checkbox id=verified>已核对本次就诊的病历和检验，检查了漏项及重复值</label>'+btn('approve','确认本次就诊','main');
}
function render(){
 const x=current(),n=x.items.filter(r=>r.type==='n').length,g=M.groups(x);
 $('tabs').innerHTML=btn('n','病历变量　'+n,tab==='n'?'active':'')+btn('l','检验结果　'+(x.items.length-n),tab==='l'?'active':'');
 $('raw').textContent=(tab==='n'?x.note:x.lab)||'未输入此类原文';
 $('list').innerHTML=x.items.map((r,i)=>{
 if(r.type!==tab)return '';
 const box=(k,t,cls='')=>'<label class="'+cls+'">'+t+'<input data-k='+k+' value="'+esc(r[k])+'" autocomplete=off></label>';
 let mult=(g.get(r.type+':'+r.code.trim())||[]).length>1;
 return '<div class="item '+(r.omit?'omit':'')+'" data-i='+i+'><div class=bar><div class=flex><label class=flex><input type=checkbox data-k=omit '+(!r.omit?'checked':'')+'>纳入</label>'+
 (mult&&!r.omit?'<label class="flex hint"><input type=checkbox data-k=pick '+(r.pick?'checked':'')+'>选入宽表</label>':'')+'</div><small>'+(r.raw?'原项 '+esc(r.raw):'')+' <span class=edited>'+(M.change(r)?'已修改':'')+'</span></small></div>'+
 '<div class=row>'+box('label','变量名','large')+box('code','代码（宽表）')+(tab==='l'?box('value','结果')+box('unit','单位'):'')+'</div>'+
 (tab==='l'?'<div class=row>'+box('ref','参考范围')+box('time','采样时间')+'</div>':'<textarea data-k=value rows='+Math.min(6,1+Math.floor(r.value.length/30))+' aria-label=核对结果>'+esc(r.value)+'</textarea>')+
 (r.note?'<div class=hint>'+esc(r.note)+'</div>':'')+(!r.code?'<div class=hint>无代码时只保留在明细。</div>':'')+
 (r.line?btn('locate','↳ '+esc(r.line),'evidence'):'')+'</div>'
 }).join('')||'<div class=box>本栏没有识别结果。请核对原文，必要时补录。</div>';
 stats()
}
function changeItem(ev){
 const field=ev.target,div=field.closest('.item');if(!div||!field.dataset.k)return;
 const x=current(),r=x.items[+div.dataset.i],k=field.dataset.k;
 if(k==='pick'||k==='omit'){
  if(ev.type!=='change')return;
  if(k==='omit'){r.omit=!field.checked;r.pick=false}
  else{for(const item of x.items)if(item.code.trim()===r.code.trim()&&item.type===r.type)item.pick=false;r.pick=field.checked}
 }else{
  if(ev.type==='change'){if(k==='code')render();return}
  r[k]=field.value;if(k==='code')r.pick=false;
  div.querySelector('.edited').textContent=M.change(r)?'已修改':''
 }
 x.done=false;dirty=true;side();if(field.type==='checkbox')render();else stats()
}
el.oninput=el.onchange=changeItem;
function guide(){
 modal('使用说明','<h3>1　先试虚构数据</h3><p>点“载入虚构示例 → 提取并核对”。在病历与检验两栏检查原文，可改值、取消纳入、补录漏项。确认整次就诊后才可导出。示例与真实数据请分开使用。</p>'+
 '<h3>2　按来源选择导入方式</h3><p>单次就诊可直接粘贴，或导入单个已去标识的文件。病历和检验分别放入对应框。文字 PDF、DOCX 仅取正文，复杂分栏、扫描件、表格和乱码可能错位。图片可用随包的 Windows OCR 识别，再复制文字。XLSX 仅取原始值，不解析公式、格式和日期，编号与时间请存为文本。</p>'+
 '<h3>3　多次就诊批量导入</h3><p>使用批量模板，研究编号与就诊序号相同的行会合并。每次就诊的病历文本只填一次，检验按每行一个项目输入，或在检验文本中粘贴多行。时间请用相对标记。最多 500 次就诊，文件不超过 15 MB。</p>'+
 '<h3>4　保存与导出</h3><p>数据仅在内存中。先提取，后加密保存 .ndx（包含原文），下次用密码打开。Excel 是未加密的研究副本，不含未核对就诊，不能恢复项目。不要混用不同研究。只在院方批准位置保存，留意浏览器默认下载目录及剪贴板同步。</p>'+
 '<p class=warn>仅供获准的科研整理，非诊疗工具。规则会漏提、错认，尤其是否定、家庭史、单位和多次测量。提示不能代替去标识。没有提取到的项目不代表阴性。</p>'+
 '<details><summary>查看支持的常见字段</summary><p>'+esc(Object.values(NDNotes.labels).join('、'))+'</p><p>'+esc(NDLabs.catalog.map(o=>o.label+' '+o.name).join('、'))+'</p></details><details><summary>组件与许可</summary><pre id=license></pre></details>');
 $('license').textContent=$('licenses').textContent
}
function bulk(){modal('批量导入','<p>使用模板填入一批就诊。每行一个检验项目，或整段粘贴到“检验文本”。相同的研究编号和就诊序号将合并，不会覆盖已有记录。</p><div class=box>必填列　研究编号、就诊序号<br>可选列　病历文本、检验文本、检验项目、结果、单位、参考范围、采样时间</div><p>编号和时间设为文本。只接受单表 XLSX、CSV、TSV，含公式的表请先粘贴为值。请勿添加身份标识列。</p><div class=actions>'+btn('template','下载空模板')+btn('example','下载虚构样表')+'</div><br>',btn('many','选择批量文件','main'))}
function mark(r){
 let node=$('raw'),s=tab==='n'?current().note:current().lab,p=s.indexOf(r.line);
 if(p<0){modal('原文证据','<pre>'+esc(r.line)+'</pre>');return}
 node.innerHTML=esc(s.slice(0,p))+'<mark>'+esc(r.line)+'</mark>'+esc(s.slice(p+r.line.length));node.querySelector('mark').scrollIntoView({block:'nearest'})
}
function stamp(){return new Date().toISOString().slice(0,19).replace(/[T:]/g,'-')}
function demoGuard(objs){
 const all=cases.concat(objs);
 if(all.some(x=>/^DEMO/i.test(x.id))&&all.some(x=>!/^DEMO/i.test(x.id)))throw Error('演示记录与正式编号需分开。请先保存并清空现有项目，或使用其他编号。')
}
async function act(a,b){
 const x=current();
 switch(a){
 case 'guide':return guide();
 case 'close':return close();
 case 'new':if(leave())enter();break;
 case 'demo':if(leave())enter(M.sample);break;
 case 'erase':if(leave())enter({},ix);break;
 case 'cancel':return go(ix);
 case 'go':if(leave())go(+b.dataset.i);break;
 case 'next':{let i=cases.findIndex(v=>!v.done);return i<0?say('已全部核对，可导出 Excel。'):go(i)}
 case 'file':{
  const k=b.dataset.k;
  return choose('.txt,.tsv,.csv,.docx,.xlsx,.pdf',async f=>{
   let data=await NDIO.read(f);
   if(data.rows?.[0]?.includes('研究编号'))throw Error('请从“批量导入”进入，避免合并不同就诊。');
   if(M.pii(data.text))throw Error('疑似包含身份标识，请在源文件删除后重试。');
   $(k).value=[$(k).value,data.text].filter(Boolean).join('\n');say('已追加文字。请先检查是否正确、是否属于同次就诊。')
  })
 }
 case 'batch':if(leave())bulk();break;
 case 'template':case 'example':return write(M.template(a==='example'),a==='example'?'NeuroData_虚构样表':'NeuroData_批量模板');
 case 'many':return choose('.csv,.tsv,.xlsx',async f=>{
  const list=NDIO.batch((await NDIO.read(f)).rows);M.checked(list,cases);demoGuard(list);
  let group=list.map(M.parse);
  if(!confirm('将加入 '+list.length+' 次就诊，均需核对。研究编号与就诊序号相同的行已合并。继续？'))return;
  let i=cases.length;cases.push(...group);dirty=true;close();$('search').value='';go(i);say('已导入 '+group.length+' 次就诊。')
 });
 case 'extract':{
  let d=M.parse({id:$('id').value,visit:$('visit').value,note:$('note').value,lab:$('lab').value});M.checked([d],cases.filter((v,i)=>i!==ix));demoGuard([d]);
  if(ix>=0&&!confirm('重提取将替换本次就诊的核对修改，继续？'))return;
  if(ix>=0)cases[ix]=d;else{cases.push(d);ix=cases.length-1}dirty=true;$('search').value='';go(ix);break
 }
 case 'n':case 'l':tab=a;render();break;
 case 'toggle':go(ix,tab==='n'?'l':'n');break;
 case 'redo':return enter(x,ix);
 case 'add':if(x.items.length>=800)throw Error('本次最多 800 项。');x.items.push(M.entry(tab,{note:'手动补录'}));x.done=false;dirty=true;side();render();$('list').lastElementChild.querySelector('[data-k=label]').focus();break;
 case 'locate':return mark(x.items[+b.closest('.item').dataset.i]);
 case 'approve':if(!$('verified').checked)throw Error('请先核对两栏，并勾选确认。');M.confirmable(x);x.done=true;dirty=true;side();stats();say('已确认 '+x.id+' / '+x.visit);break;
 case 'delete':if(confirm('从当前项目删除本次就诊？')){cases.splice(ix,1);dirty=!!cases.length;go(Math.min(ix,cases.length-1))}break;
 case 'clear':if(confirm('清空当前输入和所有内存记录？尚未备份的更改将丢失。')){cases.length=0;dirty=false;$('search').value='';enter()}break;
 case 'export':{
  if(hasDraft())throw Error('当前输入尚未提取，请先提取或清空输入。');
  if(!countDone())throw Error('请先提取数据，核对后勾选确认，再点击“确认本次就诊”。');
  return modal('导出 Excel','<p>纳入 <b>'+countDone()+'</b> 次已核对就诊。另有 <b>'+(cases.length-countDone())+'</b> 次待核对，本次不导出。</p><div class=box>分析宽表 · 就诊索引 · 病历明细 · 检验明细 · 核对记录 · 变量字典 · 使用说明</div><p>分析宽表每次就诊一行，同一代码多次检验时仅纳入手选结果。缺少代码的项目只保留明细。不同单位分列，不自动换算检验单位。</p><label class=flex><input type=checkbox id=proof>额外附上提取证据行（可能含敏感文本）</label><p class=warn>Excel 未加密。包括已确认就诊中被排除项的核对记录，仅保存到获准的院内位置。请确认浏览器下载目录。</p>',btn('download','生成 .xlsx 文件','main'))
 }
 case 'download':write(M.sheets(cases,$('proof').checked),'NeuroData_'+stamp());close();say('已生成 Excel。需要继续编辑时，另存加密备份。');break;
 case 'backup':case 'load':{
  if(hasDraft())throw Error('请先提取或清空当前输入。');
  const save=a==='backup';if(save&&!cases.length)throw Error('没有可保存的数据，请先提取。');
  if(!save&&cases.length)throw Error('请先备份并清空当前项目，再打开另一份。');
  return modal(save?'加密保存项目':'打开本机备份',(save?'<p>包含已提取的全部就诊、输入原文及修改。请设置独立密码，遗失后无法恢复。仅在获准目录保存。</p>':'<input type=file id=ndx accept=".ndx">')+'<label>密码<input id=pass type=password autocomplete=new-password placeholder="至少 10 位"></label>'+(save?'<label>再次输入<input id=pass2 type=password autocomplete=new-password></label>':''),btn(save?'save':'restore',save?'下载加密备份':'打开项目','main'))
 }
 case 'save':case 'restore':{
  const pw=$('pass').value;
  if(a==='save'){
   if(pw!==$('pass2').value)throw Error('两次密码不一致。');
   download(await M.save(cases,pw),'NeuroData_'+stamp()+'.ndx');dirty=false;state();close();say('已发起备份下载，请确认文件已保存。')
  }else{
   const f=$('ndx').files[0];if(!f||f.size>41000000)throw Error('请选择正确的 .ndx 文件。');
   const data=await M.load(new Uint8Array(await f.arrayBuffer()),pw);cases.push(...data);dirty=false;close();$('search').value='';go(0)
  }
  break
 }
 }
}
document.addEventListener('click',async e=>{
 let b=e.target.closest('button[data-a]');if(!b||busy)return;
 try{busy=true;await act(b.dataset.a,b)}catch(err){error(err)}finally{busy=false}
});
dlg.addEventListener('cancel',ev=>{ev.preventDefault();if(!busy)close()});
window.addEventListener('beforeunload',e=>{if(dirty||hasDraft()){e.preventDefault();e.returnValue=''}});
enter();
