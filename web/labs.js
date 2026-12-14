/* NeuroData - offline, rule-based Chinese laboratory text parser.
   No unit conversion, severity assessment, imputation, or deduplication. */
(function (root) {
  'use strict';
  const index = new Map(), catalog = [], names = [], differential = new Map();
  const norm = s => String(s == null ? '' : s).replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0)-65248)).replace(/\u3000/g, ' ').replace(/\uFEFF/g, '').trim();
  const key = s => norm(s).replace(/\s+/g, '').toUpperCase();
  function alias(a, obj) {
    for (const word of a) { index.set(key(word), obj); names.push(word); }
  }
  function def(name,label,...other) {
    const item = {name,label};
    catalog.push(item);
    alias([name,label,...other], item);
    return item;
  }
  def('WBC','白细胞计数','白细胞','白细胞总数','白血球计数','白血球','血白细胞计数','血白细胞','WBC计数','WBC#');
  def('RBC','红细胞计数','红细胞','红细胞总数','红血球计数','红血球','血红细胞计数','RBC计数','RBC#');
  def('Hb','血红蛋白','HGB','血红蛋白量','血红蛋白浓度','血色素');
  def('PLT','血小板计数','血小板','血小板总数','PLT计数','PLT#');
  def('HCT','红细胞压积','红细胞比容','红细胞比积','PCV');
  def('MCV','平均红细胞体积','红细胞平均体积');
  def('MCH','平均红细胞血红蛋白量','红细胞平均血红蛋白量','平均血红蛋白量');
  def('MCHC','平均红细胞血红蛋白浓度','红细胞平均血红蛋白浓度','平均血红蛋白浓度');
  def('RDW-CV','红细胞分布宽度变异系数','红细胞体积分布宽度变异系数','RDWCV');
  def('RDW-SD','红细胞分布宽度标准差','红细胞体积分布宽度标准差','RDWSD');
  def('MPV','平均血小板体积','血小板平均体积');
  def('PDW','血小板分布宽度','血小板体积分布宽度');
  function diff(code,zh,codes,cn) {
    const a=[code,...codes], b=[zh,...cn];
    const ab = def(code,zh+'计数',...b.flatMap(p=>['计数','绝对计数','绝对值','绝对数','数目','数','#'].map(t=>p+t)),...a.flatMap(p=>['#','-ABS','ABS','绝对值','计数'].map(t=>p+t)));
    const pct = def(code+'_PCT',zh+'百分比',...b.flatMap(p=>['百分比','百分率','比率','比值','比例','%','占比'].map(t=>p+t)),...a.flatMap(p=>['%','-PCT','百分比'].map(t=>p+t)));
    alias([...a,...b], {amb:code});
    differential.set(code,{ab,pct});
  }
  diff('NEUT','中性粒细胞',['NE','NEU','NEUTRO'],['中性粒','中性细胞','中性白细胞']);
  diff('LYM','淋巴细胞',['LY','LYMPH','LYMP'],['淋巴']);
  diff('MONO','单核细胞',['MO','MON'],['单核']);
  diff('EOS','嗜酸性粒细胞',['EO'],['嗜酸粒细胞','嗜酸细胞']);
  diff('BASO','嗜碱性粒细胞',['BA','BAS'],['嗜碱粒细胞','嗜碱细胞']);
  def('ALT','丙氨酸氨基转移酶','谷丙转氨酶','丙氨酸转氨酶','谷丙氨基转移酶','谷氨酸丙酮酸转氨酶','GPT','ALT(GPT)');
  def('AST','天门冬氨酸氨基转移酶','天门冬氨酸转氨酶','谷草转氨酶','谷草氨基转移酶','门冬氨酸氨基转移酶','GOT','AST(GOT)');
  def('ALB','白蛋白','清蛋白','血清白蛋白','血清清蛋白','血浆白蛋白');
  def('TP','总蛋白','血清总蛋白');
  def('GLB','球蛋白','血清球蛋白','GLOB');
  def('AGR','白球比','A/G','白蛋白/球蛋白','白球比例');
  def('TBIL','总胆红素','血清总胆红素','总胆红素测定','T-BIL');
  def('DBIL','直接胆红素','结合胆红素','D-BIL');
  def('IBIL','间接胆红素','非结合胆红素','I-BIL');
  def('GGT','γ-谷氨酰转移酶','γ谷氨酰转移酶','谷氨酰转肽酶','γ-谷氨酰转肽酶','γ-GT','γ-GGT','γ谷氨酰转肽酶','谷氨酰转移酶');
  def('ALP','碱性磷酸酶','AKP');
  def('Cr','肌酐','肌酐测定','肌酸酐','血清肌酐','血肌酐','SCR','CREA','CRE');
  def('BUN','尿素氮','血尿素氮','血清尿素氮');
  def('UREA','尿素','血尿素','血清尿素');
  def('UA','尿酸','血尿酸','血清尿酸','SUA','URIC');
  def('eGFR','估算肾小球滤过率','估算的肾小球滤过率','估计肾小球滤过率','肾小球滤过率估算值','估算肾小球滤过率(eGFR)');
  def('CysC','胱抑素C','血清胱抑素C','胱蛋白酶抑制剂C','Cys-C');
  def('TC','总胆固醇','胆固醇','血清总胆固醇','CHOL','TCHO','T-CHO');
  def('TG','甘油三酯','甘油三脂','三酰甘油','血清甘油三酯','TRIG');
  def('HDL-C','高密度脂蛋白胆固醇','高密度脂蛋白-胆固醇','高密度脂蛋白','HDLC','HDL');
  def('LDL-C','低密度脂蛋白胆固醇','低密度脂蛋白-胆固醇','低密度脂蛋白','LDLC','LDL');
  def('ApoA1','载脂蛋白A1','载脂蛋白AⅠ','载脂蛋白A-I','ApoA-I');
  def('ApoB','载脂蛋白B');
  def('Lpa','脂蛋白(a)','Lp(a)','脂蛋白a','Lp-a');
  def('GLU','葡萄糖','血糖','血清葡萄糖','血浆葡萄糖','Glucose');
  def('FPG','空腹血糖','空腹葡萄糖','空腹血浆葡萄糖','FBG');
  def('HbA1c','糖化血红蛋白','糖化血红蛋白A1c','A1C');
  def('CRP','C反应蛋白','C-反应蛋白','C反应蛋白测定','C反应性蛋白','C-反应性蛋白');
  def('hs-CRP','超敏C反应蛋白','超敏C-反应蛋白','高敏C反应蛋白','高敏C-反应蛋白','超敏C反应性蛋白','超敏C-反应性蛋白','hsCRP','sCRP');
  def('ESR','红细胞沉降率','红细胞沉降速率','血沉');
  def('PCT_Pro','降钙素原','降钙素原测定');
  def('PCT_Plt','血小板压积','血小板比容');
  def('PT','凝血酶原时间','血浆凝血酶原时间');
  def('APTT','活化部分凝血活酶时间','活化部分凝血活酶时间测定','活化部分凝血酶时间');
  def('INR','国际标准化比值','国际标准化比率','凝血酶原国际标准化比值','PT-INR');
  def('FIB','纤维蛋白原','纤维蛋白原含量','血浆纤维蛋白原','Fbg');
  def('TT','凝血酶时间');
  def('D-dimer','D-二聚体','D二聚体','D-D','D-Dimer定量','D-二聚体定量','DD','D-Dim','DDimer','D-二聚体测定');
  def('K','钾','钾离子','血钾','血清钾','K+');
  def('Na','钠','钠离子','血钠','血清钠','Na+');
  def('Ca','总钙','钙','血钙','血清钙','血清总钙');
  def('iCa','离子钙','游离钙','Ca2+','Ca++');
  def('Cl','氯','氯离子','血氯','血清氯','Cl-');
  def('Mg','镁','血镁','镁离子','Mg2+');
  def('P','无机磷','磷','血磷','血清无机磷');
  def('Hcy','同型半胱氨酸','血浆同型半胱氨酸','同型半胱胺酸','同型半胱氨酸测定','HCYS');
  def('VB12','维生素B12','VitB12','Vit-B12','B12');
  def('FA','叶酸','血清叶酸','Folate');
  def('25OHD','25-羟维生素D','25羟维生素D','25-羟基维生素D','25羟基维生素D','25(OH)D','总25-羟维生素D');
  def('TSH','促甲状腺激素','促甲状腺素','血清促甲状腺激素');
  def('FT3','游离三碘甲状腺原氨酸','游离三碘甲状腺素');
  def('FT4','游离甲状腺素','游离甲状腺激素');
  def('CK','肌酸激酶','肌酸磷酸激酶','磷酸肌酸激酶','CPK');
  def('CK-MB','肌酸激酶同工酶','肌酸激酶MB同工酶','CKMB');
  def('LDH','乳酸脱氢酶');
  def('LAC','乳酸','血乳酸');
  def('BNP','脑钠肽','B型钠尿肽');
  def('NT-proBNP','N末端B型利钠肽原','氨基末端脑钠肽前体','NTproBNP');
  alias(['PCT'],{amb:'PCT'});

  const esc = s => s.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&');
  const dict = [...new Set(names)].sort((a,b)=>b.length-a.length).map(esc).join('|');
  const labelHead = new RegExp('^(?:'+dict+')','i');
  const sepNext = new RegExp('[,;，；、。|]|\\s(?=(?:'+dict+')(?![a-z]|\\s*/))','ig');
  const cmp = '(?:[<>≤≥≦≧][=]?\\s*)?';
  const num = '[+\\-−]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:[eE][-+]?\\d+)?';
  const valStart = new RegExp('^(?:'+cmp+num+'(?:\\s*\\+{1,4}(?!\\d))?|弱阳性|弱阴性|强阳性|阳性|阴性|未检出|未测出|可疑|未见异常|正常|[+-]{1,4}|±|negative|positive|neg|pos)','i');
  const refStart = new RegExp('^(?:'+num+'\\s*(?:至|[-~～—–－−])\\s*'+num+'|[<>≤≥≦≧]=?\\s*'+num+'|阴性|阳性|正常|未检出|negative|positive)','i');
  const power = '(?:[×xX*]?\\s*10\\s*(?:[\\^*]\\s*)?(?:[+]?\\d{1,2}|[⁰¹²³⁴⁵⁶⁷⁸⁹]{1,2})\\s*\\/\\s*[uµμm]?l)';
  const unitHead = new RegExp('^(?:'+power+'|m[lL]\\s*\\/\\s*min\\s*\\/\\s*1\\.73\\s*m(?:\\^?2|²)|mm\\s*\\/\\s*h|mmHg|(?:[nufkdmcpµμ]?I?U|[knufdmcpaµμ]?g|[nmufpµμ]?mol|mmol|个|次|[knm]?IU|[knm]?Eq|[knm]?AU|[knm]?U)\\s*\\/\\s*(?:[dmnuµμ]?L|mol|HPF|LPF|mm³)(?:\\s*\\(?(?:FEU|DDU)\\)?)?|[pfn]?g|[fpµμ]L|U|IU|ng%|[s秒]|%|‰|％|ratio)(?![A-Za-z])','i');
  const countUnit = new RegExp('^'+power+'$','i');
  function resolve(raw,unit) {
    const s = norm(raw).replace(/^[*★☆▲△]+/,'').trim();
    let m=index.get(key(s)), hint='';
    if(!m){
      const b=s.match(/^(.+?)\s*[(\[]([^()\[\]]+)[)\]]$/);
      if(b){
        m=index.get(key(b[1]));
        const other=index.get(key(b[2]));
        if (other && m) {
          if(m.amb && !other.amb && (other.name===m.amb || other.name===m.amb+'_PCT' || other.name.startsWith(m.amb+'_'))) m=other;
          else if(!m.amb && other.amb && (m.name===other.amb || m.name.startsWith(other.amb+'_'))) {}
          else if(m.name!==other.name || m.amb!==other.amb) return {name:'',label:raw,note:'中英文项目名不一致，需核对'};
        } else if (m && !other) hint='项目含附加说明，请核对';
        else if (other) hint='未确认项目全称，请核对';
      } else {
        const a = s.split(/\s+/);
        if(a.length===2 && index.has(key(a[0])) && index.has(key(a[1]))) return resolve(a[0]+'('+a[1]+')',unit);
      }
    }
    const unknown = note=>({name:'',label:raw,note});
    if (!m) return unknown(hint||'项目未匹配，请核对原名');
    if (m.amb==='PCT') return unknown('PCT 含义不唯一，请核对项目');
    const pair=differential.get(m.amb || m.name.replace(/_PCT$/,''));
    if(pair){
      const oriented = unit==='%' ? pair.pct : (countUnit.test(unit) || /^(?:个|[kK])\/[μµu]L$/i.test(unit)) ? pair.ab : null;
      if(m.amb && !oriented) return unknown('未区分绝对计数与百分比，请核对');
      if(oriented && !m.amb && oriented!==m) return unknown('项目与单位冲突，请核对计数或百分比');
      if(m.amb) m=oriented;
    }
    return {name:m.name,label:m.label,note:hint};
  }
  function header(cells) {
    const h={};
    cells.forEach((raw,i)=>{
      const s=key(raw).replace(/[:*]/g,'').replace(/[（(].+?[）)]$/,'');
      if(/^(?:检验|检查|检测|化验|测定|报告|测试)?(?:项目|项目名称|指标|指标名称|名称|中文名称|中文名)$|^(?:项目名|项目中文名|检验名称|LAB|TEST|NAME|ITEM|ITEMNAME|TESTNAME)$/.test(s)) h.raw=i;
      else if(/^(项目简称|项目缩写|英文|英文名称|英文缩写|英文名|缩写|缩写名|项目英文名|代号|简写|简称|CODE|ABBR)$/.test(s))h.code=i;
      else if(/^(?:本次|检验|检查|测定|检测|化验|报告|测试)?(?:结果|结果值|值|数值)$|^(?:VALUE|RESULT|LABVALUE|定量结果)$/.test(s))h.value=i;
      else if(/^(?:结果|测量|检验)?单位$|^UNITS?$/.test(s))h.unit=i;
      else if(/^(参考范围|正常范围|参考区间|参考值|正常值|参考|生物参考区间|生物参考范围|REF|RANGE|REFERENCERANGE)$/.test(s))h.ref=i;
      else if(/^(采样|采集|采血|标本采集|抽血|采标|样本采集)(日期|时间|日期时间)$|^(TIME|SAMPLETIME|COLLECTIONTIME)$/.test(s))h.time=i;
      else if(/^(标志|异常|异常提示|异常标志|标记|提示|结果标志|高低|FLAG)$/.test(s))h.flag=i;
      else if(/^(标本|样本|标本类型|标本种类|样本类型|样本种类|SPECIMEN)$/.test(s))h.specimen=i;
    });
    if(h.value===undefined || (h.raw===undefined && h.code===undefined))return null;
    return h;
  }
  function split(text,sep){
    if(sep!==',')return text.split(sep).map(norm);
    const out=[]; let part='', quote=false;
    for (let i=0;i<text.length;i++){
      const c=text[i];
      if(c==='"' && quote && text[i+1]==='"'){part+='"';i++;}
      else if(c==='"')quote=!quote;
      else if(c===','&&!quote){out.push(norm(part));part='';}
      else part+=c;
    }
    out.push(norm(part));return out;
  }
  const sampleLabel=/(?:标本采集|样本采集|采集|采血|采样|抽血)(?:时间|日期)\s*[:=]?\s*((?:\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}日?(?:[ T]\d{1,2}:\d{2}(?::\d{2})?)?|T\d+|D\d+|第\d+天|\d{1,2}:\d{2}(?::\d{2})?))/i;
  function takeUnit(s){
    const wrapped=s.match(/^\s*[(\[]([^()\[\]]+)[)\]]/);
    if(wrapped && (wrapped[1].trim().match(unitHead)||[])[0]===wrapped[1].trim()) return {unit:wrapped[1].trim(),rest:s.slice(wrapped[0].length).trim()};
    const u=(s.match(unitHead)||[''])[0];
    return {unit:u,rest:s.slice(u.length).trim()};
  }
  const marker=/^(?:[↑↓↗↘↑↓↔!★*]+|偏高|偏低|异常|升高|降低|[HL]{1,2}(?![a-zA-Z]))/i;
  function readValue(s) {
    let v=norm(s), flag='';
    function stripMark(){
      if(/^\*\s*10/i.test(v))return;
      const m=v.match(marker);
      if(m) { flag+=m[0];v=v.slice(m[0].length).trim(); }
    }
    stripMark();
    const m=v.match(valStart);
    if(!m)return null;
    const value=m[0].trim();v=v.slice(m[0].length).trim();
    stripMark();
    const {unit,rest}=takeUnit(v);
    v=rest;stripMark();
    return {value,unit,rest:v,flag};
  }
  function unpackLabel(s) {
    const b=norm(s).match(/^(.*?)[(\[](.+?)[)\]]$/);
    if(b && (b[2].trim().match(unitHead)||[])[0]===b[2].trim())return {raw:b[1].trim(),unit:b[2].trim()};
    return {raw:norm(s),unit:''};
  }
  function specimenWarning(s) {
    return /尿液|尿常规|尿标本|尿沉渣|脑脊液|胸水|腹水|胸腔积液|腹腔积液|关节液|尿道|心包积液|^尿$|^CSF$/i.test(s);
  }
  function prefix(s) {
    return s.replace(/^(?:[【\[]?(?:辅助检查|实验室检查|检验报告|化验结果|检验结果|血常规(?:\(急诊\))?|生化(?:全套)?|肝功能|肾功能|血脂|甲状腺功能|甲功|炎性指标|电解质|凝血(?:功能)?|炎症指标|血生化|化验|检查)[】\]]?(?:\s*(?:结果|提示|示))?\s*[:、,]?\s*)/,'')
        .replace(/^(?:\d{1,3}[.、)]\s*|\d{1,3}\s+)?[*#★☆☑●▲△\s]*/,'');
  }

  function parse(text) {
    const out=[],dups=new Map(),own=(o,p)=>Object.prototype.hasOwnProperty.call(o,p);
    let context='',foreign='',table=null,afterRows=false;
    function add(item) {
      let {raw,value,unit='',ref='',time=context,line,flag='',note='',specimen='',code=''}=item;
      if(!raw || !value)return;
      const named=unpackLabel(raw);
      let alt=code&&key(code)!==key(named.raw)?index.get(key(code)):null;
      const query=alt && index.has(key(named.raw)) ? named.raw+'('+code+')' :named.raw;
      let conflict=unit && named.unit && key(named.unit)!==key(unit);
      unit=unit||named.unit;
      let m=resolve(query,unit),extra=[note,m.note];
      if(conflict){m.name='';extra.push('单位标注不一致');}
      if(specimenWarning(specimen||foreign)){m.name='';extra.push('标本非血液，请核对归类');}
      if(flag)extra.push('原标记 '+flag);
      if(!unit && /\d/.test(value) && !['INR','AGR'].includes(m.name))extra.push('未识别单位');
      const rec={name:m.name,label:m.label,raw,value,unit,ref,time,line,note:extra.filter(Boolean).join('；')};
      if(m.name){
        const prior=dups.get(m.name);
        if(prior){
          const tag='同项多条，核对时间与单位';
          if(!prior.note.includes(tag))prior.note=[prior.note,tag].filter(Boolean).join('；');
          rec.note=[rec.note,tag].filter(Boolean).join('；');
        } else dups.set(m.name,rec);
      }
      out.push(rec);afterRows=true;
    }
    function fromTable(cells,line) {
      const h=table.h, get=k=>own(h,k)?cells[h[k]]||'':'';
      const raw=get('raw')||get('code'),s=get('value');
      if(!raw||/^(?:备注|姓名|患者|床号|科室|申请|报告者|报告时间|检验者|审核|说明|注[:：]|参考范围|性别|年龄|样本号|标本号|住院号|病历号|编号|门诊号)/.test(raw))return;
      if (!s) return;
      const v=readValue(s),exact=v&&!v.rest;
      const value=exact?v.value:s;
      const notes=[];
      if (!exact)notes.push('非标准结果，核对原文');
      if (exact && v.unit && get('unit') && key(v.unit)!==key(get('unit')))notes.push('结果与单位列不一致');
      if (cells.length!==table.count)notes.push('列数与表头不同，请核对');
      add({raw,code:get('code'),value,unit:get('unit')||(exact?v.unit:''),ref:get('ref'),flag:get('flag')||(exact?v.flag:''),specimen:get('specimen'),time:get('time')||(own(h,'time')?'':context),line,note:notes.join('；')});
    }
    function free(chunk,line) {
      let s=prefix(chunk.trim());
      if(!s)return;
      const head=s.match(labelHead);
      if(!head)return;
      let raw=head[0], rest=s.slice(raw.length).trim();
      const bracket=rest.match(/^[(\[]([^()\[\]]+)[)\]]/);
      if(bracket){
        raw+=bracket[0];
        rest=rest.slice(bracket[0].length).trim();
      } else {
        const alt=rest.match(labelHead);
        if(alt && alt[0].length>1 && /[A-Za-z]/.test(alt[0])!==/[A-Za-z]/.test(raw)){
          raw+=' '+alt[0];rest=rest.slice(alt[0].length).trim();
        }
      }
      rest=rest.replace(/^(?:[:=]|测定结果[:=]?|结果[:=]?|为)\s*/,'');
      if(!rest || refStart.test(rest)&&/^\d+(?:\.\d+)?\s*[-~—–]/.test(rest))return;
      const v=readValue(rest);
      if(!v)return;
      if((v.value==='正常'||v.value==='未见异常')&&!/[:=]/.test(s))return;
      if(/^P$/i.test(raw) && !v.unit)return;
      if(!v.unit && /^\s*[→~]/.test(v.rest))return;
      let tail=v.rest.replace(/^[[(]?\s*(?:参考范围|参考值|参考区间|正常范围|正常值)?\s*[:=]?\s*[(\[]?\s*/,'');
      const ref=(tail.match(refStart)||[''])[0];
      let residue=tail.slice(ref.length).replace(/^[)\]]/,'').trim();
      if(!v.unit && ref){const su=takeUnit(residue);v.unit=su.unit;residue=su.rest;}
      if(residue && !v.unit && !ref && /[\u3400-\u9FFF]/.test(residue))return;
      if(residue && !v.unit && !ref && /^[A-Za-z]+[^/]*$/.test(residue) && /^[+-]$/.test(v.value))return;
      if(!v.unit && !ref && /^[a-zA-Z]$/.test(raw) && !/[:=\s]/.test(s))return;
      if(!v.unit && /^\d{4}$/.test(v.value) && /[-/.年]/.test(residue))return;
      add({raw,value:v.value,unit:v.unit,ref,flag:v.flag,line,note:residue?'有未解析内容，核对原文':''});
    }
    for(const line of String(text||'').split(/\r\n?|\n/)){
      let s=norm(line);
      if(!s){table=null;context='';foreign='';afterRows=false;continue;}
      const time=s.match(sampleLabel);
      if(time){context=time[1];afterRows=false;}
      if(/^(?:标本(?:类型|种类)?|样本(?:类型|种类)?)\s*[:=]/.test(s))foreign=s.split(/[:=]/)[1];
      if(/^(?:尿常规|尿液|脑脊液|胸水|腹水|尿沉渣)/.test(s))foreign=s;
      if(/^(?:血常规|血生化|血清生化|血液检验)/.test(s))foreign='';
      const sep=s.includes('\t')?'\t':s.includes('|')?'|':s.includes(',')?',':null;
      const cells=sep?split(line,sep):s.split(/\s+/);
      const h=header(cells);
      if(h){
        table={h,sep,count:cells.length};
        if(afterRows)context='';
        afterRows=false;
        continue;
      }
      if(table && ((table.sep && sep===table.sep) || (!table.sep&&!sep && cells.length===table.count)) && cells.length>=2){
        fromTable(cells,line);continue;
      }
      if(time) s=s.replace(time[0],'').trim();
      if(!s)continue;
      if(sep==='\t' || sep==='|' || (sep===',' && index.has(key(cells[0])) && readValue(cells[1]))){
        let start=cells.findIndex(x=>x);
        if(/^\d+$/.test(cells[start])&&cells.length>=3)start++;
        const c=cells.slice(start);
        if(c.length>1 && c[0] && readValue(c[1]) && !index.has(key(c[0])) && !/^(?:年龄|性别|姓名|体重|身高|电话|住院号|床号|编号|研究编号|门诊号|病历号|病案号|样本|报告|日期|时间|病人|ID|病例|患者|主诉|入院|地址|诊断|发病)/i.test(c[0])){
          const v=readValue(c[1]);
          if(!v.rest && (c[0].length<40) && (c.length>=3||v.unit||!/^\d+$/.test(v.value))){
            const tail=c.slice(2),unit=v.unit||tail.find(t=>unitHead.test(t))||'';
            const ref=tail.find(t=>refStart.test(t))||'';
            add({raw:c[0],value:v.value,unit,ref,flag:v.flag,line});continue;
          }
        }
        s=c.join(' ');
      }
      s=prefix(s);
      const parts=s.split(sepNext);
      for (let j=0;j<parts.length;j++){
        if(j+1<parts.length && index.has(key(parts[j])) && labelHead.test(parts[j+1])){
          free(parts[j]+' '+parts[j+1],line);j++;continue;
        }
        free(parts[j],line);
      }
    }
    return out;
  }
  root.NDLabs=Object.freeze({parse,catalog:catalog.map(({name,label})=>({name,label}))});
})(globalThis);

