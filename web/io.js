'use strict';
const NDIO=(()=>{
 const stop=m=>{throw new Error(m)},norm=s=>String(s??'').trim(), safeTxt=s=>s.replace(/\r\n?/g,'\n').replace(/^\ufeff/,'').trim();
 function delimited(txt,sep){
  const list=[];let row=[],cell='',q=false;
  for(let i=0;i<txt.length;i++){
   const c=txt[i];
   if(c==='"'&&q&&txt[i+1]==='"'){cell+='"';i++;continue}
   if(c==='"'&&(q||cell==='')){q=!q;continue}
   if(!q&&(c===sep||c==='\n')){row.push(cell.trim());cell='';if(c==='\n'){if(row.some(Boolean))list.push(row);row=[]}continue}
   cell+=c;
  }
  if(q)stop('CSV 引号不完整，请检查源文件。');
  row.push(cell.trim());if(row.some(Boolean))list.push(row);
  return list
 }
 const get=(nd,t)=>Array.from(nd.getElementsByTagNameNS('*',t));
 const xt=(nd,t)=>get(nd,t).map(e=>e.textContent).join('');
 function col(s){let n=0;for(const c of s.replace(/[0-9]/g,''))n=26*n+c.charCodeAt(0)-64;return n-1}
 async function office(bytes,ext){
  const z=await JSZip.loadAsync(bytes);
  let max=0;for(const item of Object.values(z.files))max+=item._data?.uncompressedSize||0;
  if(max>50000000)stop('解压数据超过 50 MB，请分拆文件。');
  async function xml(path){
   const ent=z.file(path);if(!ent)stop('找不到所需内容，请使用未加密的标准 Office 文档。');
   const s=await ent.async('string');
   if(/<!DOCTYPE/i.test(s))stop('不接受含自定义实体的文件。');
   const doc=new DOMParser().parseFromString(s,'application/xml');
   if(get(doc,'parsererror').length)stop('Office 文件结构错误。');
   return doc
  }
  if(ext==='docx'){
   let doc=await xml('word/document.xml');
   let parts=[];
   for(const node of get(doc,'body')[0].children){
    if(node.localName==='p')parts.push(xt(node,'t'));
    if(node.localName==='tbl')for(const tr of get(node,'tr'))parts.push(get(tr,'tc').map(td=>xt(td,'t')).join('\t'));
   }
   return {text:parts.join('\n')}
  }
  const wb=await xml('xl/workbook.xml'),sh=get(wb,'sheet');
  if(sh.length!==1)stop('只接收单工作表 XLSX。请把要导入的表另存为单独文件。');
  const rid=sh[0].getAttribute('r:id')||Array.from(sh[0].attributes).find(a=>a.localName==='id')?.value;
  let rel=get(await xml('xl/_rels/workbook.xml.rels'),'Relationship').find(r=>r.getAttribute('Id')===rid)?.getAttribute('Target')||'worksheets/sheet1.xml';
  const sheet=await xml(rel.startsWith('/')?rel.slice(1):'xl/'+rel);
  const ss=z.file('xl/sharedStrings.xml')?get(await xml('xl/sharedStrings.xml'),'si').map(si=>xt(si,'t')):[];
  let rows=[];
  for(let r of get(sheet,'row')){
   let row=[];for(let cell of get(r,'c')){
    const ci=col(cell.getAttribute('r')||'');if(ci<0||ci>255)stop('列数超过 256 或单元格坐标异常。');
    if(get(cell,'f').length)stop('表中有公式。请先复制并粘贴为值，再导入。');
    const type=cell.getAttribute('t'),v=xt(cell,'v');
    if(type==='e')stop('检查表内的 Excel 错误值。');
    row[ci]=norm(type==='s'?ss[Number(v)]:type==='inlineStr'?xt(cell,'t'):v)
   }
   if(row.some(Boolean))rows.push(row)
  }
  return {rows}
 }
 let pdfmod;
 async function pdf(bytes){
  const asURL=(id)=>URL.createObjectURL(new Blob([Uint8Array.from(atob(document.getElementById(id).textContent.trim()),c=>c.charCodeAt(0))],{type:'text/javascript'}));
  if(!pdfmod){
   try{pdfmod=await import(asURL('pdfmain'));pdfmod.GlobalWorkerOptions.workerSrc=asURL('pdfworker')}
   catch{stop('此浏览器不支持内置 PDF 读取器。可复制文字，或使用新版 Edge / Chrome。')}
  }
  const task=pdfmod.getDocument({data:bytes,isEvalSupported:false,useWorkerFetch:false,useWasm:false,disableFontFace:true,disableAutoFetch:true,disableStream:true,verbosity:0});
  try{
   let doc=await task.promise,lines=[];if(doc.numPages>60)stop('PDF 超过 60 页，请分拆。');
   for(let i=1;i<=doc.numPages;i++){
    let pg=await doc.getPage(i),items=(await pg.getTextContent()).items.filter(it=>it.str?.trim());
    if(!items.length)stop('PDF 第 '+i+' 页没有可读文字，请核对扫描件并先用获准的本地 OCR 转为文字。');
    items.sort((a,b)=>b.transform[5]-a.transform[5]);let rows=[];
    for(const it of items){
     const y=it.transform[5],last=rows.at(-1);
     if(last&&Math.abs(last.y-y)<Math.max(2,it.height*0.38))last.a.push(it);
     else rows.push({y,a:[it]})
    }
    for(const r of rows){
     let s='',prev;
     for(const it of r.a.sort((a,b)=>a.transform[4]-b.transform[4])){
      if(prev){const gap=it.transform[4]-prev.transform[4]-prev.width;if(gap>it.height*.62)s+='\t';else if(gap>it.height*.17)s+=' '}
      s+=it.str;prev=it
     }lines.push(s)
    }
   }
   return {text:lines.join('\n')}
  } finally {await task.destroy()}
 }
 async function read(file){
  if(!file||!file.size||file.size>15*1024*1024)stop('请选择非空、15 MB 以内的文件。');
  const ext=file.name.toLowerCase().split('.').pop(),bytes=new Uint8Array(await file.arrayBuffer());
  let ret;
  if(ext==='xlsx'||ext==='docx')ret=await office(bytes,ext);
  else if(ext==='pdf')ret=await pdf(bytes);
  else if(['txt','csv','tsv'].includes(ext)){
   let s;
   try{s=new TextDecoder(bytes[0]===255&&bytes[1]===254?'utf-16le':'utf-8',{fatal:true}).decode(bytes)}
   catch{s=new TextDecoder('gb18030',{fatal:true}).decode(bytes)}
   s=safeTxt(s);
   ret=ext==='txt'?{text:s}:{rows:delimited(s,ext==='tsv'||s.split('\n')[0].includes('\t')?'\t':',')}
  }else stop('请选择 TXT、CSV、TSV、DOCX、XLSX 或含文字层的 PDF。');
  if(ret.rows)ret.text=ret.rows.map(row=>row.join('\t')).join('\n');
  ret.text=safeTxt(ret.text);
  if(!ret.text||/[\u0000\ufffd]/.test(ret.text))stop('未读到有效文本或发现乱码，请复制原文并核对。');
  if(ret.text.length>1500000)stop('文本过长，请分批处理。');
  return ret
 }
 function batch(rows){
  if(!rows||rows.length<2)stop('请使用含表头的批量模板。');
  const hd=Array.from(rows[0],norm);
  const aliases={__proto__:null,研究编号:'id',就诊序号:'visit',病历文本:'note',检验文本:'lab',检验项目:'test',结果:'value',单位:'unit',参考范围:'ref',采样时间:'time'};
  let keys=hd.map(s=>aliases[s]||'');
  if(keys.includes('')||new Set(keys).size!==keys.length||!keys.includes('id')||!keys.includes('visit'))stop('表头必须与模板一致，需含研究编号、就诊序号且无重复列、空列或额外列。');
  let out=new Map();
  for(let j=1;j<rows.length;j++){
   let a=rows[j],obj={};keys.forEach((k,i)=>obj[k]=norm(a[i]));
   const {id,visit,note,lab,test,value,unit,ref,time}=obj;
   const fail=m=>stop('第 '+(j+1)+' 条（含表头）'+m);
   if(a.length>hd.length&&a.slice(hd.length).some(Boolean))fail('有表头以外的值。');
   if(!id||!visit)fail('缺少研究编号或就诊序号。');
   if(!note&&!lab&&!test)fail('没有病历或检验项目。');
   if((test&&!value)||(!test&&(value||unit||ref||time)))fail('检验项目、结果需配对填写。');
   if([test,value,unit,ref,time].some(x=>/[\t\r\n]/.test(x||'')))fail('请勿在单个指标中输入换行或制表符。');
   let k=id+'|'+visit;
   if(!out.has(k))out.set(k,{id,visit,note:'',labs:[],tests:[]});
   let o=out.get(k);
   if(note&&o.note&&o.note!==note)fail('与同次就诊已有病历不一致，请先核对，就诊序号须区分不同住院。');
   if(note)o.note=note;
   if(lab)o.labs.push(lab);
   if(test)o.tests.push([test,value,unit,ref,time].join('\t'))
  }
  return [...out.values()].map(({id,visit,note,labs,tests})=>({id,visit,note,lab:[...labs,...(tests.length?['检验项目\t结果\t单位\t参考范围\t采样时间',...tests]:[])].join('\n')}))
 }
 return {read,batch,delimited}
})();
