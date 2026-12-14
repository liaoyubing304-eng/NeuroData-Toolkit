using System;
using System.Drawing;
using System.IO;
using System.Text;
using System.Collections.Generic;
using System.Windows.Forms;
using System.Linq;
using System.Text.RegularExpressions;
public class StudyApp : Form {
 static readonly Color Navy=Color.FromArgb(18,53,72), Green=Color.FromArgb(0,113,101), Soft=Color.FromArgb(229,244,241), Pale=Color.FromArgb(243,247,249), Ink=Color.FromArgb(33,63,78);
 static readonly Font F=new Font("Microsoft YaHei UI",10f), Bold=new Font("Microsoft YaHei UI",10f,FontStyle.Bold);
 static readonly string[] Kinds={"case","disease","drug"}, Labels={"病例","疾病","药物"};
 public static readonly string[] Columns={"类别","时间","医嘱内容","规格","单次剂量","途径","频次","备注"};
 static readonly string[][] Sections={
 new[]{"病史与查体|年龄段与性别|主诉|现病史与症状演变|既往史、用药史、过敏史|阳性体征|关键阴性体征",
 "诊断与检查|定位及依据|定性及依据|入院诊断|鉴别诊断与区分要点|检验结果及临床意义|影像与电生理|出院或当前诊断",
 "病程与复盘|治疗目的与医嘱调整|护理、监测与不良反应|病程及治疗效果（相对时间）|出院状态、预后与随访|我的判断与上级意见|下次要补查的问题"},
 new[]{"疾病概览|英文名或缩写|分类与分型|最近复习与掌握程度|一句话概括|病因及发病机制|相关解剖与生理",
 "症状与诊断|好发人群、危险因素|起病方式与病程|典型症状与体征|不典型表现与危险信号|定位定性依据|诊断标准与严重程度|鉴别诊断",
 "检查与治疗|必要检查及意义|选做检验、影像与电生理|急性期与病因治疗原则|对症治疗与并发症预防|药物选择、适用条件与禁忌|护理、饮食、活动与康复|疗效与安全性监测",
 "预后与学习|自然病程及预后因素|复发风险与随访|上级医师经验|易错点与科研问题|参考指南、版本与出处"},
 new[]{"药物概览|通用名与英文名|药物类别|靶点及作用机制|适应证、治疗目的|用法用量、途径及疗程依据",
 "用药安全|禁忌证与特殊人群|药物相互作用|常见与严重不良反应|疗效与安全性监测|重新评估及替代方案|说明书、指南与核对日期"}};
 List<StudyCard> cards=new List<StudyCard>();StudyCard now;
 List<StudyCard> view=new List<StudyCard>();ListBox list=new ListBox();
 ComboBox kind=new ComboBox();TextBox search=new TextBox(),title=new TextBox();Label msg=Lab("",260), total=Lab("",190);
 TabControl tabs=new TabControl();DataGridView grid;TextBox evidence,note;Label stats;
 bool syncing,dirty,building,showNote;string path="",password="";int orderIndex=-1;DateTime last;
 static string Of(StudyCard c,string k){string v;return c.Fields.TryGetValue(k,out v)?v??"":"";}
 static string TypeOf(StudyCard c){return Labels[Array.IndexOf(Kinds,c.Kind)];}
 static string Display(StudyCard c){return TypeOf(c)+"   "+c.Title;}
 static Label Lab(string s,int width=165,bool bold=false){return new Label{Text=s,Width=width,Height=34,AutoEllipsis=true,TextAlign=ContentAlignment.MiddleLeft,ForeColor=Ink,Font=bold?Bold:F,Margin=new Padding(3,1,3,1)};}
 static Button Btn(string s,Action call,int width=106,bool primary=false){
  var b=new Button{Text=s,Font=F,FlatStyle=FlatStyle.Flat,Height=34,Width=width,BackColor=primary?Green:Color.White,ForeColor=primary?Color.White:Green,Margin=new Padding(3,1,3,1),Cursor=Cursors.Hand};
  b.FlatAppearance.BorderColor=primary?Green:Color.FromArgb(200,219,219);
  b.Click+=delegate{try{call();}catch(Exception e){MessageBox.Show(e.Message,"操作未完成");}};return b;
 }
 static FlowLayoutPanel Bar(int h,params Control[] cs){var bar=new FlowLayoutPanel{Dock=DockStyle.Top,Height=h,Padding=new Padding(5,(h-36)/2,0,0),WrapContents=false,BackColor=Color.White};bar.Controls.AddRange(cs);return bar;}
 static Form Popup(string t,int w,int h){return new Form{Text=t,ClientSize=new Size(w,h),MinimumSize=new Size(w+10,h+32),Font=F,BackColor=Color.White,StartPosition=FormStartPosition.CenterParent,MinimizeBox=false,ShowInTaskbar=false,AutoScaleMode=AutoScaleMode.None};}
 static TextBox Box(bool multi=true){return new TextBox{Multiline=multi,BorderStyle=BorderStyle.FixedSingle,BackColor=Color.FromArgb(251,253,254),Font=F,ScrollBars=multi?ScrollBars.Vertical:ScrollBars.None,MaxLength=100000};}
 static void Wipe(Control c){while(c.Controls.Count>0)c.Controls[0].Dispose();}
 static bool Suspicious(string s){return Regex.IsMatch(s,@"(?:姓名|住院号|病案号|身份证|家庭住址|手机号|床号|门诊号|联系电话|出生日期)\s*[:：]?\s*[^：:\s*×_]|(?<!\d)(?:1[3-9]\d{9}|\d{17}[\dxX])(?!\d)");}
 void Changed(){if(syncing||building)return;dirty=true;State();}
 void State(){msg.Text=(dirty?"● 有未保存修改":"已就绪")+"   /   "+cards.Count+" 张卡片";Text="NeuroCards    "+(path==""?"新学习库":Path.GetFileName(path))+(dirty?"  *":"");}
 public StudyApp(){
  Font=F;AutoScaleMode=AutoScaleMode.None;MinimumSize=new Size(990,680);ClientSize=new Size(1260,790);StartPosition=FormStartPosition.CenterScreen;
  var area=Screen.PrimaryScreen.WorkingArea;Size=new Size(Math.Min(area.Width,Width),Math.Min(area.Height,Height));
  KeyPreview=true;BackColor=Pale;ForeColor=Ink;
  var logo=Lab("NeuroCards    临床学习卡",274,true);logo.ForeColor=Color.White;logo.Font=new Font(F.FontFamily,13f,FontStyle.Bold);
  msg.ForeColor=Color.FromArgb(160,229,215);
  var bar=Bar(60,logo,Btn("打开学习库",Open,115),Btn("加密保存",()=>Save(false),108,true),Btn("另存为",()=>Save(true),90),Btn("帮助",Help,72),msg);bar.BackColor=Navy;
  var left=new Panel{Width=218,Dock=DockStyle.Left,Padding=new Padding(10,8,10,10),BackColor=Color.White};
  kind.DropDownStyle=ComboBoxStyle.DropDownList;kind.Items.AddRange(new object[]{"全部卡片","病例","疾病","药物"});kind.SelectedIndex=0;
  search.Width=182;kind.Width=182;
  var head=new FlowLayoutPanel{Dock=DockStyle.Top,Height=194,FlowDirection=FlowDirection.TopDown,WrapContents=false};
  head.Controls.AddRange(new Control[]{Lab("查找卡片",180,true),kind,Lab("按标题搜索",180),search,Btn("＋  新建卡片",AddCard,182,true)});
  list.Dock=DockStyle.Fill;list.BorderStyle=BorderStyle.None;list.DrawMode=DrawMode.OwnerDrawFixed;list.ItemHeight=36;list.IntegralHeight=false;
  list.DrawItem+=delegate(object sender,DrawItemEventArgs e){
   if(e.Index<0||e.Index>=view.Count)return;bool sel=(e.State&DrawItemState.Selected)!=0;
   using(var b=new SolidBrush(sel?Soft:Color.White))e.Graphics.FillRectangle(b,e.Bounds);
   Rectangle rect=e.Bounds;rect.Inflate(-6,0);TextRenderer.DrawText(e.Graphics,Display(view[e.Index]),sel?Bold:F,rect,sel?Green:Ink,TextFormatFlags.VerticalCenter|TextFormatFlags.EndEllipsis|TextFormatFlags.SingleLine|TextFormatFlags.NoPrefix);
  };
  total.Dock=DockStyle.Bottom;left.Controls.Add(list);left.Controls.Add(total);left.Controls.Add(head);
  var pane=new Panel{Dock=DockStyle.Fill,Padding=new Padding(14,6,14,10)};
  title.Width=285;title.Font=new Font(F.FontFamily,12f,FontStyle.Bold);title.Margin=new Padding(2,3,8,0);
  var actions=Bar(50,Lab("卡片标题",83,true),title,Btn("关联卡片",Links,105),Btn("删除",Delete,68),Btn("病例医嘱",ShowOrders,104));actions.BackColor=Pale;
  var info=Lab("  仅限获准的去标识学习资料。病例请用学习编号。Ctrl+S 保存全库，下次从“打开学习库”继续。",1000);
  info.Dock=DockStyle.Bottom;info.Height=34;
  tabs.Dock=DockStyle.Fill;tabs.Padding=new Point(12,6);
  pane.Controls.Add(tabs);pane.Controls.Add(actions);pane.Controls.Add(info);
  Controls.Add(pane);Controls.Add(left);Controls.Add(bar);
  title.TextChanged+=delegate{if(!building&&now!=null){now.Title=title.Text;list.Invalidate();Changed();}};
  list.SelectedIndexChanged+=delegate{if(!syncing&&list.SelectedIndex>=0&&view[list.SelectedIndex]!=now)SelectCard(view[list.SelectedIndex]);};
  search.TextChanged+=delegate{if(!syncing)RefreshList();};kind.SelectedIndexChanged+=delegate{if(!syncing)RefreshList();};
  FormClosing+=delegate(object s,FormClosingEventArgs e){if(!MayLeave())e.Cancel=true;};
  cards.Add(New("case","CASE-001"));foreach(string d in "脑梗死 TIA 脑出血 蛛网膜下腔出血 脑静脉窦血栓形成 帕金森病 MSA PSP 特发性震颤 药物性帕金森综合征 MS NMOSD MOGAD 自身免疫性脑炎 GBS CIDP 糖尿病周围神经病 贝尔麻痹 重症肌无力 运动神经元病 炎性肌病 偏头痛 紧张型头痛 耳石症 前庭神经炎 癫痫 癫痫持续状态 阿尔茨海默病 病毒性脑炎 细菌性脑膜炎".Split(' '))cards.Add(New("disease",d));
  cards.Add(New("drug","药物卡-001"));SelectCard(cards[0]);State();
 }
 static StudyCard New(string k,string t){return new StudyCard{Kind=k,Id=Guid.NewGuid().ToString("N"),Title=t};}
 void RefreshList(){
  syncing=true;list.BeginUpdate();list.Items.Clear();
  view=cards.Where(c=>(kind.SelectedIndex==0||c.Kind==Kinds[kind.SelectedIndex-1])&&c.Title.IndexOf(search.Text,StringComparison.OrdinalIgnoreCase)>=0).ToList();
  list.Items.AddRange(view.Select(c=>(object)Display(c)).ToArray());list.SelectedIndex=view.IndexOf(now);list.EndUpdate();total.Text="当前列表    "+view.Count+" 张";syncing=false;
 }
 void Jump(StudyCard c){syncing=true;kind.SelectedIndex=0;search.Clear();syncing=false;SelectCard(c);}
 void SelectCard(StudyCard c){
  if(grid!=null&&!grid.IsDisposed)grid.EndEdit();building=true;now=c;title.Text=c.Title;tabs.SuspendLayout();
  grid=null;orderIndex=-1;Wipe(tabs);
  foreach(var section in Sections[Array.IndexOf(Kinds,c.Kind)]){
   var fs=section.Split('|');var tab=new TabPage(fs[0]){BackColor=Color.White,Padding=new Padding(10)};
   var table=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=2,RowCount=fs.Length-1,AutoScroll=true,BackColor=Color.White};
   table.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,195));table.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
   for(int i=1;i<fs.Length;i++){
    string field=fs[i];table.RowStyles.Add(new RowStyle(SizeType.Percent,100f/(fs.Length-1)));
    var label=Lab(field,185,true);label.Dock=DockStyle.Fill;label.ForeColor=Green;
    var box=Box();box.Margin=new Padding(3,6,6,6);box.Dock=DockStyle.Fill;box.Text=Of(c,field);
    box.TextChanged+=delegate{if(!building){c.Fields[field]=box.Text;Changed();}};
    table.Controls.Add(label,0,i-1);table.Controls.Add(box,1,i-1);
   }tab.Controls.Add(table);tabs.TabPages.Add(tab);
  }
  if(c.Kind=="case")BuildOrders();
  var link=new TabPage("关联卡片"){BackColor=Color.White};tabs.TabPages.Add(link);FillLinks();
  tabs.ResumeLayout();building=false;RefreshList();
 }
 void AddCard(){
  using(var f=Popup("新建学习卡",410,190)){
   var type=new ComboBox{DropDownStyle=ComboBoxStyle.DropDownList,Width=188};type.Items.AddRange(Labels);type.SelectedIndex=0;
   var box=Box(false);box.Width=265;int n=1;while(cards.Any(c=>c.Title=="CASE-"+n.ToString("000")))n++;box.Text="CASE-"+n.ToString("000");
   type.SelectedIndexChanged+=delegate{box.Text=type.SelectedIndex==0?"CASE-"+n.ToString("000"):"";};
   var ok=Btn("创建",()=>{if(box.Text.Trim()==""||cards.Any(c=>c.Kind==Kinds[type.SelectedIndex]&&c.Title.Trim()==box.Text.Trim())||Suspicious(box.Text))throw new Exception("请填未使用的标题，不得包含身份标识。");f.DialogResult=DialogResult.OK;},120,true);
   f.Controls.Add(Bar(60,ok));f.Controls.Add(Bar(60,Lab("卡片标题",100),box));f.Controls.Add(Bar(60,Lab("卡片类型",100),type));f.AcceptButton=ok;
   if(f.ShowDialog(this)==DialogResult.OK){var c=New(Kinds[type.SelectedIndex],box.Text.Trim());cards.Insert(0,c);Jump(c);Changed();}
  }
 }
 void Delete(){
  if(cards.Count==1){MessageBox.Show("至少保留一张卡片。");return;}
  if(MessageBox.Show(this,"删除该卡片、关联关系及其医嘱？","删除卡片",MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
  foreach(var c in cards)c.Fields.Remove("@"+now.Id);cards.Remove(now);Jump(cards[0]);Changed();
 }
 void FillLinks(){
  var t=tabs.TabPages[tabs.TabCount-1];Wipe(t);
  var links=cards.Where(c=>now.Fields.ContainsKey("@"+c.Id)).ToList();
  var lb=new ListBox{Dock=DockStyle.Fill,Font=Bold,BorderStyle=BorderStyle.None,BackColor=Pale,IntegralHeight=false};
  lb.Items.AddRange(links.Select(c=>Display(c)).ToArray());
  Action open=()=>{if(lb.SelectedIndex>=0)Jump(links[lb.SelectedIndex]);};
  lb.DoubleClick+=delegate{open();};t.Controls.Add(lb);t.Controls.Add(Bar(56,Btn("编辑关联",Links,110,true),Btn("打开所选卡片",open,130),Lab("关联双向生效，同一病种可关联多例患者。",405)));
 }
 void Links(){
  using(var f=Popup("选择关联卡片",490,515)){
   var a=cards.Where(c=>c!=now).ToArray();var lb=new CheckedListBox{Dock=DockStyle.Fill,CheckOnClick=true,IntegralHeight=false,BorderStyle=BorderStyle.None,BackColor=Pale};
   foreach(var c in a)lb.Items.Add(Display(c),now.Fields.ContainsKey("@"+c.Id));
   f.Controls.Add(lb);f.Controls.Add(Bar(55,Btn("确认关联",()=>f.DialogResult=DialogResult.OK,118,true),Lab("可多选病例、病种和药物。",310)));
   if(f.ShowDialog(this)!=DialogResult.OK)return;
   for(int i=0;i<a.Length;i++){var other=a[i];if(lb.GetItemChecked(i)){now.Fields["@"+other.Id]="1";other.Fields["@"+now.Id]="1";}else{now.Fields.Remove("@"+other.Id);other.Fields.Remove("@"+now.Id);}}
   FillLinks();tabs.SelectedIndex=tabs.TabCount-1;Changed();
  }
 }
 void ShowOrders(){if(orderIndex>=0)tabs.SelectedIndex=orderIndex;else MessageBox.Show("请在左侧选择或新建病例卡。实际医嘱保存在各自的病例下。");}

 void BuildOrders(){
  orderIndex=tabs.TabCount;var tab=new TabPage("医嘱与备注"){BackColor=Color.White,Padding=new Padding(8)};tabs.TabPages.Add(tab);
  stats=Lab("",280);var buttons=Bar(48,Btn("截图识别",()=>ImportImage(false),106,true),Btn("粘贴文字",()=>ImportText(""),100),Btn("手填一行",Manual,100),Btn("删除此行",DropOrder,100),Btn("复制表格",()=>OrderText(false),100),Btn("另存文字",()=>OrderText(true),100));
  var bar=Bar(42,stats,Lab("Ctrl+V 粘贴截图。核对原图后逐行打勾，未核对的行不导出。",545));
  grid=new DataGridView{Dock=DockStyle.Fill,AllowUserToAddRows=false,AllowUserToDeleteRows=false,AllowUserToResizeRows=true,MultiSelect=false,BackgroundColor=Pale,BorderStyle=BorderStyle.None,RowHeadersVisible=false,GridColor=Color.FromArgb(220,229,232),EditMode=DataGridViewEditMode.EditOnEnter,EnableHeadersVisualStyles=false,ColumnHeadersHeight=37,SelectionMode=DataGridViewSelectionMode.CellSelect,ClipboardCopyMode=DataGridViewClipboardCopyMode.Disable};
  grid.ColumnHeadersDefaultCellStyle=new DataGridViewCellStyle{Font=Bold,ForeColor=Color.White,BackColor=Navy,SelectionBackColor=Navy};grid.RowTemplate.Height=43;
  grid.DefaultCellStyle=new DataGridViewCellStyle{Font=F,ForeColor=Ink,BackColor=Color.White,SelectionBackColor=Soft,SelectionForeColor=Green,WrapMode=DataGridViewTriState.True};
  grid.AlternatingRowsDefaultCellStyle.BackColor=Color.FromArgb(247,250,252);
  grid.Columns.Add(new DataGridViewCheckBoxColumn{HeaderText="核对",Width=55,SortMode=DataGridViewColumnSortMode.NotSortable});
  int[] wide={66,115,194,84,94,79,74,168};
  for(int j=0;j<8;j++){var col=new DataGridViewTextBoxColumn{HeaderText=Columns[j],Width=wide[j],SortMode=DataGridViewColumnSortMode.NotSortable};grid.Columns.Add(col);}
  grid.Columns[3].Frozen=true;grid.AutoSizeRowsMode=DataGridViewAutoSizeRowsMode.DisplayedCellsExceptHeaders;grid.RowTemplate.MinimumHeight=38;
  var bottom=new TableLayoutPanel{Dock=DockStyle.Bottom,Height=156,RowCount=2,ColumnCount=2};
  bottom.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,114));bottom.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
  bottom.RowStyles.Add(new RowStyle(SizeType.Percent,50));bottom.RowStyles.Add(new RowStyle(SizeType.Percent,50));
  evidence=Box();evidence.ReadOnly=true;evidence.BackColor=Pale;note=Box();
  evidence.Dock=note.Dock=DockStyle.Fill;
  bottom.Controls.Add(Lab("原文与提示",107,true),0,0);bottom.Controls.Add(evidence,1,0);bottom.Controls.Add(Lab("当前行备注",107,true),0,1);bottom.Controls.Add(note,1,1);
  tab.Controls.Add(grid);tab.Controls.Add(bottom);tab.Controls.Add(bar);tab.Controls.Add(buttons);
  foreach(var r in now.Orders)GridAdd(r);
  grid.CurrentCellDirtyStateChanged+=delegate{if(!building&&grid!=null&&grid.IsCurrentCellDirty&&grid.CurrentCell is DataGridViewCheckBoxCell)grid.CommitEdit(DataGridViewDataErrorContexts.Commit);};
  grid.SelectionChanged+=delegate{if(!building)ShowRow();};
  grid.CellValueChanged+=delegate(object o,DataGridViewCellEventArgs e){
   if(building||showNote||grid==null||e.RowIndex<0||e.RowIndex>=now.Orders.Count||e.ColumnIndex<0)return;
   var r=now.Orders[e.RowIndex];var row=grid.Rows[e.RowIndex];int k=e.ColumnIndex;
   object val=row.Cells[k].Value;
   if(k==0){
    if(Convert.ToBoolean(val)&&String.IsNullOrWhiteSpace(r[2])){row.Cells[0].Value=false;MessageBox.Show("请先填写医嘱内容。");return;}
    r[10]=Convert.ToBoolean(val)?"1":"0";
   }else{
    r[k-1]=Convert.ToString(val);
    if(k!=8&&r[10]=="1"){r[10]="0";row.Cells[0].Value=false;}
   }
   ShowRow();Changed();
  };
  note.TextChanged+=delegate{if(building||showNote||grid.CurrentRow==null)return;int i=grid.CurrentRow.Index;if(i>=now.Orders.Count)return;showNote=true;now.Orders[i][7]=note.Text;grid.Rows[i].Cells[8].Value=note.Text;showNote=false;Changed();};
  ShowRow();
 }
 void GridAdd(string[] a){grid.Rows.Add(new object[]{a[10]=="1",a[0],a[1],a[2],a[3],a[4],a[5],a[6],a[7]});}
 void ShowRow(){
  if(grid==null||showNote)return;showNote=true;
  stats.Text="医嘱 "+now.Orders.Count+" 条     /     已核对 "+now.Orders.Count(r=>r[10]=="1")+" 条";
  int i=grid.CurrentRow==null?-1:grid.CurrentRow.Index;note.Enabled=i>=0&&i<now.Orders.Count;
  if(note.Enabled){var r=now.Orders[i];evidence.Text=r[8]+(String.IsNullOrEmpty(r[9])?"":"\r\n"+r[9]);note.Text=r[7];}
  else{evidence.Text="先粘贴已去标识的截图或文字，也可手填。选中医嘱后可在下方添加个人备注。";note.Text="";}
  showNote=false;
 }
 void Append(List<string[]> rows){
  if(rows.Count==0)throw new Exception("没有可导入的行。");
  if(now.Orders.Count+rows.Count>3000)throw new Exception("每张病例最多保存 3000 行医嘱。");
  grid.EndEdit();building=true;int start=now.Orders.Count;
  try{foreach(var row in rows){string[] a=row.Concat(new[]{"0"}).ToArray();now.Orders.Add(a);GridAdd(a);}}
  finally{building=false;}
  grid.CurrentCell=grid.Rows[start].Cells[3];ShowRow();Changed();
 }
 void Manual(){var r=Enumerable.Repeat("",10).ToArray();r[9]="手动记录";Append(new List<string[]>{r});}
 void DropOrder(){
  if(grid.CurrentRow==null)return;
  grid.EndEdit();int i=grid.CurrentRow.Index;
  if(MessageBox.Show("删除选中行及备注？","删除医嘱",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
  building=true;try{grid.Rows.RemoveAt(i);now.Orders.RemoveAt(i);}finally{building=false;}ShowRow();Changed();
 }
 void ImportImage(bool paste){
  grid.EndEdit();var s=OcrWindow.GetOrders(this,paste);if(!String.IsNullOrWhiteSpace(s))ImportText(s);
 }
 void ImportText(string s){
  using(var f=Popup("医嘱文字分列    /    先校正错字和表头，再追加到当前病例",850,525)){
   var t=Box();t.MaxLength=500000;t.AcceptsTab=true;t.WordWrap=false;t.ScrollBars=ScrollBars.Both;t.Dock=DockStyle.Fill;t.Text=s;
   var mapping=new ComboBox{Width=662,DropDownStyle=ComboBoxStyle.DropDown};
   const string auto="自动识别表头；无表头时只提取明确的字段";
   mapping.Items.AddRange(new object[]{auto,"类别,时间,医嘱内容,规格,单次剂量,途径,频次","时间,医嘱内容,规格,单次剂量,途径,频次","医嘱内容,规格,单次剂量,途径,频次","医嘱内容,单次剂量,途径,频次","时间,医嘱内容,规格,剂量,单位,给药途径,频率,停止时间"});
   mapping.Text=Of(now,"列顺序");if(mapping.Text=="")mapping.SelectedIndex=0;
   var go=Btn("解析并追加",()=>{
    if(t.TextLength>500000||t.Lines.Any(q=>q.Length>8000))throw new Exception("医嘱过长，请分段导入。");
    if(Suspicious(t.Text))throw new Exception("检测到疑似身份标识，请删除标识信息后再试。");
    string m=mapping.Text.Trim();var cols=m==auto||m==""?null:m.Split(new[]{',','，'},StringSplitOptions.None);
    var rows=OrderParser.Parse(t.Text,cols);if(rows.Count==0)throw new Exception("未识别到医嘱正文，请检查表头与原文。");var missing=String.Join("、",Enumerable.Range(0,7).Where(i=>rows.All(row=>String.IsNullOrWhiteSpace(row[i]))).Select(i=>Columns[i]));if(MessageBox.Show(f,"即将向 "+now.Title+" 追加 "+rows.Count+" 条待核对医嘱。请确认病例和条数。"+(missing==""?"":"\r\n以下整列未提取，请检查原文或列序："+missing),"确认导入",MessageBoxButtons.OKCancel)!=DialogResult.OK)return;Append(rows);now.Fields["列顺序"]=m;f.DialogResult=DialogResult.OK;
   },130,true);
   var top=Bar(48,Lab("原表列顺序",120,true),mapping);
   var hint=Lab("一条医嘱一行，Tab 分列。列顺序可直接输入，用逗号分隔。请删除姓名、编号及签名。",809);
   var footer=Bar(60,go,Btn("取消",()=>f.Close(),86),Lab("同一病例会记住列顺序。多余列保留在识别原文中。",540));footer.Dock=DockStyle.Bottom;
   f.Controls.Add(t);f.Controls.Add(Bar(42,hint));f.Controls.Add(top);f.Controls.Add(footer);f.ShowDialog(this);
  }
 }
 static string Clean(string s){return Regex.Replace(s??"",@"[\r\n\t]+"," ");}
 public static string Tsv(StudyCard c){
  var b=new StringBuilder();b.AppendLine(String.Join("\t",Columns));
  foreach(var r in c.Orders.Where(q=>q[10]=="1")){
   var a=r.Take(8).Select(Clean).ToArray();foreach(var v in a)if(Regex.IsMatch(v,@"^\s*[=+\-@＝＋－＠]"))throw new Exception("有字段以电子表格公式字符开头。请在该项开头加单引号，核对后再导出。");
   var line=String.Join("\t",a);if(Suspicious(line))throw new Exception("检测到疑似身份标识，请先去除。");b.AppendLine(line);
  }
  return b.ToString();
 }
 void OrderText(bool file){
  grid.EndEdit();int n=now.Orders.Count(r=>r[10]=="1");if(n==0)throw new Exception("先核对每条医嘱，并在首列勾选。");
  if(MessageBox.Show("仅输出已核对的 "+n+" 条，另有 "+(now.Orders.Count-n)+" 条未核对。含备注，输出为未加密的制表符文本。请确保无身份信息，且目标位置获准使用。","确认输出",MessageBoxButtons.OKCancel)!=DialogResult.OK)return;
  string s=Tsv(now);
  if(!file){Clipboard.SetText(s);MessageBox.Show("已复制，可粘贴到文本编辑器或 Excel。请留意剪贴板及表格自动格式。");return;}
  using(var d=new SaveFileDialog{Filter="制表符文本 (*.txt)|*.txt",FileName="医嘱学习记录.txt",RestoreDirectory=true})if(d.ShowDialog(this)==DialogResult.OK)File.WriteAllText(d.FileName,s,new UTF8Encoding(true));
 }


 string Prompt(bool save){
  using(var f=Popup(save?"设置学习库密码":"输入学习库密码",528,save?250:200)){
   var a=Box(false);var b=Box(false);a.Width=b.Width=340;a.UseSystemPasswordChar=b.UseSystemPasswordChar=true;
   var ok=Btn("确定",()=>{if(save&&a.Text!=b.Text)throw new Exception("两次密码不相同。");if(a.Text.Length<10)throw new Exception("请至少输入 10 位密码。");f.DialogResult=DialogResult.OK;},115,true);
   f.Controls.Add(Bar(58,ok,Btn("取消",()=>f.Close(),90)));
   if(save)f.Controls.Add(Bar(50,Lab("重复输入",112),b));
   f.Controls.Add(Bar(50,Lab("密码",112),a));f.Controls.Add(Bar(58,Lab("使用独立密码，至少 10 个字符。忘记密码无法恢复。",500)));f.AcceptButton=ok;f.Shown+=delegate{a.Focus();};return f.ShowDialog(this)==DialogResult.OK?a.Text:null;
  }
 }
 bool Save(bool copy){
  if(grid!=null)grid.EndEdit();
  try{
   if(cards.Any(c=>String.IsNullOrWhiteSpace(c.Title))||cards.GroupBy(c=>c.Kind+"|"+c.Title.Trim(),StringComparer.OrdinalIgnoreCase).Any(g=>g.Count()>1))
    throw new Exception("同类卡片的标题不得重复或为空。");
   foreach(var c in cards)if(Suspicious(c.Title)||c.Fields.Values.Any(v=>Suspicious(v))||c.Orders.Any(r=>r.Any(v=>Suspicious(v)))){Jump(c);throw new Exception("当前卡片可能含身份标识，请检查标题、正文和医嘱原文。必要时移除该行并去标识后重录。");}
   var dest=path;var pw=password;
   if(copy||path==""){
    using(var d=new SaveFileDialog{Filter="加密学习库 (*.ncard)|*.ncard",FileName="临床学习库.ncard",RestoreDirectory=true}){
     if(d.ShowDialog(this)!=DialogResult.OK)return false;dest=d.FileName;
    }
    pw=Prompt(true);if(pw==null)return false;
   }
   if(dest==path&&File.Exists(path)&&File.GetLastWriteTimeUtc(path)!=last)throw new Exception("文件已在其他位置发生变化。请使用另存为，避免覆盖。");
   UseWaitCursor=true;msg.Text="正在加密保存…";msg.Refresh();CardStore.Save(dest,pw,cards);
   path=dest;password=pw;last=File.GetLastWriteTimeUtc(dest);dirty=false;State();msg.Text="✓ 已加密保存  /  "+DateTime.Now.ToString("HH:mm:ss");return true;
  }catch(Exception e){MessageBox.Show("保存未完成，请保留当前窗口。\r\n"+e.Message+"\r\n若目标位置无法替换文件，请另存为新文件。");State();return false;}
  finally{UseWaitCursor=false;}
 }
 bool MayLeave(){
  if(grid!=null)grid.EndEdit();if(!dirty)return true;
  var d=MessageBox.Show(this,"当前学习库有未保存的修改。是否先加密保存？\r\n选择“否”将放弃修改。","保存学习库",MessageBoxButtons.YesNoCancel,MessageBoxIcon.Warning);
  return d==DialogResult.No||(d==DialogResult.Yes&&Save(false));
 }
 void Open(){
  if(!MayLeave())return;
  using(var d=new OpenFileDialog{Filter="学习库 (*.ncard)|*.ncard",RestoreDirectory=true}){
   if(d.ShowDialog(this)!=DialogResult.OK)return;
   var p=Prompt(false);if(p==null)return;UseWaitCursor=true;
   try{
    var data=CardStore.Load(d.FileName,p);if(data.Count==0)throw new Exception("文件为空。");
    cards=data;path=d.FileName;password=p;last=File.GetLastWriteTimeUtc(path);Jump(cards[0]);dirty=false;State();
   }finally{UseWaitCursor=false;}
  }
 }
 void Help(){
  MessageBox.Show(this,"1. 左侧选择或新建病例、疾病、药物。首次打开是空白学习库，继续填写请点“打开学习库”。\r\n\r\n2. 用“关联卡片”多选建立双向链接，在关联页双击跳转。\r\n\r\n3. 选病例 → 医嘱与备注 → 截图识别，粘贴已去标识图片或选择本地图片。在原图旁先校正识别文本，再确认表头和列序。也可直接粘贴文字。\r\n\r\n4. 单击表格校正内容，在下方逐条写备注，核对后勾选。截图不会保存，仅保留导入的文字。Ctrl+S 保存所有卡片和未核对的行。复制或导出文本只包含已勾选行。\r\n\r\n5. 学习库由密码加密。请仅在获准位置存放，禁止带出患者资料，留意剪贴板历史。软件不生成处方，错误识别与漏项需人工纠正。","临床学习卡  /  使用说明");
 }
 protected override bool ProcessCmdKey(ref Message m,Keys key){
  if(key==(Keys.Control|Keys.S)){Save(false);return true;}
  if(key==(Keys.Control|Keys.V)&&grid!=null&&tabs.SelectedIndex==orderIndex){
   try{if(Clipboard.ContainsImage()){ImportImage(true);return true;}}catch(Exception e){MessageBox.Show(e.Message);return true;}
  }
  return base.ProcessCmdKey(ref m,key);
 }
 [STAThread] public static void Main(){
  Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
  Application.ThreadException+=delegate(object sender,System.Threading.ThreadExceptionEventArgs e){MessageBox.Show("操作中断。请核对内容并保存备份。\r\n"+e.Exception.Message);};
  Application.Run(new StudyApp());
 }
}

