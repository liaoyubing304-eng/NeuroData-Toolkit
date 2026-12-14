'use strict';
require('./labs.js');
const A = require('node:assert/strict');
const {parse,catalog} = globalThis.NDLabs;
const batch = [
  ['WBC: 5.0*10^9/L',[['WBC','5.0','*10^9/L']]],
  ['项目 结果 单位 参考范围\n白细胞计数（WBC） 6.5 ↑ 10^9/L 3.5~9.5',[['WBC','6.5','10^9/L','3.5~9.5']]],

  ['甲状腺功能：TSH 2.3 µIU/mL FT3 3.65 pmol/L',[['TSH','2.3','µIU/mL'],['FT3','3.65','pmol/L']]],
  ['C反应蛋白 > 1 mg / L',[['CRP','> 1','mg / L']]],
  ['血糖正常\nP 65\n血糖：7.2→10.3mmol/L',[]],
  ['A/G 1.6\nLp(a) 16 mg/dL',[['AGR','1.6'],['Lpa','16','mg/dL']]],

  ['检验项目\t结果\t单位\t参考范围\t采样时间\n白细胞计数\t6.35\t10^9/L\t3.5-9.5\tT1',[['WBC','6.35','10^9/L','3.5-9.5','T1']]],
  ['结果\t单位\t参考值\t项目名称\t采样时间\n4.31\t10^12/L\t3.8~5.1\t红细胞\t2025-04-14 12:15',[['RBC','4.31','10^12/L','3.8~5.1','2025-04-14 12:15']]],
  ['采样时间：2026年12月1日 08:22\n1. 白细胞计数（WBC）：6.10 10^9/L (3.5-9.5)',[['WBC','6.10','10^9/L','3.5-9.5','2026年12月1日 08:22']]],
  ['★WBC：6.35×10⁹/L 3.5-9.5；Hb 130g/L； CRP<0.3mg/L，hs-CRP 0.5 mg/L。',[['WBC','6.35','×10⁹/L','3.5-9.5'],['Hb','130','g/L'],['CRP','<0.3','mg/L'],['hs-CRP','0.5','mg/L']]],
  ['白细胞计数\t6.35\t10^9/L\t3.5-9.5\n中性粒细胞\t4.8\t10^9/L\n淋巴细胞\t30.00\t%\n中性粒细胞百分比 70.0%',[['WBC','6.35','10^9/L','3.5-9.5'],['NEUT','4.8','10^9/L'],['LYM_PCT','30.00','%'],['NEUT_PCT','70.0','%']]],
  ['NEUT 4.3\nLYM# 4.2\n中性粒细胞绝对值 40%\nNEUT% 40.0\n单核细胞 5%',[['','4.3'],['LYM','4.2'],['','40','%'],['NEUT_PCT','40.0'],['MONO_PCT','5','%']]],
  ['检验项目\t结果\t单位\t参考范围\n定性检测\t弱阳性\t\t阴性\n未定项\t+/-\t\t阴性',[['','弱阳性','','阴性'],['','+/-','','阴性']]],
  ['性别 男，患者75岁有高血压病史30年\n主诉：无力3天\n新发糖尿病\n血压 124/80mmHg\n既往白细胞升高\n血糖3年前异常\n住院号\t45678\t姓名\t患者\n体温 35.4℃\n收缩压下降',[]],
  ['白细胞 6.35 10⁹/L 3.5~9.5 红细胞 4.32 10¹²/L 3.8-5.1 Hb 150 g/L',[['WBC','6.35','10⁹/L','3.5~9.5'],['RBC','4.32','10¹²/L','3.8-5.1'],['Hb','150','g/L']]],
  ['血常规：WBC 7.25×10^9/L，NEUT% 62%，LYM 1.9 x10^9/L，PLT 202 ×10⁹/L。',[['WBC','7.25','×10^9/L'],['NEUT_PCT','62','%'],['LYM','1.9','x10^9/L'],['PLT','202','×10⁹/L']]],
  ['D-二聚体：≤0.25 mg/L FEU (<0.5)\n同型半胱氨酸: 8.4 μmol/L\n血钠 144 mmol/L\neGFR ≥90 mL/min/1.73m²',[['D-dimer','≤0.25','mg/L FEU','<0.5'],['Hcy','8.4','μmol/L'],['Na','144','mmol/L'],['eGFR','≥90','mL/min/1.73m²']]],
  ['WBC 3.5-9.5\n肌酐测定正常值40-90\n采血时间：2026-09-15\nPLT 204 10^9/L\n采样时间：T2\nPLT 202 10^9/L',[['PLT','204','10^9/L','','2026-09-15'],['PLT','202','10^9/L','','T2']]],
  ['采样时间,中文名称,英文名,结果,单位,参考区间\nT3,中性粒细胞,NEUT#,4.5,10^9/L,2-6\nT4,中性粒细胞,NEUT%,46,%,40-60',[['NEUT','4.5','10^9/L','2-6','T3'],['NEUT_PCT','46','%','40-60','T4']]],
  ['项目名称\t结果\t单位\t标本类型\n白细胞\t4\t/HPF\t尿液\n血糖\t4.2\tmmol/L\t血浆',[['','4','/HPF'],['GLU','4.2','mmol/L']]],
  ['APTT 25.3 s\nFT3 4.1 pmol/L\nCREA 72 umol/L\n钾离子(K+) 4.5 mmol/L\n乙型肝炎表面抗原\t阴性\t\t阴性',[['APTT','25.3','s'],['FT3','4.1','pmol/L'],['Cr','72','umol/L'],['K','4.5','mmol/L'],['','阴性','','阴性']]],
  ['项目名\t结果\t单位\nGLU\t4.50\tmmol/L\nC反应蛋白\t< 0.50\tmg/L',[['GLU','4.50','mmol/L'],['CRP','< 0.50','mg/L']]],
  ['肾功能：尿素 4.0mmol/L；肌酐 88μmol/L；尿酸 260 μmol/L。',[['UREA','4.0','mmol/L'],['Cr','88','μmol/L'],['UA','260','μmol/L']]],
  ['ALT 22 U/L AST 19 U/L TG 1.80 mmol/L LDL-C 2.81 mmol/L',[['ALT','22','U/L'],['AST','19','U/L'],['TG','1.80','mmol/L'],['LDL-C','2.81','mmol/L']]],
  ['PCT 1.0 ng/mL\n降钙素原(PCT) <0.10 ng/mL\n血小板压积(PCT) 0.20%',[['','1.0','ng/mL'],['PCT_Pro','<0.10','ng/mL'],['PCT_Plt','0.20','%']]],
  ['检验项目\t结果\t单位\t参考范围\t异常标志\n白细胞\t8.6↑\t10^9/L\t3-8\tH\n总蛋白\t72\tg/L\t66-88\t',[['WBC','8.6','10^9/L','3-8'],['TP','72','g/L','66-88']]],
  ['WBC 6.22 10^9/L ↓ 4.00～10.00\n红细胞 4.0×10^12/L （参考值 3.5-5.5）',[['WBC','6.22','10^9/L','4.00~10.00'],['RBC','4.0','×10^12/L','3.5-5.5']]],
  ['采集时间：T1\nWBC\t5.6\t10^9/L\n\n报告时间：T2\nWBC\t7.6\t10^9/L',[['WBC','5.6','10^9/L','','T1'],['WBC','7.6','10^9/L','','']]],
  ['项目名称\t结果\t单位\n白细胞计数\t0\t10^9/L\n中性粒细胞百分比\t0.00\t%',[['WBC','0','10^9/L'],['NEUT_PCT','0.00','%']]],
  ['检验项目 结果 单位 参考范围\n白细胞 5.6 10^9/L 3.5-9.5\n血红蛋白 142 g/L 115-150',[['WBC','5.6','10^9/L','3.5-9.5'],['Hb','142','g/L','115-150']]],
];
let fail=0;
for(const [i,[t,expected]] of batch.entries()){
 const got=parse(t);
 try{A.equal(got.length,expected.length);got.forEach((r,j)=>{
  A.deepEqual([r.name,r.value,r.unit,r.ref,r.time].slice(0,expected[j].length),expected[j]);
  for(const k of ['name','label','raw','value','unit','ref','time','line','note']) A.equal(typeof r[k],'string');
 });}catch(e){console.error('fail',i+1,JSON.stringify(got),e.message);fail++;}
}
A(parse('WBC 6.2\nWBC 5.4').every(r=>r.note.includes('同项')));
A.equal(new Set(catalog.map(r=>r.name)).size,catalog.length);
for(const item of catalog){
  A.match(item.name,/^[A-Za-z0-9_+%.\-]{1,45}$/);
  A.equal(parse('检验项目\t结果\t单位\n'+item.label+'\t1.4\t')[0]?.name,item.name);
}
if(fail)process.exitCode=1;
console.log(batch.length-fail,'/',batch.length,'passed;',catalog.length,'canonical lab labels');

