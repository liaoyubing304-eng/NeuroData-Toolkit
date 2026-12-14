using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text;

class TestStore {
    static void Assert(bool ok, string why) {
        if (!ok) throw new Exception(why);
    }
    static void Reject(Action act, string message) {
        try { act(); }
        catch (Exception e) { Assert(e.Message.Contains(message), e.ToString());return; }
        throw new Exception("unexpected acceptance");
    }
    static void Main() {
        string file = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "synthetic-" + Guid.NewGuid().ToString("N") + ".ncard");
        string pw = "测试本地Clinical_12345";
        string txt = "虚构中文病例\\日期\tV1\r\n数值8.42 mg/L\n测试≦😀";
        var list = new List<StudyCard>();
        foreach (string kind in new[] {"disease", "drug", "case"}) {
            StudyCard c = new StudyCard{Id=Guid.NewGuid().ToString("N"),Title=kind+txt,Kind=kind};
            c.Fields["反思"] = txt;
            c.Fields["空白"] = "";
            c.Fields["关联"] = "X01\nY02";
            c.Orders.Add(Enumerable.Repeat(txt,11).ToArray());
            list.Add(c);
        }
        try {
            Reject(()=>CardStore.Save(file,"123456789",list), "10");
            var sw=Stopwatch.StartNew();
            CardStore.Save(file,pw,list);
            Console.WriteLine("First Save: "+sw.ElapsedMilliseconds+" ms.");
            var first=File.ReadAllBytes(file);
            var loaded=CardStore.Load(file,pw);
            Assert(!Encoding.UTF8.GetString(first).Contains("虚构中文病例"),"cleartext");
            Assert(loaded.Count==3&&loaded[0].Title==list[0].Title&&loaded[1].Fields["反思"]==txt&&loaded[2].Orders[0][10]==txt&&loaded[2].Id==list[2].Id,"roundtrip");
            Reject(()=>CardStore.Load(file,pw+"x"),"密码错误");
            CardStore.Save(file,pw,list);
            var second=File.ReadAllBytes(file);
            Assert(!first.Skip(8).Take(32).SequenceEqual(second.Skip(8).Take(32))&&!first.Skip(40).Take(16).SequenceEqual(second.Skip(40).Take(16)),"random");
            list[0].Orders.Add(new string[10]);
            Reject(()=>CardStore.Save(file,pw,list),"11");
            Assert(second.SequenceEqual(File.ReadAllBytes(file)),"invalid save clobber");
            list[0].Orders.RemoveAt(1);
            using(File.Open(file,FileMode.Open,FileAccess.Read,FileShare.None)){
                try{CardStore.Save(file,pw,list);throw new Exception("locked file overwritten");}
                catch(IOException){}
                catch(UnauthorizedAccessException){}
            }
            Assert(second.SequenceEqual(File.ReadAllBytes(file)),"locked save clobber");
            foreach(int pos in new[]{40,66,second.Length-1}){
                byte[] corrupt=(byte[])second.Clone();
                corrupt[pos]^=0x01;
                File.WriteAllBytes(file,corrupt);
                Reject(()=>CardStore.Load(file,pw),"密码错误");
            }
            File.WriteAllBytes(file,second.Take(second.Length-1).ToArray());
            Reject(()=>CardStore.Load(file,pw),"损坏");
            File.WriteAllBytes(file,new byte[0]);
            Reject(()=>CardStore.Load(file,pw),"损坏");
            Console.WriteLine("PASS: Unicode, 3 kinds, 11 columns, short+wrong password, atomic replacement, locked file, tampering and truncation.");
        } finally { File.Delete(file); }
    }
}

