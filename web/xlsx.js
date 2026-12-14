/* NeuroData: a small, local-only OOXML writer. No formulas, macros, links or external resources. */
(function () {
  'use strict';
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pkg = 'http://schemas.openxmlformats.org/package/2006';
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const enc = new TextEncoder();
  const crcTable = new Uint32Array(256);
  for (let i=0; i<256; i++) {
    let x=i;
    for(let j=0; j<8; j++) x=(x>>>1) ^ ((x&1)?0xedb88320:0);
    crcTable[i]=x;
  }

  // ZIP/STORE. Buffer each worksheet in chunks, then write one contiguous result.
  function zip() {
    const entries=[];
    let size=22;
    const check=()=>{
      if(size>128*1024*1024) throw Error('本次导出的工作簿超过 128 MB，请减少记录并分批导出。');
    };
    function add(path, pieces) {
      if(entries.length>=65534) throw Error('工作表数量过多，请分批导出。');
      const name=enc.encode(path), chunks=[];
      let length=0, crc=-1;
      size+=76+name.length*2;
      if(typeof pieces==='string') pieces=[pieces];
      for(const piece of pieces) {
        const bytes=enc.encode(piece);
        size+=bytes.length;
        length+=bytes.length;
        check();
        for(let i=0;i<bytes.length;i++) crc=(crc>>>8)^crcTable[(crc^bytes[i])&255];
        chunks.push(bytes);
      }
      entries.push({name,chunks,length,crc:(~crc)>>>0});
    }
    function finish() {
      const bytes=new Uint8Array(size), view=new DataView(bytes.buffer);
      let p=0;
      const u16=x=>{view.setUint16(p,x,true);p+=2;};
      const u32=x=>{view.setUint32(p,x,true);p+=4;};
      const write=arr=>{bytes.set(arr,p);p+=arr.length;};
      function shared(e){
        u16(20);u16(0x0800);u16(0);u16(0);u16(33);
        u32(e.crc);u32(e.length);u32(e.length);u16(e.name.length);u16(0);
      }
      for(const e of entries) {
        e.start=p;
        u32(0x04034b50);shared(e);write(e.name);
        for(const chunk of e.chunks) write(chunk);
      }
      const directory=p;
      for(const e of entries) {
        u32(0x02014b50);u16(20);shared(e);
        u16(0);u16(0);u16(0);u32(0);u32(e.start);write(e.name);
      }
      const dirSize=p-directory;
      u32(0x06054b50);u16(0);u16(0);u16(entries.length);u16(entries.length);
      u32(dirSize);u32(directory);u16(0);
      if(p!==size) throw Error('Excel 文件结构校验失败。');
      return bytes;
    }
    return {add,finish};
  }

  function escape(s) {
    // Excel interprets literal _xHHHH_ as a code unit unless its underscore is quoted.
    return s.replace(/_([xX][0-9A-Fa-f]{4})(?=_)/g, '_x005F_$1')
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&apos;').replace(/\r/g,'&#13;');
  }
  function badXML(s) {
    return /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff\ud800-\udfff]/u.test(s);
  }
  function col(index) {
    let s='';
    for(let n=index+1;n>0;n=Math.floor((n-1)/26)) s=String.fromCharCode(65+(n-1)%26)+s;
    return s;
  }
  function visualLength(s) {
    let n=0;
    for(const ch of s) n+=ch.charCodeAt(0)>255 ? 2 : ch==='\t' ? 4 : 1;
    return n;
  }

  const styles=xml+'<styleSheet xmlns="'+main+'">'+
    '<fonts count="2"><font><sz val="11"/><color rgb="FF1E3843"/><name val="Microsoft YaHei"/></font>'+
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Microsoft YaHei"/></font></fonts>'+
    '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+
    ['FF085E61','FFFFFFFF','FFEFF7F7'].map(color=>'<fill><patternFill patternType="solid"><fgColor rgb="'+color+'"/><bgColor indexed="64"/></patternFill></fill>').join('')+
    '</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'+
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
    '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'+
    [2,3,4].map(fill=>'<xf numFmtId="0" fontId="'+(fill===2?1:0)+'" fillId="'+fill+'" borderId="0" xfId="0" applyAlignment="1" applyFill="1" applyFont="1"><alignment horizontal="'+(fill===2?'center':'general')+'" vertical="center" wrapText="1"/></xf>').join('')+
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  function* worksheet(sheet) {
    const {name,rows,widths}=sheet;
    if(!Array.isArray(rows)||!rows.length||!Array.isArray(rows[0])||!rows[0].length)
      throw Error(name+' 缺少表头。');
    if(rows.length>1048576) throw Error(name+' 超过 Excel 行数限制 1048576。');
    const n=rows[0].length;
    if(n>16384) throw Error(name+' 超过 Excel 列数限制 16384。');
    const range='A1:'+col(n-1)+rows.length;
    let out=xml+'<worksheet xmlns="'+main+'"><dimension ref="'+range+'"/>'+
      '<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'+
      '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>'+
      '<sheetFormatPr defaultRowHeight="24"/><cols>';
    const cols=[], sizes=[];
    for(let j=0;j<n;j++) {
      cols.push(col(j));
      let width=widths&&widths[j];
      if(width==null) width=Math.min(52,Math.max(16,visualLength(String(rows[0][j]||''))+6));
      if(!Number.isFinite(width)||width<1||width>255) throw Error(name+' 的 '+cols[j]+' 列宽度需在 1–255 之间。');
      sizes.push(width);
      out+='<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+width+'" customWidth="1"/>';
    }
    out+='</cols><sheetData>';
    for(let i=0;i<rows.length;i++) {
      const row=rows[i], idx=i+1, style=i===0?1:(i%2?2:3);
      if(!Array.isArray(row)||row.length>n) throw Error(name+' 第 '+idx+' 行格式不对或列数超过表头。');
      let content='', lines=1;
      for(let j=0;j<n;j++) {
        const value=row[j], ref=cols[j]+idx;
        const cell='<c r="'+ref+'" s="'+style+'"';
        if(value==null||value==='') {content+=cell+'/>'; continue;}
        if(typeof value==='number') {
          if(!Number.isFinite(value)||Math.abs(value)>9.99999999999999e307||(value!==0&&Math.abs(value)<2.2250738585072014e-308))
            throw Error(name+' '+ref+' 数值超出 Excel 可表示范围。');
          if(Number.isInteger(value)&&Math.abs(value)>999999999999999)
            throw Error(name+' '+ref+' 整数超过 Excel 15 位精度，请以文本保存。');
          content+=cell+' t="n"><v>'+value+'</v></c>';
        } else {
          if(!['string','boolean','bigint'].includes(typeof value)) throw Error(name+' '+ref+' 的数据类型不支持。');
          const text=String(value);
          if(text.length>32767) throw Error(name+' '+ref+' 内容超过单元格的 32767 字符限制。');
          if(badXML(text)) throw Error(name+' '+ref+' 包含无法写入 Excel 的控制字符或无效 Unicode。');
          const parts=text.split(/\r\n?|\n/);
          if(parts.length>254) throw Error(name+' '+ref+' 内容超过单元格的 253 次换行限制。');
          const capacity=Math.max(1,sizes[j]-(i===0?5:2));
          let wrap=0;
          for(const part of parts) wrap+=Math.max(1,Math.ceil(visualLength(part)/capacity));
          lines=Math.max(lines,wrap);
          // Inline strings are never parsed as formulas, including =, -, +, @ and leading spaces.
          content+=cell+' t="inlineStr"><is><t xml:space="preserve">'+escape(text)+'</t></is></c>';
        }
      }
      const ht=Math.min(405,Math.max(i===0?32:25,lines*18+9));
      out+='<row r="'+idx+'" ht="'+ht+'" customHeight="1">'+content+'</row>';
      if(out.length>=131072) {yield out;out='';}
    }
    yield out+'</sheetData><autoFilter ref="'+range+'"/></worksheet>';
  }
  function build(sheets) {
    if(!Array.isArray(sheets)||!sheets.length) throw Error('无可导出的工作表。');
    if(sheets.length>65529) throw Error('工作表过多，请分批导出。');
    const book=zip(), seen=new Set();
    let types=xml+'<Types xmlns="'+pkg+'/content-types">'+
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+
      '<Default Extension="xml" ContentType="application/xml"/>'+
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>';
    let manifest=xml+'<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><bookViews><workbookView/></bookViews><sheets>';
    const start=xml+'<Relationships xmlns="'+pkg+'/relationships">';
    let refs=start+'<Relationship Id="style" Type="'+rel+'/styles" Target="styles.xml"/>';
    for(let i=0;i<sheets.length;i++){
      const sheet=sheets[i], name=sheet&&sheet.name, id=i+1, path='worksheets/sheet'+id+'.xml';
      if(typeof name!=='string'||!name.trim()||name.length>31||badXML(name)||/[\[\]:?*/\\\t\r\n]|^'|'$/.test(name)||/^history$/i.test(name))
        throw Error('第 '+id+' 个工作表名称无效，请使用 1–31 个合法字符。');
      if(seen.has(name.toUpperCase())) throw Error('工作表名称重复：'+name);
      seen.add(name.toUpperCase());
      manifest+='<sheet name="'+escape(name)+'" sheetId="'+id+'" r:id="rId'+id+'"/>';
      refs+='<Relationship Id="rId'+id+'" Type="'+rel+'/worksheet" Target="'+path+'"/>';
      types+='<Override PartName="/xl/'+path+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
      book.add('xl/'+path,worksheet(sheet));
    }
    book.add('[Content_Types].xml',types+'</Types>');
    book.add('_rels/.rels',start+'<Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    book.add('xl/workbook.xml',manifest+'</sheets></workbook>');
    book.add('xl/_rels/workbook.xml.rels',refs+'</Relationships>');
    book.add('xl/styles.xml',styles);
    return book.finish();
  }
  globalThis.NDXlsx=Object.freeze({build});
})();
