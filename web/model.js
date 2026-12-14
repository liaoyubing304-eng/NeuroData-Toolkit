'use strict';
const Model=(()=>{
 const err=m=>{throw Error(m)};
 const txt=x=>x==null?'':String(x).trim();
 const pii=s=>/(?:患者姓名|病人姓名|姓名|住院号|病案号|门诊号|就诊卡号|证件号|身份证号?码?|联系电话|家庭住址|现住址|手机号码?|联系人|医保号|床号|出生日期)[ \t：:]*[^\s：:*×某█□_]|(?:^|\D)(?:1[3-9]\d{9}|\d{17}[\dXx])(?:$|\D)/m.test(s);
 const key=x=>x.id+'|'+x.visit;
 const sample={id:'DEMO01',visit:'V1',note:'性别：男    年龄：65岁\n主诉：右手震颤伴动作迟缓3年。\n既往史：高血压病史10年，否认糖尿病史。\n个人史：否认吸烟史，偶尔饮酒。\n体格检查：身高 170 cm，体重 65 kg，血压 132/78 mmHg。\n入院诊断：帕金森病',lab:'检验项目\t结果\t单位\t参考范围\t采样时间\n白细胞计数\t6.35\t10^9/L\t3.5-9.5\tT1\n中性粒细胞百分比\t64.9\t%\t40-75\tT1\n血红蛋白\t138\tg/L\t130-175\tT1\nC反应蛋白\t<0.5\tmg/L\t0-5\tT1\n白细胞计数\t7.01\t10^9/L\t3.5-9.5\tT2'};
 const header=['研究编号','就诊序号','病历文本','检验文本','检验项目','结果','单位','参考范围','采样时间'];
 function template(example){
  return [{name:'批量导入',widths:[18,16,52,42,24,15,14,18,16],rows:[header,...(example?[[sample.id,'V1',sample.note,'','白细胞计数','6.35','10^9/L','3.5-9.5','T1'],[sample.id,'V1','','','白细胞计数','7.01','10^9/L','3.5-9.5','T2'],['DEMO02','V2','性别：女\n年龄：58岁\n主诉：右侧肢体无力1天。\n既往史：否认高血压史。','','血红蛋白','125','g/L','115-150','T1']]:[])]}]
 }
 function validate(x){
  for(const v of [x.id,x.visit])if(!/^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/.test(v)||/^\d{8,}$/.test(v))err('编号用 1–32 位字母、数字、短横线或下划线，以字母或数字开头。请勿用病案号等长数字。');
  if(!(x.note||x.lab))err('请先放入病历或检验数据，至少填写一栏。');
  if(x.note.length+x.lab.length>100000)err(x.id+' 文本超过 10 万字，请精简后导入。');
  if(pii(x.note+'\n'+x.lab))err('检测到疑似姓名、住院号、联系方式等标识。请在源文件中删除标识字段，确保已去标识后重新导入。')
 }
 const cols=['type','code','label','value','unit','ref','time','line','note','raw'];
 function entry(type,o){
  const r={type,code:o.key||o.name||'',label:o.label,value:o.value,unit:o.unit,ref:o.ref,time:o.time,line:o.line,note:o.note,raw:o.raw};
  for(const k of cols)r[k]=txt(r[k]);
  return {...r,original:{...r},omit:false,pick:false}
 }
 function parse(x){
  x={id:txt(x.id),visit:txt(x.visit),note:txt(x.note),lab:txt(x.lab)};
  validate(x);
  let items=[];
  if(x.note)items.push(...NDNotes.parse(x.note).map(o=>entry('n',o)));
  if(x.lab)items.push(...NDLabs.parse(x.lab).map(o=>entry('l',o)));
  if(items.length>800)err('单次就诊超过 800 条，请缩小范围。');
  return {...x,items,done:false}
 }
 const change=r=>['code','label','value','unit','ref','time'].some(k=>txt(r[k])!==txt(r.original[k]));
 function groups(x){
  let g=new Map();
  for(const r of x.items)if(!r.omit&&txt(r.code)){
   let k=r.type+':'+txt(r.code);if(!g.has(k))g.set(k,[]);g.get(k).push(r)
  }
  return g
 }
 function confirmable(x){
  validate(x);
  if(!x.items.some(r=>!r.omit))err('没有可纳入的结果。请手动补录，或删除本次就诊。');
  for(let r of x.items)if(!r.omit){
   if(!txt(r.label)||!txt(r.value))err('有未填写的变量名或结果，请补充或排除该行。');
   if(txt(r.code)&&!/^[A-Za-z0-9_+%.\-]{1,45}$/.test(txt(r.code)))err('变量代码仅限字母、数字及 _ + % . - ，最多45位。');
   if(pii(cols.map(k=>r[k]).join('\n')))err('发现疑似直接标识，请先去除后再确认。')
  }
  for(let rs of groups(x).values())if(rs.filter(r=>r.pick).length>1)err('同一变量只能指定一条宽表记录。')
 }
 function checked(data,existing=[]){
  const set=new Set(existing.map(key));let size=0;
  if(existing.length+data.length>500)err('每批最多 500 次就诊，请分批保存。');
  for(const x of data){
   validate(x);
   if(set.has(key(x)))err(x.id+' / '+x.visit+' 已存在，请修改就诊序号或编辑原记录。');
   set.add(key(x));size+=x.note.length+x.lab.length
  }
  if(size+existing.reduce((n,x)=>n+x.note.length+x.lab.length,0)>2000000)err('文本过大，请分批导入。')
 }
 function num(v){
  let s=txt(v);return /^-?(0|[1-9]\d*)(\.\d+)?$/.test(s)&&s.replace(/[.\-]/g,'').length<=15&&Number.isFinite(+s)?+s:s
 }
 function sheets(all,evidence){
  let cases=all.filter(x=>x.done);
  if(!cases.length)err('尚无已核对就诊。');
  let base=['研究编号','就诊序号'],wkeys=new Map(),wide=[],cs=[base.concat(['病历条数','检验条数','排除条数','人工改动','未选重复组'])],
  notes=[base.concat(['代码','变量','核对结果','自动提取原值','备注','处理'])],
  labs=[base.concat(['代码','项目','结果原样','纯数值','单位','参考范围','采样时间','宽表状态','原项目','自动提取原值','原单位','原参考范围','原采样时间','原代码','备注','处理'])],
  qc=[base.concat(['类别','变量','记录内容','原因或变更','原代码','原名称','原值','原单位','原采样时间','原参考范围'])];
  if(evidence){labs[0].push('证据行');notes[0].push('证据行')}
  for(const x of cases){
   confirmable(x);
   const pre=[x.id,x.visit],g=groups(x),m=new Map(),n=x.items.filter(r=>r.type==='n'&&!r.omit).length,l=x.items.filter(r=>r.type==='l'&&!r.omit).length;
   cs.push(pre.concat([n,l,x.items.length-n-l,x.items.filter(change).length,[...g.values()].filter(a=>a.length>1&&!a.some(r=>r.pick)).length]));
   for(const r of x.items){
    const isLab=r.type==='l',orig=r.original,code=txt(r.code),label=txt(r.label),u=txt(r.unit),val=txt(r.value),a=g.get(r.type+':'+code)||[],rep=a.length>1,chosen=code&&(!rep||r.pick),status=!code?'无代码，仅明细':chosen?'纳入':a.some(j=>j.pick)?'未选':'重复未选',
    edit=!orig.label?'手动新增':change(r)?'人工修改':'已核对';
    const why=[r.omit?'排除':'',r.note,edit!=='已核对'?edit:'',!chosen&&!r.omit?status:'',isLab&&!u?'单位空缺':''].filter(Boolean).join('；');
    if(why)qc.push(pre.concat([isLab?'检验':'病历',label,val,why,orig.code,orig.label,orig.value,orig.unit,orig.time,orig.ref]));
    if(r.omit)continue;
    let row=pre.concat(isLab?[code,label,val,typeof num(val)==='number'?num(val):'',u,txt(r.ref),txt(r.time),status,r.raw,orig.value,orig.unit,orig.ref,orig.time,orig.code,r.note,edit]:[code,label,val,orig.value,r.note,edit]);
    if(evidence)row.push(r.line);
    (isLab?labs:notes).push(row);
    if(chosen){
     const k=(isLab?'L_':'N_')+code+(isLab?' ['+(u||'未标单位')+']':'');
     if(!wkeys.has(k))wkeys.set(k,[k,isLab?'检验':'病历',code,label,u]);
     m.set(k,isLab||/^(age|height|weight|sbp|dbp|bmi|nihss|mrs|gcs|mmse|moca)$/.test(code)?num(val):val)
    }
   }
   wide.push([pre,m])
  }
  const hdr=base.concat([...wkeys.keys()]);
  if(hdr.length>1500)err('宽表列数超过 1500，请检查单位或分批。');
  const wideRows=[hdr,...wide.map(([p,m])=>p.concat([...wkeys.keys()].map(k=>m.get(k)??'')))];
  const dict=[['宽表列名','类别','代码','首条变量名','原单位'],...wkeys.values()];
  return [
   ['分析宽表',wideRows,[19,16,...Array.from(wkeys.values(),v=>v[1]==='病历'?24:22)]],['就诊索引',cs,[19,16,14,14,14,14,18]],['病历明细',notes,[18,15,20,22,45,42,40,14,60]],['检验明细',labs,[18,15,17,25,18,14,18,22,22,20,22,19,16,20,22,18,42,14,60]],['核对记录',qc,[18,15,13,26,30,46,20,24,25,16,22,20]],['变量字典',dict,[32,16,20,30,18]],['使用说明',[['项目','说明'],['来源','NeuroData v1.0 离线规则提取，经使用者确认；仅供科研整理。'],['就诊','研究编号与就诊序号共同标记一次就诊，均为文本。'],['宽表','N_ 为病历，L_ 为检验。原单位分列，不换算。重复代码只取手动选定项，未选留空。'],['空白','可能未记录、未提取、排除或重复未选，不能当作阴性或零。无代码项仅保留于明细。'],['数值','明细同时保留原样结果；带比较符、非纯数值等不进纯数值列。病历变量需核对单位。'],['证据行',evidence?'已附证据行，注意保护敏感信息。':'未附原文行；提取结果仍可能含敏感信息。'],['核对','自动提取可能有误。明细含初始提取值，核对记录含人工修改、排除与警示，使用前对照源记录。']],[18,84]]
  ].map(([name,rows,widths])=>({name,rows,widths:widths.slice(0,rows[0].length)}))
 }
 const enc=new TextEncoder(),dec=new TextDecoder();
 async function cryptKey(pass,salt){
  if(!crypto.subtle)err('浏览器不支持加密，请用新版 Edge 或 Chrome。');
  const m=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }
 async function save(data,password){
  if(password.length<10||!password.trim())err('请设置至少 10 位的独立密码。');
  const plain=enc.encode(JSON.stringify(data));if(plain.length>40000000)err('项目超过 40 MB，请分批。');
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await cryptKey(password,salt);
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,plain);
  return new Blob(['ND01',salt,iv,ct])
 }
 async function load(b,password){
  if(dec.decode(b.slice(0,4))!=='ND01')err('请选择本程序保存的 .ndx 文件。');
  const k=await cryptKey(password,b.slice(4,20));
  let d;try{d=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(20,32)},k,b.slice(32))))}catch{err('密码不正确或备份损坏。')}
  if(!Array.isArray(d)||!d.length||!d.every(x=>['id','visit','note','lab'].every(k=>typeof x[k]==='string')&&typeof x.done==='boolean'&&Array.isArray(x.items)&&x.items.length<=800&&x.items.every(r=>['l','n'].includes(r.type)&&cols.every(k=>typeof r[k]==='string'&&typeof r.original?.[k]==='string')&&typeof r.pick==='boolean'&&typeof r.omit==='boolean')))err('备份格式不兼容。');
  checked(d);for(const x of d)if(x.done)confirmable(x);
  return d
 }
 return {key,sample,template,entry,parse,groups,change,confirmable,checked,sheets,save,load,pii,validate}
})();
