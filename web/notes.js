/* NeuroData — offline rules for Chinese clinical notes. Findings are review candidates only. */
(function (global) {
  'use strict';
  const labels = Object.freeze({
    sex:'性别', age:'年龄（岁）', chief:'主诉', diagnosis:'诊断原文', admission_dx:'入院/初步诊断', discharge_dx:'出院诊断',
    hypertension:'高血压史', diabetes:'糖尿病史', cad:'冠心病史', af:'房颤史', stroke:'脑卒中史',
    dyslipidemia:'血脂异常史', smoking:'吸烟史', drinking:'饮酒史',
    height:'身高（cm）', weight:'体重（kg）', bmi:'BMI', sbp:'收缩压（mmHg）', dbp:'舒张压（mmHg）',
    nihss:'NIHSS', mrs:'mRS', gcs:'GCS', mmse:'MMSE', moca:'MoCA', hy:'H-Y 分期', edss:'EDSS', barthel:'Barthel 指数'
  });
  const sections = [
    ['family','家\\s*族\\s*史|家族病史|遗传史'],
    ['past','既\\s*往\\s*(?:病\\s*)?史|基础疾病|既往疾病'],
    ['personal','个人史|生活史|生活习惯'],
    ['chief','主\\s*诉'],
    ['admission_dx','入院诊断|初步诊断|入院初步诊断|门诊诊断|初诊诊断'],
    ['discharge_dx','出院诊断|最终诊断'],
    ['diagnosis','临床诊断|主要诊断|其他诊断|诊断结果|诊断'],
    ['intro','患者基本信息|一般资料|基本信息|患者信息|入院记录|住院记录|出院记录|病历摘要'],
    ['exam','查体|入院查体|体格检查|神经系统检查|专科检查|专科情况|生命体征|量表评估|量表评分|评分|现病史|病史摘要|入院情况|出院情况|目前情况'],
    ['other','辅助检查|实验室检查|影像检查|检验结果|检验报告|用药史|婚育史|月经史|过敏史|诊疗经过|住院经过|出院医嘱|治疗方案|诊疗计划|出院指导|医嘱|建议|处置|医师签名|检查结果|诊断依据|鉴别诊断']
  ];
  const sectionRE = new RegExp('(?:^|[\\s:：，,。；;【\\[、])('+
    sections.map(pair=>'('+pair[1]+')').join('|')+')(?:[】\\]]\\s*[:：]?|\\s*[:：]|(?=\\s|$))','gm');
  const family = /(?:家族|父亲|母亲|父母|祖父|祖母|外公|外婆|[父母]系|[父母兄姐弟妹]患|兄弟|姐妹|兄长|胞[兄弟姐妹]|子女|丈夫|配偶|妻子|儿子|女儿|亲属|[父母][有无曾是]|[父母][:：])/;
  const ident = /(?:姓名|身份证(?:号码?)?|住院(?:号码?|编号)|病案(?:号码?|编号)|门诊号|床号|联系(?:人|方式|电话)|电话|手机|住址|家庭地址|现住址|医保卡号|就诊卡号|患者编号|病人编号|籍贯|出生日期|出生年月|工作单位|签名)/;
  const uncertain = /(?:不除外|不排除|待排|疑[有似]?|可疑|考虑|可能|待查|待定|待明确|未明确|[?？])/;
  const blank = /^(?:空白|未填(?:写)?|未提及|未记录|未询问|未查|暂无记录|NA|N\/A|NULL|[-—_./]+)$/i;
  const clean = s=>s.trim().replace(/^[,，:：;；、。\s]+|[,，;；。\s]+$/g,'');
  const norm = s=>s.replace(/[０-９Ａ-Ｚａ-ｚ／：．＝＃％＋－（）]/g, c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/\u3000/g,' ');
  // Bound the evidence window; it is not a general-purpose de-identification service.
  function evidence(s) {
    return String(s).split(ident)[0].replace(/\b\d{11,18}X?\b/gi,'〔已略〕').trim().slice(0,320);
  }
  const histories = [
    ['hypertension',/高血压(?:病)?/], ['diabetes',/糖尿病|\bDM\b/i],
    ['cad',/冠心病|冠状动脉粥样硬化性心脏病/], ['af',/心房颤动|房颤/],
    ['stroke',/脑梗(?:死|塞)?|脑卒中|脑出血|中风/], ['dyslipidemia',/高脂血症|高血脂|血脂异常|血脂升高/],
    ['smoking',/吸烟|抽烟|嗜烟|戒烟|烟龄|烟史|烟酒|[不无]烟/],
    ['drinking',/饮酒|酗酒|喝酒|嗜酒|戒酒|酒龄|酒史|烟酒|[不无]酒/]
  ];
  function history(sentence,kind,add) {
    const s=norm(sentence);
    if (kind==='family'||kind==='other'||kind==='chief'||/_dx$|diagnosis/.test(kind)) return;
    let inFamily=false, inherited='', start=0, offset=0;
    for (const bit of s.split(/[，,、]|(?:以及|及|和|与)(?=有|无|否认|吸烟|饮酒|烟|酒|高|糖|冠|脑|房|心房|血脂)/)) {
      const i=s.indexOf(bit,offset); offset=i+bit.length;
      let a=bit.trim();
      if(!a)continue;
      if(/家族史/.test(s.slice(offset))&&!/[,，]/.test(s.slice(offset).split('家族史')[0])){inherited='';continue;}
      if(/^(?:本人|患者|病人)/.test(a))inFamily=false;
      if(family.test(a)){inFamily=true;inherited='';continue;}
      if(inFamily||ident.test(a)||/建议|宣教|切忌|禁止|指导|需戒|劝其|避免|预防|控制目标|应戒|被动吸烟|糖尿病前期/.test(a)){inherited='';continue;}
      let touched=false;
      const beforeState=inherited;
      for (const [key,re] of histories) {
        const m=re.exec(a);
        if(!m)continue;
        const before=a.slice(0,m.index), after=a.slice(m.index+m[0].length);
        if(/^(?:性|相关|患者|筛查|风险|病因|专科|用药|病药物|药物)/.test(after)&&!/(?:既往|患有|否认)/.test(before))continue;
        const habit=key==='smoking'||key==='drinking';
        const labelValue=after.replace(/^(?:病)?(?:史)?\s*[:=]?\s*/,'');
        let status='';
        if(/未提及|未记录|未询问|未采集/.test(a)) continue;
        if(/不详|不清|未知|不明确|未详|不了解/.test(a)) status='不详';
        else if(uncertain.test(a)||/未否认|未能否认|否认不/.test(a))status='待核对';
        else if(/否认|没有|从不|未曾|从未|无明显|无明确|未患|未发现|无(?:长期|既往|明确|任何|明显|特殊|规律|相关|既往明确|慢性病|其他|大量|吸|饮)?\s*$/.test(before)||
          /^(?:否认|否|无|阴性|-|\(-\))$/.test(labelValue)||/^(?:不|无)(?:烟|酒)/.test(m[0])||
          habit&&/(?:不|未|无)(?:再|曾|长期|经常)?$/.test(before)) status='否认';
        else if(habit&&(/戒[烟酒]|已戒|戒断/.test(a)&&!/未戒|未能戒|未完全戒/.test(a)))status='已戒';
        else if(/(?:患有|曾患|有|患|罹患|既往|合并|诊断为|长期|平素|偶尔|偶有|偶|间断|曾|少量|经常|每天|每日|大量|多年|规律|持续|既往有|曾有|自诉|常|嗜|反复)\s*["“”]?$/.test(before)||
          /^(?:有|是|阳性|\+|\(\+\))$/.test(labelValue)) status='有';
        else if(beforeState&&before.length<4&&!/\d{1,3}(?:余|多|\+)?(?:年|月|天|周|包|支|杯|两|次)/.test(after)) status=beforeState;
        else if(/^[“”"':\s]*(?:病)?史|^(?:病)?史?\s*[:=]?\s*(?:约|近)?(?:\d+|[多十百两一二三四五六七八九]+)(?:余|多|\+)?(?:年|月|天|周|包|支|杯|两|次)/.test(after)||
         /^(?:烟龄|酒龄|烟史|酒史|嗜烟|酗酒|嗜酒)$/.test(m[0])||
         (kind==='past'||kind==='personal')&&before.length<3&&(!after||/^(?:病史|史|[一二三123]级|[12]型|病)$/.test(after)))status='有';
        if(/^(?:未详|不详|未知|未记录|不清|待查|待定|未问|未询问|无记录|暂无记录)$/.test(labelValue)&&status==='有')continue;
        if(!status||a.length>125)continue;
        if(!beforeState||beforeState!==status||i-start>110)start=i;
        const proof=sentence.slice(start,offset).trim();
        add(key,status,proof,status==='待核对'?'表述存在疑问，请核对病史':status==='不详'?'原文明确记录为不详':'');
        inherited=status;touched=true;
      }
      if(!touched)inherited='';
    }
  }

  // Only extract explicitly stated measurements. Never infer diagnoses from measurements.
  const scoreDefs = [
    ['nihss','NIHSS|美国国立卫生研究院卒中量表'], ['mrs','mRS|改良\\s*Rankin\\s*量表'],
    ['gcs','GCS|格拉斯哥昏迷量表'],['mmse','MMSE|简易精神状态检查量表'],
    ['moca','MoCA|蒙特利尔认知评估量表'],['hy','H\\s*(?:[-—–－]|&|和)\\s*Y|Hoehn\\s*(?:and|&|-)\\s*Yahr'],
    ['edss','EDSS'],['barthel','Barthel(?:\\s*指数|\\s*index)?']
  ];
  const namedScore = scoreDefs.map(([k,name])=>[k,new RegExp('(?:^|[^A-Za-z])((?:'+name+')\\s*(?:评分|分期|量表|得分|总分|评分量表)?\\s*(?:为|[:=])?\\s*(\\d{1,3}(?:\\.\\d{1,2})?)(?![\\d./~～-])\\s*(?:分|级|期)?)','ig')]);
  function measures(orig,kind,add) {
    const s=norm(orig);
    if(kind==='family'||kind==='other'||family.test(s))return;
    function scan(re,cb) {
      re.lastIndex=0;
      let m;
      while((m=re.exec(s))) {
        const fragment=m[1].trim();
        const start=m.index+m[0].indexOf(m[1]);
        cb(m,orig.slice(start,start+fragment.length),start);
      }
    }
    scan(/((?:性\s*别|患者|病人|病员)\s*[:=,，、]?\s*([男女])(?:性)?(?!儿|朋友|士们))/g,(m,src)=>add('sex',m[2],src));
    scan(/(?:^|患者|病人|[\s,，;；])(([男女])性?\s*[,，、\s]?\s*(\d{1,3})\s*岁)(?![时起后前])/g,(m,src)=>{add('sex',m[2],src);add('age',m[3],src);});
    scan(/((?:年\s*龄|患者|病人|病员)\s*[:=，,]?\s*(\d{1,3})(?!\d)\s*(岁|周岁)?)(?![时起后前])/g,(m,src)=>{if(m[3]||/^年/.test(m[1]))add('age',m[2],src);});
    scan(/(?:^|[，,\s])((\d{1,3})\s*岁\s*[,，]?\s*([男女])性?)(?!儿)/g,(m,src)=>{add('sex',m[3],src);add('age',m[2],src);});
    if(/_dx$|diagnosis/.test(kind))return;
    scan(/((?:身高|体重|BMI|体质指数|体重指数)\s*(?:为|[:=])?\s*(\d{1,3}(?:\.\d{1,3})?)(?!\d)\s*(厘米|公分|公斤|千克|cm|kg|米|毫米|mm|m|斤|磅|g)?)/ig,(m,src)=>{
      const unit=(m[3]||'').toLowerCase(),v=m[2];
      if(/指数|BMI/i.test(m[1]))add('bmi',v,src);
      else if(/^身高/.test(m[1])&&/^(厘米|公分|cm|米|m)$/.test(unit))
        add('height',/^(米|m)$/.test(unit)?String(Math.round(Number(v)*100000)/1000):v,src,/^(米|m)$/.test(unit)?'原文以米记录，已换算为厘米':'');
      else if(/^体重/.test(m[1])&&/^(kg|公斤|千克)$/.test(unit)) add('weight',v,src);
    });
    scan(/((?:血压|BP)(?:测量)?\s*(?:为|[:=])?\s*(\d{2,3})\s*\/\s*(\d{2,3})(?!\d)\s*(mm\s*Hg|毫米汞柱|kPa)?)/ig,(m,src)=>{
      if(!m[4]||/kPa/i.test(m[4]))return;
      add('sbp',m[2],src);add('dbp',m[3],src);
    });
    for(const [k,re] of namedScore)scan(re,(m,src)=>add(k,m[2],src));
  }
  function parse(input) {
    const found=Object.create(null);
    function add(key,value,line,note='') {
      value=String(value||'').trim();line=evidence(line);
      if(!value||!line||blank.test(value))return;
      let rec=found[key];
      if(!rec)rec=found[key]={key,label:labels[key],value,line,note};
      else if(rec.value!==value && !rec.value.split(' ｜ ').includes(value)) {
        if(rec.line.length<550)rec.line+=' … '+line;
        if((key==='smoking'||key==='drinking')&&[rec.value,value].sort().join('')===['已戒','有'].sort().join('')) {
          rec.value='已戒';rec.note='既往使用及戒断信息并存，请核对时间';
        }else{
          if(rec.value.length<300)rec.value+=' ｜ '+value;
          rec.note='同项记录不同，请按研究时间点核对并选择';
        }
      }
    }
    const text=String(input||'').replace(/\r\n?/g,'\n');
    let kind='intro',offset=0,tag='';
    function read(body) {
      if(!body||kind==='family'||kind==='other')return;
      if(kind==='chief'||kind==='diagnosis'||/_dx$/.test(kind)) {
        const cleaned=clean(body).split(ident)[0].split(/(?:\n\s*(?:病程|药物|医生|医师|患者|家属|签字|入院|出院|记录人)|(?:\n|[。；;])\s*(?=\S{1,8}[:：]))/)[0];
        const lines=cleaned.split(/\n/).map(clean).filter(Boolean);
        const chosen=[];
        for(const ln of lines) {
          if(chosen.length && (kind==='chief'||!/^(?:[①-⑳]|[（(]?\d{1,2}[）).、．\s]|[-•])/.test(ln)))break;
          chosen.push(ln);
        }
        const val=clean(chosen.join('；'));
        if(val&&val.length<=320&&!/\d{11,18}/.test(val)&&!family.test(val)&&!ident.test(val))
          add(kind,val,tag+' '+val,uncertain.test(val)?'原文含不确定表述，请勿作为确诊':'');
      }
      for(const raw of body.split(/[。\n；;！!]/)) {
        if(!raw.trim()||raw.length>1400)continue;
        history(raw,kind,add);
        // Isolate family clauses, so relatives' findings cannot replace patient values.
        for (const part of raw.split(/[；;]/))measures(part,kind,add);
      }
    }
    sectionRE.lastIndex=0;
    let m;
    while((m=sectionRE.exec(text))) {
      read(text.slice(offset,m.index));
      kind=sections[m.slice(2).findIndex(Boolean)][0];tag=m[1];offset=sectionRE.lastIndex;
    }
    read(text.slice(offset));
    return Object.keys(labels).filter(k=>found[k]).map(k=>found[k]);
  }
  global.NDNotes=Object.freeze({parse,labels});
})(globalThis);

