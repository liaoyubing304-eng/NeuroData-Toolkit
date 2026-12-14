// NeuroData — order transcription only. No therapeutic recommendations or inferred doses.
// Columns 0..9: category, original time, order, presentation, dose, route, frequency,
// user's blank note, source line (including tabs), review messages.
using System;
using System.Collections.Generic;
using System.Text;
using System.Text.RegularExpressions;

public static class OrderParser {
    private const int Unknown=-1, Category=0, Time=1, Content=2, Spec=3, Dose=4, Route=5, Freq=6, Unit=10, Extra=11;
    private static readonly Dictionary<string,int> Fields = MakeFields();
    private static string Key(string s) {
        return Regex.Replace((s??"").Replace("\uFEFF","").Trim(), @"[\s:：、_()（）【】\[\]/／\\-]+","").ToLowerInvariant();
    }
    private static void Aliases(Dictionary<string,int> f, int id, string csv) {
        foreach (string x in csv.Split('|')) f[Key(x)]=id;
    }
    private static Dictionary<string,int> MakeFields() {
        var d = new Dictionary<string,int>();
        Aliases(d,Category,"类别|类型|医嘱类别|医嘱类型|医嘱性质|医嘱属性|长临嘱|长临|长临标志|长临类型|长期临时|长期或临时|临时长期|category|type");
        Aliases(d,Time,"开始日期时间|开始日期|开始时间|医嘱日期|医嘱时间|开嘱时间|起始时间|起始日期|下达时间|下嘱时间|开单时间|开立时间|开立日期|执行时间|日期|时间|日期时间|起始日期时间|医嘱开始时间|医嘱开立时间|开医嘱时间|开立医嘱时间|date|datetime|time");
        Aliases(d,Content,"医嘱|医嘱内容|医嘱项目|医嘱名称|药品通用名|药品商品名|医嘱文本|医嘱项目名称|项目名称|项目|药品|药品名称|药物名称|药名|名称|药品名|处置项目|处方内容|治疗项目|药品项目|医嘱明细|order|content|name");
        Aliases(d,Spec,"规格|药品规格|药物规格|包装规格|制剂规格|spec|strength");
        Aliases(d,Dose,"单次剂量|每次剂量|剂量|单次用量|用量|一次用量|每次用量|一次剂量|每次量|单剂量|单次量|一次量|剂量次|给药剂量|dose");
        Aliases(d,Route,"途径|用法|用药途径|给药途径|给药方法|给药方式|用药方式|用药方法|使用方法|用药用法|执行方式|route");
        Aliases(d,Freq,"频次|次数|频率|给药频次|用药频次|执行频次|执行频率|医嘱频次|给药频率|用药频率|用药次数|用法频次|频次名称|frequency|freq");
        Aliases(d,Unit,"剂量单位|给药单位|用量单位|单位|单次剂量单位|单次用量单位|每次剂量单位|doseunit");
        Aliases(d,Extra,"序号|行号|组号|组别|状态|医嘱状态|医生|医师|护士|开嘱医生|开嘱医师|开立医生|开立医师|执行护士|停止时间|停止日期|结束时间|停嘱时间|停嘱医生|总量|数量|备注|说明|嘱托|医嘱备注|生产厂家|单价|药品编码|天数|科室|编码|用药天数|项目编码|发药数量");
        return d;
    }
    private static int Field(string s) {
        int n;
        return Fields.TryGetValue(Key(s),out n)? n: Unknown;
    }
    private static string Flexible(string word) {
        var b = new StringBuilder();
        for (int i=0;i<word.Length;i++) {
            if(i>0)b.Append(@"[ \u3000]*");
            b.Append(Regex.Escape(word[i].ToString()));
        }
        return b.ToString();
    }
    private static string Choices(string csv) {
        var words=new List<string>();
        foreach(string term in csv.Split('|')) words.Add(Flexible(term));
        return "(?:"+String.Join("|",words.ToArray())+")";
    }
    private static readonly Regex HeaderWords = MakeHeaderWords();
    private static Regex MakeHeaderWords() {
        var terms = new List<string>(Fields.Keys);
        terms.Sort(delegate(string a,string b){return b.Length.CompareTo(a.Length);});
        return new Regex(Choices(String.Join("|",terms.ToArray())),RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
    }
    private static readonly Regex Broad = new Regex(@"[ \u3000\u00a0]{2,}");
    private static readonly Regex Spaces = new Regex(@"[ \u3000\u00a0]+");
    private static bool LooksHeader(int[] ids) {
        int count=0;
        bool name=false;
        foreach (int id in ids) {
            if(id==Content)name=true;
            if(id>=0 && id<=Freq)count++;
        }
        return name&&count>=2;
    }
    private static int[] Map(string[] names) {
        var ids = new int[names.Length];
        for(int i=0;i<ids.Length;i++)ids[i]=Field(names[i]);
        return ids;
    }
    private static int[] Header(string line) {
        bool tabs=line.IndexOf('\t')>=0;
        string[] cells=tabs?line.Split('\t'):Broad.Split(line.Trim());
        var ids=Map(cells);
        if(LooksHeader(ids))return ids;
        if(tabs||line.Length>400)return null;
        ids=Map(Spaces.Split(line.Trim()));
        if(LooksHeader(ids)&&Array.IndexOf(ids,Unknown)<0)return ids;
        var list=new List<int>();
        int pos=0;
        foreach(Match m in HeaderWords.Matches(line)) {
            if(Key(line.Substring(pos,m.Index-pos)).Length>0)return null;
            list.Add(Field(m.Value));
            pos=m.Index+m.Length;
        }
        if(Key(line.Substring(pos)).Length>0)return null;
        ids=list.ToArray();
        return LooksHeader(ids)? ids:null;
    }
    private const string Space=@"[ \u3000\u00a0]*";
    private const string Left=@"(?<![^\s,，;；:：|、\[\]【】])";
    private const string Right=@"(?=$|[\s,，;；|、\[\]【】])";
    private const string Clock=@"[0-9０-９]{1,2}\s*[:：]\s*[0-9０-９]{2}(?:\s*[:：]\s*[0-9０-９]{2})?";
    private const string Date=@"(?:[0-9０-９]{4}\s*[-./年]\s*)?[0-9０-９]{1,2}\s*[-./月]\s*[0-9０-９]{1,2}\s*日?";
    private const string Number=@"(?:\d+(?:[.．]\d+)?|[.．]\d+)";
    private const string Units=@"(?:mmol|mEq|IU|[μµu]g|[μµu]l|mg|ml|kg|mcg|mL|万单位|单位|微克|毫克|毫升|克|片|粒|袋|包|支|瓶|丸|滴|揿|喷|枚|贴|管|个|颗|盒|[gLuU])";
    private const string Amount=Number+Space+Units;
    private const string SpecPack=Amount+@"\s*(?:[×xX*＊]\s*\d+\s*"+Units+@"|[/／]\s*(?:片|粒|袋|盒|瓶|支|包|管|丸))";
    private static readonly string Routes=Choices("静脉滴注|静脉输注|静脉注射|静脉推注|静脉泵入|肌肉注射|肌内注射|皮下注射|皮内注射|舌下含服|雾化吸入|口服|静滴|静推|静注|肌注|皮下|鼻饲|雾化|外用|含服|吸入|滴眼|ivgtt|ivdrip|iv|po|sc|im|ih|ip")+@"|p\.o\.?|i\.v\.(?:gtt\.?)?";
    private static readonly string Frequencies=Choices("qod|qid|qhs|qd|qn|qm|qam|qpm|qw|bid|tid|biw|tiw|prn|stat|sos|once|st|hs|必要时|即刻|睡前")
        +@"|q\s*\d{1,2}\s*(?:min|h|d|w)|(?:q\.d|b\.i\.d|t\.i\.d|q\.i\.d)\.?|(?:每\s*[日天周晚晨]|一\s*[日天]|隔\s*日|每\s*(?:隔\s*)?\d+\s*(?:小\s*时|天|日|周))\s*[一二两三四五六七八九十\d]+\s*次|[一二两三四五六七八九十\d]+\s*次\s*[/／]\s*[日天周]|每\s*(?:隔\s*)?\d+\s*小\s*时|"+Choices("每晚|每晨|每日|隔日|每周");
    private static Regex R(string pat) {
        return new Regex(pat,RegexOptions.IgnoreCase|RegexOptions.CultureInvariant,TimeSpan.FromMilliseconds(250));
    }
    private static readonly Regex RxCategory=R(@"^\s*[\[【(（]?\s*(?:医嘱类别\s*[:：]?\s*)?(?<v>长\s*期|临\s*时)\s*(?:医\s*嘱)?\s*[\]】）)]?(?=$|[\s:：,，|])[\s:：,，|]*");
    private static readonly Regex RxTime=R(Left+@"(?:(?:开始时间|开立时间|时间)\s*[:：]\s*)?(?<v>(?:(?:"+Date+@")\s*"+Clock+@"|(?:\d{4}[-./年]\d{1,2}[-./月]\d{1,2}日?)|"+Clock+"))"+Right);
    private static readonly Regex RxSpec=R(Left+@"(?:(?:药品)?规\s*格\s*[:：=]?\s*(?<v>"+SpecPack+"|"+Amount+@")|(?<v>"+SpecPack+"))"+Right);
    private static readonly Regex RxDose=R(Left+@"(?:(?:(?:单\s*次|每\s*次|一\s*次)\s*(?:剂\s*量|用\s*量)?|(?:给药)?剂\s*量)\s*[:：=]?\s*(?<v>"+Amount+@")(?:\s*[/／]\s*次)?|(?<v>"+Amount+@")\s*[/／]\s*次)"+Right);
    private static readonly Regex RxRoute=R(Left+@"(?:(?:给药途径|途径|用法)\s*[:：=]?\s*)?(?<v>"+Routes+")"+Right);
    private static readonly Regex RxFreq=R(Left+@"(?:(?:频次|频率)\s*[:：=]?\s*)?(?<v>"+Frequencies+")"+Right);
    private static readonly Regex RxNum=R(@"^"+Number+"$");
    private static readonly Regex RxAmount=R(@"^"+Amount+"$");
    private static readonly Regex RxUnit=R(@"^"+Units+"$");
    private static string ClassName(string text) {
        string k=Key(text);
        if(k=="长期"||k=="长期医嘱"||k=="长嘱"||k=="长")return "长期";
        if(k=="临时"||k=="临时医嘱"||k=="临嘱"||k=="临")return "临时";
        return "";
    }
    private static void Warn(string[] row,string msg) {
        if(row[9].IndexOf(msg,StringComparison.Ordinal)<0) row[9]+=(row[9].Length==0?"":"；")+msg;
    }

    private static string[] TrySplit(string raw,int[] ids,out bool spaces) {
        spaces=raw.IndexOf('\t')<0;
        if(!spaces)return raw.Split('\t');
        string text=raw.Trim();
        string[] cells=Broad.Split(text);
        if(cells.Length==ids.Length)return cells;
        cells=Spaces.Split(text);
        // A date and clock may be a single field even if separated with a normal space.
        if(cells.Length>ids.Length) {
            var list=new List<string>(cells);
            for(int i=0;i<ids.Length&&i+1<list.Count&&list.Count>ids.Length;i++) {
                if((ids[i]==Time || ids[i]==Extra) && (i+1==ids.Length||ids[i+1]!=Time) && Regex.IsMatch(list[i],"^"+Date+"$")&&Regex.IsMatch(list[i+1],"^"+Clock+"$")) {
                    list[i]+=" "+list[i+1];list.RemoveAt(i+1);
                } else if((ids[i]==Spec||ids[i]==Dose)&&(i+1==ids.Length||ids[i+1]!=Unit)&&RxNum.IsMatch(list[i])&&RxUnit.IsMatch(list[i+1])) {
                    list[i]+=" "+list[i+1];list.RemoveAt(i+1);
                }
            }
            cells=list.ToArray();
        }
        return cells;
    }
    private static bool ReadTable(string raw,int[] ids,string[] row) {
        if(ids==null||ids.Length==0)return false;
        bool spaces;
        string[] cells=TrySplit(raw,ids,out spaces);
        if(cells.Length!=ids.Length) {Warn(row,"列数不一致，未套用表头");return false;}
        var temp=new string[7];
        string unit="";
        bool extra=false;
        for(int i=0;i<ids.Length;i++) {
            int k=ids[i];
            string val=cells[i].Trim();
            if(val.Length==0)continue;
            if(k==Unknown||k==Extra){extra=true;continue;}
            if(k==Unit){
                if(i>0&&ids[i-1]==Dose)unit=val;
                else extra=true;
                continue;
            }
            if(k==Category){
                string type=ClassName(val);
                if(type==""){Warn(row,"原类别不是明确的长期或临时");extra=true;continue;}
                val=type;
            }
            if(!String.IsNullOrEmpty(temp[k])) {
                if(k==Time&&Regex.IsMatch(temp[k],"^"+Date+"$")&&Regex.IsMatch(val,"^"+Clock+"$"))
                    temp[k]+=" "+val;
                else {Warn(row,"同类列重复，请核对原文");extra=true;}
            }else temp[k]=val;
        }
        if(String.IsNullOrWhiteSpace(temp[Content])) {Warn(row,"未定位内容列");return false;}
        if(!String.IsNullOrEmpty(temp[Dose])&&RxAmount.IsMatch(temp[Dose])) {
            if(unit!=""&&!temp[Dose].EndsWith(unit,StringComparison.OrdinalIgnoreCase))Warn(row,"单位列另有记录");
        }else if(unit!=""&&temp[Dose]!=null&&RxNum.IsMatch(temp[Dose])&&RxUnit.IsMatch(unit)) temp[Dose]+=" "+unit;
        else if(unit!="")Warn(row,"单位列未合并，请查原文");
        if(spaces) {
            if((temp[Route]!=null&&(RxAmount.IsMatch(temp[Route])||RxFreq.IsMatch(temp[Route])))||
              (temp[Dose]!=null&&(RxRoute.IsMatch(temp[Dose])||RxFreq.IsMatch(temp[Dose])))||
              (temp[Freq]!=null&&(RxAmount.IsMatch(temp[Freq])||RxRoute.IsMatch(temp[Freq])))) {
                Warn(row,"空格列疑似错位，未套用表头");return false;
            }
            Warn(row,"按空格分列，请复核列对应");
        }
        if(extra)Warn(row,"未映射的信息保留于原文");
        for(int i=0;i<7;i++)row[i]=temp[i]??"";
        return true;
    }
    private static string Extract(string s,Regex re,int k,string[] row) {
        Match first=re.Match(s);
        if(!first.Success)return s;
        if(first.NextMatch().Success){Warn(row,"同一行有多项候选，请拆分核对");return s;}
        row[k]=first.Groups["v"].Value.Trim();
        if(k==Category)row[k]=ClassName(row[k]);
        return s.Remove(first.Index,first.Length).Insert(first.Index," ");
    }
    private static void ReadFree(string raw,string[] row) {
        string s=raw.Trim().Replace('\t',' ');
        if(s.Length>5000) {row[Content]=raw.Trim();Warn(row,"长行保留原文");return;}
        try {
            s=Extract(s,RxCategory,Category,row);
            s=Extract(s,RxTime,Time,row);
            if(row[Category]=="")s=Extract(s.Trim(),RxCategory,Category,row);
            s=Extract(s,RxSpec,Spec,row);
            s=Extract(s,RxDose,Dose,row);
            s=Extract(s,RxRoute,Route,row);
            s=Extract(s,RxFreq,Freq,row);
            string body=Spaces.Replace(s," ").Trim(' ',',','，',';','；','|','、');
            bool identified=false;
            for(int i=0;i<7;i++)if(i!=Content&&row[i]!="")identified=true;
            row[Content]=(identified&&body.Length>0)?body:raw.Trim();
            Warn(row,identified?"无可靠分列，仅提取明确片段":"未识别字段，保留原文");
        }catch(RegexMatchTimeoutException){
            for(int i=0;i<=6;i++)row[i]="";
            row[Content]=raw.Trim();
            Warn(row,"已保留原行，请手工核对");
        }
    }
    public static List<string[]> Parse(string text) {return Parse(text,null);}
    public static List<string[]> Parse(string text,string[] columns) {
        var result=new List<string[]>();
        if(String.IsNullOrWhiteSpace(text))return result;
        string[] lines=text.Replace("\r\n","\n").Replace('\r','\n').Split('\n');
        int[] supplied=(columns==null||columns.Length==0)?null:Map(columns);
        int[] ids=supplied;
        string group="";
        foreach(string raw in lines) {
            if(String.IsNullOrWhiteSpace(raw))continue;
            string line=raw.TrimStart('\uFEFF');
            string heading=ClassName(line);
            if(heading!=""&&Key(line).Length>=2){group=heading;ids=supplied;continue;}
            int[] header=Header(line);
            if(header!=null){ids=supplied??header;continue;}
            string[] row=new string[10];
            for(int i=0;i<10;i++)row[i]="";
            row[8]=raw;
            if(!ReadTable(line,ids,row))ReadFree(line,row);
            if(row[Category]==""&&group!=""){row[Category]=group;Warn(row,"类别来自分组标题");}
            if(row[Category]!=""&&group!=""&&row[Category]!=group)Warn(row,"类别与上方分组不同");
            result.Add(row);
        }
        return result;
    }
}

