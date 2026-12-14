// Synthetic transcription tests. Rows and names have no clinical meaning.
using System;
using System.Collections.Generic;
public class TestOrders {
 static int count=0;
 static void Check(bool condition,string msg) {
    if(!condition)throw new Exception(msg);count++;
 }
 static string[] Row(string s,params string[] fields) {return RowWith(s,null,fields);}
 static string[] RowWith(string s,string[] names,params string[] fields) {
    var rows=OrderParser.Parse(s,names);
    Check(rows.Count==1,s+" count "+rows.Count);
    string[] r=rows[0];
    Check(r.Length==10&&r[7]==""&&r[8]==s.Substring(s.LastIndexOf('\n')+1),s+" ["+String.Join("|",r)+"]");
    for(int i=0;i<fields.Length;i++)if(fields[i]!=null)Check(r[i]==fields[i],s+"\nexpected "+i+" => "+fields[i]+" ; returned "+String.Join("|",r));
    return r;
 }
 public static void Main(){
    Check(OrderParser.Parse(null).Count==0,"null");
    Check(OrderParser.Parse(" \t\r\n \n\t\r").Count==0,"blank");
    string title="起始时间\t医嘱名称\t规格\t剂量\t单位\t给药途径\t频率\t停止时间";
    Row(title+"\r\n2026-01-02 09:41\t甲药片\t25mg*10片\t50\tmg\t口服\tqd\t2026-01-10 10:09",
      "","2026-01-02 09:41","甲药片","25mg*10片","50 mg","口服","qd");
    Row(title+"\n2026-02-03 21:03\t乙检测\t\t\t\t\t\t",
       "","2026-02-03 21:03","乙检测","","","","");
    Row(title+"\n2026-02-03 21:03\t丙药\t10mg\t5mg\tmg\t口服\tbid\t",
       "","2026-02-03 21:03","丙药","10mg","5mg","口服","bid");
    Row("临时医嘱\n2026-12-12 08:09 丙药 25mg 每次0.5片 静滴 QD","临时","2026-12-12 08:09","丙药 25mg","","0.5片","静滴","QD");
    Row("长期医嘱\n类别 时间 医嘱内容 规格 每次剂量 用法 频次\n长期 2026-11-09 08:00 甲药片 0.1g 0.2g 口服 bid",
       "长期","2026-11-09 08:00","甲药片","0.1g","0.2g","口服","bid");
    Row("临时 2026-03-01 08:31  乙药 规格：0.2 g 每次 1片 口服 QD","临时","2026-03-01 08:31","乙药","0.2 g","1片","口服","QD");
    Row("甲药 25mg*10片 口服 1片/次 每日2次","","","甲药","25mg*10片","1片","口服","每日2次");
    Row("甲药 25mg×10片 口服 1片/次 每日 2 次","","","甲药","25mg×10片","1片","口服","每日 2 次");
    Row("2026/04/10 13:56 临时 甲药片 1片 口服 BID","临时","2026/04/10 13:56","甲药片 1片","","","口服","BID");
    Row("2026年 2 月 8 日  08 : 09  药品  25 mg  口 服  b i d","","2026年 2 月 8 日  08 : 09","药品 25 mg","","","口 服","b i d");
    Row("起 始 时 间   医 嘱 名 称   规 格  剂 量   单 位   给 药 途 径  频 率   停 止 时 间\n2026-02-01 23:00   甲药   25 mg   10  mg   口 服   每日 1 次   2026-03-02 10:00",
        "","2026-02-01 23:00","甲药","25 mg","10 mg","口 服","每日 1 次");
    Row("医嘱类别\t日期\t时间\t名称\t剂量\t途径\t频次\n临时\t2026-01-02\t08:49\t甲药\t2包\t鼻饲\tst",
       "临时","2026-01-02 08:49","甲药","","2包","鼻饲","st");
    Row("类别\t时间\t医嘱内容\t规格\t单次剂量\t途径\t频次\t备注\t原文行\t核对提示\n长期\t08:00\t甲药\t5mg\t1片\t口服\tbid\t原备注\t甲\t乙",
      "长期","08:00","甲药","5mg","1片","口服","bid","");
    Row("  某项护理  ","","","某项护理");
    Row("乙口服液 20mL/瓶","","","乙口服液","20mL/瓶","","","");
    Row("医嘱内容\t给药频率\t给药途径\n乙口服液\tq8h\tpo","","","乙口服液","","","po","q8h");
    Row("临时医嘱 甲 5 mg q8h IV","临时","","甲 5 mg","","","IV","q8h");
    Row("甲口服液 5 mg","","","甲口服液 5 mg","","","","");
    Row("丁注射液 3ml 20mg 5% 0.2g","","","丁注射液 3ml 20mg 5% 0.2g","","","","");
    Row("甲 1片/次 2片/次 bid qd 口服 静滴","","",null,"","","","");
    Row("甲 口服液 每次1片 规格 20mg q12h","","","甲 口服液","20mg","1片","","q12h");
    Row("【长期医嘱】\n甲药 2mg/片 BID","长期","","甲药","2mg/片","","","BID");
    RowWith("甲药\t10mg\t口服\tbid",new[]{"药名","规格","途径","频次"},"","","甲药","10mg","","口服","bid");
    RowWith("乙护理\t测量记录\t08:05",new[]{"医嘱","", "时间"},"","08:05","乙护理");
    string[] mismatch=Row(title+"\n逐行保留\t另有备注","","","逐行保留\t另有备注");
    Check(mismatch[9].Length>0,"shape mismatch unreported");
    List<string[]> many=OrderParser.Parse("长期医嘱\r甲药\r\n乙药\n临时医嘱\n护理项目\n甲药\n\n");
    Check(many.Count==4&&many[0][0]=="长期"&&many[2][0]=="临时"&&many[3][2]=="甲药","group retention");
    Row("起始时间 医嘱名称 规格 剂量 单位 给药途径 频率 停止时间\n2026-02-01 23:00 乙药 25mg 10 mg 口服 每日1次 2026-03-02 10:00",
        "","2026-02-01 23:00","乙药","25mg","10 mg","口服","每日1次");
    Row("  临时医嘱\t\t\n某项检查","临时","","某项检查");
    Console.WriteLine("OrderParser synthetic checks passed: "+count);
 }
}
