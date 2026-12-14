$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$f='C:\Windows\Microsoft.NET\Framework64\v4.0.30319'
$m='C:\Windows\System32\WinMetadata'
$refs=@('/nologo','/codepage:65001','/optimize+','/r:System.Web.Extensions.dll','/r:System.Drawing.dll','/r:System.Windows.Forms.dll',"/r:$f\System.Runtime.dll","/r:$f\System.Runtime.WindowsRuntime.dll","/r:$f\System.Runtime.InteropServices.WindowsRuntime.dll","/r:$m\Windows.Graphics.winmd","/r:$m\Windows.Media.winmd","/r:$m\Windows.Globalization.winmd","/r:$m\Windows.Foundation.winmd","/r:$m\Windows.Storage.winmd")
$files=@('windows\NeuroCards.cs','windows\Orders.cs','windows\CardStore.cs','windows\OCR.cs')
& "$f\csc.exe" @refs /target:winexe /main:StudyApp /out:windows\NeuroCards.exe @files
if($LASTEXITCODE -ne 0){throw "Build failed"}
& "$f\csc.exe" @refs /target:winexe /main:Program /out:windows\NeuroOCR.exe windows\OCR.cs
if($LASTEXITCODE -ne 0){throw "OCR build failed"}
