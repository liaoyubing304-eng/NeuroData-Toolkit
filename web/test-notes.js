'use strict';
require('./notes.js');
const assert=require('node:assert/strict');
const {labels,parse}=NDNotes;
let count=0;
function sample(src,expected){
 const rows=parse(src),o={}; 
 for(const row of rows) {
   assert.equal(row.label,labels[row.key]); assert.ok(row.value&&row.line&&typeof row.note==='string');
   assert.ok(!o[row.key]);o[row.key]=row.value;
 }
 assert.deepStrictEqual(o,expected,src+' '+JSON.stringify(o));count++;return rows;
}
let rows=sample(
 '姓名：甲某 性别：男 年龄：66岁 住院号：1234567\n主诉：头晕反复3年，加重2天。\n既往史：有高血压病史10年，否认糖尿病、冠心病及房颤。\n个人史：吸烟30年，戒烟5年，偶尔饮酒。\n家族史：母亲糖尿病。\n入院诊断：1.后循环缺血？\n2.高血压\n查体：身高1.75m，体重70kg，BP 135/80 mmHg，NIHSS 3分，MoCA评分 25分。\n出院诊断：缺血性脑卒中。',
 {sex:'男',age:'66',chief:'头晕反复3年，加重2天',admission_dx:'1.后循环缺血？；2.高血压',discharge_dx:'缺血性脑卒中',hypertension:'有',diabetes:'否认',cad:'否认',af:'否认',smoking:'已戒',drinking:'有',height:'175',weight:'70',sbp:'135',dbp:'80',nihss:'3',moca:'25'});
assert.ok(rows.find(a=>a.key==='admission_dx').note);
assert.ok(!/1234567|甲某/.test(JSON.stringify(rows)));
sample('患者男性，65岁，因右手震颤伴行动迟缓3年入院。既往高血压病史10年，糖尿病史5年，否认吸烟史，偶有饮酒。',{sex:'男',age:'65',hypertension:'有',diabetes:'有',smoking:'否认',drinking:'有'});
sample('患者，女，72岁，入院血压130/70mmHg。既往否认高血压及糖尿病、房颤病史。无烟酒嗜好。',{sex:'女',age:'72',sbp:'130',dbp:'70',hypertension:'否认',diabetes:'否认',af:'否认',smoking:'否认',drinking:'否认'});
sample('既往史：高血压、糖尿病，母亲有冠心病。',{hypertension:'有',diabetes:'有'});
sample('家族史：父亲高血压，母亲房颤，妹妹糖尿病。父母均为吸烟者。',{});
sample('性 别：女 年 龄：６７岁，个人史：从不吸烟、饮酒。',{sex:'女',age:'67',smoking:'否认',drinking:'否认'});
sample('既往史：高血压史不详。糖尿病：否。冠心病？。房颤史：不清。高脂血症未提及。',{hypertension:'不详',diabetes:'否认',cad:'待核对',af:'不详'});
sample('患者，女，58岁。无高血压家族史。',{sex:'女',age:'58'});
sample('既往史：否认高血压史，糖尿病史5年，冠心病史不详。',{hypertension:'否认',diabetes:'有',cad:'不详'});
sample('既往史：有高血压病，否认脑梗死、脑出血。',{hypertension:'有',stroke:'否认'});
sample('NIHSS评分3分，mRS 0级，GCS 15分，MMSE：19分，MoCA 20分，H-Y分期：2.5期，EDSS 4.5，Barthel 指数 90分。',
 {nihss:'3',mrs:'0',gcs:'15',mmse:'19',moca:'20',hy:'2.5',edss:'4.5',barthel:'90'});
sample('NIHSS：0\nmRS评分：1。',{nihss:'0',mrs:'1'});
sample('性别：女，年龄：64岁，主 诉：肢体乏力；入院诊断：病因待查。',{sex:'女',age:'64',chief:'肢体乏力',admission_dx:'病因待查'});
sample('体重140斤，身高1760毫米。BP 16/10kPa。血压130/82。',{});
sample('身高 176 公分，体重：70千克，BMI：22.6，血压：130／82 毫米汞柱。',{height:'176',weight:'70',bmi:'22.6',sbp:'130',dbp:'82'});
sample('建议患者戒烟戒酒，监测血压。',{});
sample('姓名：测某 身份证号：012345678912345678 出生日期：某月某日 住院号：12345678',{});
sample('住院号：12345678 姓名：测某 性别：男 年龄：70岁\n主诉：不适1天 姓名：测某 住院号：12345678',{sex:'男',age:'70',chief:'不适1天'});
sample('家族史：母亲患高血压。\n既往史：否认糖尿病史。',{diabetes:'否认'});
sample('出院诊断：糖尿病。',{discharge_dx:'糖尿病'});
sample('糖尿病前期，暂无确诊。',{});
sample('既往：高血压史不详，否认吸烟史及饮酒史。',{hypertension:'不详',smoking:'否认',drinking:'否认'});
sample('辅助检查：检验结果：白细胞计数 3.5，血小板 180。',{});
sample('高血压、糖尿病家族史。',{});
sample('个人史：否认烟酒史。',{smoking:'否认',drinking:'否认'});
sample('患者，女性，７８岁，已戒烟，戒酒3年。',{sex:'女',age:'78',smoking:'已戒',drinking:'已戒'});
sample('既往史：否认高血压，冠心病。',{hypertension:'否认',cad:'否认'});
for(const s of [null,undefined,'','\n','未知','    ','无明显异常','个人史：未问','高血压未提及。'])sample(s,{});
rows=sample('NIHSS 4分，NIHSS 7分。',{nihss:'4 ｜ 7'});assert.ok(rows[0].note);
rows=sample('既往有高血压史。否认高血压史。',{hypertension:'有 ｜ 否认'});assert.ok(rows[0].note);
console.log('NDNotes OK:',count,'synthetic scenarios');
