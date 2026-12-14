// Offline single-image transcription utility. Build with the .NET Framework compiler on Windows 10/11.
using System;
using System.Collections.Generic;
using System.Drawing;

using System.Drawing.Imaging;
using System.Drawing.Text;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;

using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Forms;
using Windows.Globalization;
using Windows.Graphics.Imaging;
using Windows.Media.Ocr;
using GdiImage = System.Drawing.Image;

public static class ReadReport {
    // Input is a private bitmap with a white background, four bytes per pixel.
    public static async Task<string> Transcribe(Bitmap image) {
        Language lang = new Language("zh-Hans-CN");
        OcrEngine engine = OcrEngine.TryCreateFromLanguage(lang);
        if (engine == null) throw new InvalidOperationException("系统没有可用的简体中文 OCR。请咨询信息科，或改用复制文本。");
        if (Math.Max(image.Width,image.Height) > OcrEngine.MaxImageDimension)
            throw new InvalidOperationException("图片尺寸超过系统 OCR 上限，请用较小的清晰单表图片。");
        using (var bmp = new SoftwareBitmap(BitmapPixelFormat.Bgra8, image.Width,image.Height, BitmapAlphaMode.Premultiplied)) {
            var area = new Rectangle(0,0,image.Width,image.Height);
            byte[] pixels = new byte[image.Width*image.Height*4];
            BitmapData bits = image.LockBits(area,ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
            try {
                int stride=image.Width*4;
                for(int y=0;y<image.Height;y++)
                    Marshal.Copy(IntPtr.Add(bits.Scan0,y*bits.Stride),pixels,y*stride,stride);
                using(var writer = new Windows.Storage.Streams.DataWriter()) {
                    writer.WriteBytes(pixels);
                    bmp.CopyFromBuffer(writer.DetachBuffer());
                }
            } finally {
                image.UnlockBits(bits);
                Array.Clear(pixels,0,pixels.Length);
            }
            var op=engine.RecognizeAsync(bmp);
            try {
                while(op.Status==Windows.Foundation.AsyncStatus.Started) await Task.Delay(25).ConfigureAwait(false);
                return Rows(op.GetResults());
            } finally { op.Close(); }
        }
    }

    public static string SyntheticTest() {
        using(var b=new Bitmap(1060,260,PixelFormat.Format32bppArgb)) {
            using(var g=Graphics.FromImage(b))
            using(var f=new Font("Microsoft YaHei",28,FontStyle.Regular,GraphicsUnit.Pixel)) {
                g.Clear(Color.White);
                g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;
                string[,] data={{"项目名称","结果","单位","参考范围"},{"白细胞计数","6.35","10^9/L","3.50 - 9.50"},{"血红蛋白","135","g/L","110 - 150"},{"葡萄糖","5.50","mmol/L","3.90 - 6.10"}};
                for(var i=0;i<4;i++)
                    for(var j=0;j<4;j++) g.DrawString(data[i,j],f,Brushes.Black,30+250*j,18+57*i);
            }
            return Task.Run(()=>Transcribe(b)).GetAwaiter().GetResult();
        }
    }

    // The OCR engine often reads a table by columns. Sort boxes into rows, not OCR order.
    sealed class Band {
        internal double Y;
        internal List<OcrWord> Words = new List<OcrWord>();
    }
    static double Mid(OcrWord w){return w.BoundingRect.Y + 0.5 * w.BoundingRect.Height;}
    static string Rows(OcrResult result) {
        var words=result.Lines.SelectMany(line=>line.Words).Where(w=>!string.IsNullOrWhiteSpace(w.Text))
            .OrderBy(Mid).ToList();
        if (words.Count==0) return "";
        var heights=words.Select(w=>w.BoundingRect.Height).OrderBy(z=>z).ToArray();
        var typical=Math.Max(6, heights[heights.Length/2]);
        var rows=new List<Band>();
        Band current=null;
        foreach(var w in words) {
            var y=Mid(w);
            if(current==null||y-current.Y>typical*0.62){
                current=new Band{Y=y};
                rows.Add(current);
            }
            current.Words.Add(w);
            current.Y+=(y-current.Y)/current.Words.Count;
        }
        var sb=new StringBuilder();
        foreach(var row in rows) {
            if(sb.Length>0) sb.AppendLine();
            double right=-1;
            foreach(var w in row.Words.OrderBy(w=>w.BoundingRect.X)) {
                var b=w.BoundingRect;
                double gap=b.X-right;
                if(right>=0 && gap>=typical*0.87) sb.Append('\t');
                else if(right>=0 && gap>typical*0.37) sb.Append(' ');
                sb.Append(w.Text.Replace('．','.'));
                right=b.Right;
            }
        }
        return sb.ToString();
    }
}
public sealed class OcrWindow : Form {
    // Only the parent window's explicit paste command may set pasteImmediately.
    public static string GetOrders(IWin32Window owner, bool pasteImmediately) {
        using(var view=new OcrWindow(true,true)) {
            view.StartPosition=FormStartPosition.CenterParent;
            if(pasteImmediately) view.Shown += (s,e)=>view.PasteImage(s,e);
            return view.ShowDialog(owner)==DialogResult.OK ? view.fields.Text : null;
        }
    }
    readonly Button transfer=new Button();
    static readonly Color Ink=Color.FromArgb(22,55,67), Teal=Color.FromArgb(0,107,98);
    readonly TextBox fields=new TextBox();
    readonly PictureBox preview=new PictureBox();
    readonly Label message=new Label();
    readonly Button paste=new Button(),copyText=new Button(),pick=new Button(),clear=new Button(),select=new Button();
    readonly Panel frame=new Panel();
    readonly CheckBox native=new CheckBox();
    static Label Heading(string text,Font font) {
        return new Label {Text=text,AutoSize=true,ForeColor=Ink,Font=font,Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleLeft};
    }
    void Style(Button btn,string text,Color color,Color fg,EventHandler action) {
        btn.Text=text;btn.BackColor=color;btn.ForeColor=fg;btn.FlatStyle=FlatStyle.Flat;
        btn.FlatAppearance.BorderSize=0;btn.AutoSize=true;btn.Padding=new Padding(9,5,9,5);
        btn.Cursor=Cursors.Hand;btn.Margin=new Padding(0,4,10,4);btn.Click+=action;
    }
    public OcrWindow(bool orders) : this(orders,false) {}
    private OcrWindow(bool orders,bool embedded){
        Text=orders ? "NeuroData   /   医嘱截图识别" : "NeuroData   /   离线图片识别";
        AutoScaleMode=AutoScaleMode.Dpi;
        AutoScaleDimensions=new SizeF(96f,96f);
        Font=new Font("Microsoft YaHei UI",10);
        StartPosition=FormStartPosition.CenterScreen;MinimumSize=new Size(760,510);ClientSize=new Size(1030,680);
        BackColor=Color.White;ForeColor=Ink;
        var body=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=7,Padding=new Padding(20,14,20,12)};
        body.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
        for(int i=0;i<7;i++)body.RowStyles.Add(i==4?new RowStyle(SizeType.Percent,100):new RowStyle(SizeType.AutoSize));
        Controls.Add(body);
        var title=Heading(orders ? "医嘱截图识别" : "图片转文字",new Font(Font.FontFamily,18,FontStyle.Bold));title.ForeColor=Teal;
        body.Controls.Add(title,0,0);
        var intro=Heading("按 Ctrl+V 粘贴截图，或选择本机 PNG、JPG。仅处理获准使用且已去除身份信息的单页图像。",Font);
        intro.Padding=new Padding(0,5,0,8);body.Controls.Add(intro,0,1);
        var buttons=new FlowLayoutPanel{Dock=DockStyle.Fill,AutoSize=true};
        Style(paste,"粘贴截图 (Ctrl+V)",Teal,Color.White,PasteImage);
        Style(pick,"选择图片",Color.FromArgb(219,241,237),Teal,Open);
        Style(copyText,embedded?"按原列复制":"复制全文",Color.FromArgb(219,241,237),Teal,CopyText);
        Style(select,"全选文字",Color.FromArgb(219,241,237),Teal,(s,e)=>{fields.Focus();fields.SelectAll();});
        Style(clear,"清空",Color.FromArgb(229,237,240),Ink,(s,e)=>ResetAll());
        native.Text="原图大小";native.AutoSize=true;native.Margin=new Padding(14,13,0,0);
        native.CheckedChanged+=(s,e)=>{preview.Dock=native.Checked?DockStyle.None:DockStyle.Fill;
            preview.SizeMode=native.Checked?PictureBoxSizeMode.AutoSize:PictureBoxSizeMode.Zoom;};
        buttons.Controls.AddRange(new Control[]{paste,pick,copyText,select,clear,native});
        if(embedded) {
            Style(transfer,"导入医嘱校对",Teal,Color.White,(s,e)=>{
                if(string.IsNullOrWhiteSpace(fields.Text)){message.Text="请先识别截图或在右侧输入医嘱。";fields.Focus();return;}
                DialogResult=DialogResult.OK;
            });
            var cancel=new Button();
            Style(cancel,"取消",Color.FromArgb(229,237,240),Ink,(s,e)=>DialogResult=DialogResult.Cancel);
            CancelButton=cancel;
            buttons.Controls.AddRange(new Control[]{transfer,cancel});
        }
        body.Controls.Add(buttons,0,2);
        message.Text="建议用方向端正、列距清楚的表格。Tab 可补空列。原列复制保留当前文字的换行和制表符。";
        message.AutoSize=true;message.ForeColor=Teal;message.Padding=new Padding(0,8,0,8);
        body.Controls.Add(message,0,3);
        var pair=new TableLayoutPanel{ColumnCount=2,RowCount=2,Dock=DockStyle.Fill,Margin=new Padding(0)};
        pair.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,48));
        pair.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,52));
        pair.RowStyles.Add(new RowStyle(SizeType.AutoSize));pair.RowStyles.Add(new RowStyle(SizeType.Percent,100));
        var bold=new Font(Font,FontStyle.Bold);
        pair.Controls.Add(Heading("原图核对",bold),0,0);
        pair.Controls.Add(Heading("识别草稿  /  可编辑",bold),1,0);
        frame.Dock=DockStyle.Fill;frame.BackColor=Color.FromArgb(235,244,242);frame.AutoScroll=true;
        preview.Dock=DockStyle.Fill;preview.SizeMode=PictureBoxSizeMode.Zoom;
        frame.Controls.Add(preview);pair.Controls.Add(frame,0,1);
        fields.Multiline=true;fields.WordWrap=false;fields.ScrollBars=ScrollBars.Both;fields.AcceptsTab=true;
        fields.Font=new Font("Microsoft YaHei UI",11);fields.MaxLength=0;fields.AllowDrop=false;
        fields.Dock=DockStyle.Fill;fields.ForeColor=Ink;fields.BackColor=Color.White;fields.BorderStyle=BorderStyle.FixedSingle;
        pair.Controls.Add(fields,1,1);body.Controls.Add(pair,0,4);
        var warn=Heading("核对错列、小数、单位、医嘱起止时间与剂量。修正后复制全文，或选中所需行按 Ctrl+C。",Font);
        if(embedded) warn.Text="先核对错列、小数、单位和时间。点击“导入医嘱校对”仅将右侧全文传入校对页，不改动剪贴板。";
        warn.ForeColor=Color.FromArgb(150,73,20);warn.Padding=new Padding(0,8,0,4);body.Controls.Add(warn,0,5);
        var foot=Heading("剪贴板可能保留或同步内容。遵守院内规定，使用后按要求清除。清空此窗口不会清除剪贴板。",Font);
        body.Controls.Add(foot,0,6);
    }
    void ResetAll(){
        var old=preview.Image;preview.Image=null;if(old!=null)old.Dispose();
        fields.Clear();fields.ClearUndo();native.Checked=false;message.Text="已清空。";
    }
    static Bitmap LoadImage(string path) {
        if(!Regex.IsMatch(path,@"^[a-zA-Z]:\\")||!Regex.IsMatch(path,@"\.(?:png|jpeg|jpg)$",RegexOptions.IgnoreCase))
            throw new InvalidOperationException("仅支持本机 PNG、JPG 文件。");
        var drive=new DriveInfo(Path.GetPathRoot(path));
        if(drive.DriveType!=DriveType.Fixed)throw new InvalidOperationException("仅选择医院批准的本机固定磁盘文件。");
        using(var input=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read)) {
            if(input.Length>20*1024*1024)throw new InvalidOperationException("文件超过 20 MB，请使用较小的清晰图片。");
            var sig=new byte[8];
            if(input.Read(sig,0,8)!=8||!(sig[0]==255&&sig[1]==216&&sig[2]==255||sig.SequenceEqual(new byte[]{137,80,78,71,13,10,26,10})))
                throw new InvalidOperationException("文件内容不是支持的 PNG 或 JPG 图片。");
            input.Position=0;
            using(var original=GdiImage.FromStream(input,false,false)) {
                return ConvertToBitmap(original);
            }
        }
    }
    static Bitmap ConvertToBitmap(GdiImage original){
                int w=original.Width,h=original.Height;
                if(w>4096 || h>4096 || (long)w*h>12000000 || w<40 || h<20)
                    throw new InvalidOperationException("尺寸应至少 40 × 20，最长边不超过 4096 像素，总计不超过 1200 万像素。");
                Bitmap output=new Bitmap(w,h,PixelFormat.Format32bppArgb);
                try {
                    using(var g=Graphics.FromImage(output)){g.Clear(Color.White);g.DrawImage(original,new Rectangle(0,0,w,h));}
                    return output;
                } catch {output.Dispose();throw;}
    }
    void CopyText(object sender,EventArgs args){
        if(string.IsNullOrWhiteSpace(fields.Text)){message.Text="当前没有可复制的文字。";return;}
        try {
            Clipboard.SetText(fields.Text,TextDataFormat.UnicodeText);
            message.Text="全文已复制。请只粘贴到获准使用的本机窗口。";
        } catch {message.Text="无法复制，请检查剪贴板访问权限。";}
    }
    protected override bool ProcessCmdKey(ref Message msg,Keys keyData){
        if(keyData==(Keys.Control|Keys.V)) {
            if(!paste.Enabled)return true;
            try {
                if(Clipboard.ContainsImage()){PasteImage(this,EventArgs.Empty);return true;}
                if(!fields.Focused){message.Text="剪贴板没有图片。";return true;}
            }catch{message.Text="无法读取剪贴板图片。";return true;}
        }
        return base.ProcessCmdKey(ref msg,keyData);
    }
    void PasteImage(object sender,EventArgs args){
        try {
            if(!Clipboard.ContainsImage()){message.Text="剪贴板中没有可读的截图。";return;}
            using(var img=Clipboard.GetImage()){
                if(img==null){message.Text="图片读取失败，请改选本机文件。";return;}
                Recognize(ConvertToBitmap(img));
            }
        }catch(InvalidOperationException ex){message.Text=ex.Message;}
        catch{message.Text="无法读取剪贴板中的图像。请检查访问权限，或改选本机文件。";}
    }
    void Open(object sender,EventArgs args) {
        using(var d=new OpenFileDialog{Multiselect=false,CheckFileExists=true,CheckPathExists=true,RestoreDirectory=true,
            DereferenceLinks=false,Title="选择一张去标识的本机图片",Filter="本机图片|*.png;*.jpg;*.jpeg"}) {
            if(d.ShowDialog(this)!=DialogResult.OK)return;
            try {Recognize(LoadImage(d.FileName));}
            catch(InvalidOperationException ex){message.Text=ex.Message;}
            catch{message.Text="本地图片读取失败。请核对文件格式和访问权限。";}
        }
    }
    async void Recognize(Bitmap image) {
            if(fields.TextLength>0&&MessageBox.Show(this,"替换本页草稿？未复制的修改将丢失。","确认",MessageBoxButtons.YesNo,MessageBoxIcon.Question)!=DialogResult.Yes){image.Dispose();return;}
            ResetAll();transfer.Enabled=pick.Enabled=paste.Enabled=copyText.Enabled=select.Enabled=clear.Enabled=fields.Enabled=false;
            message.Text="正在本机识别，请稍候…";
            try {
                preview.Image=image;
                // Clone so that WinForms painting and the OCR worker never share GDI objects.
                var copy=(Bitmap)image.Clone();
                string result=await Task.Run(async delegate {using(copy){return await ReadReport.Transcribe(copy);}});
                if(IsDisposed || Disposing)return;
                fields.Text=result;fields.ClearUndo();
                message.Text=string.IsNullOrWhiteSpace(result)?"未识别到文字。请核对图像是否清晰、方向正确。":"识别完成。行列由文字位置估算，空白列可能错位。";
            } catch(InvalidOperationException e) {
                if(!IsDisposed)message.Text=e.Message;
            } catch {
                if(!IsDisposed)message.Text="未能处理。请核对图片格式、方向及系统中文 OCR 组件，或改用复制文字。";
            } finally {if(!IsDisposed)transfer.Enabled=pick.Enabled=paste.Enabled=copyText.Enabled=select.Enabled=clear.Enabled=fields.Enabled=true;}
    }
    protected override void OnFormClosed(FormClosedEventArgs e) {
        if(preview.Image!=null)preview.Image.Dispose();
        base.OnFormClosed(e);
    }
}
public static class Program {
    [STAThread] public static void Main(string[] args){
        Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new OcrWindow(args.Contains("--orders")));
    }
}
