# 参与 NeuroData Toolkit

欢迎反馈中文病历规则、检验别名、报告排版和使用体验。请用自己的话编写最短的虚构示例，说明输入、期待输出和实际输出。

## 提交前

- 遇到问题请先用内置 DEMO01 或模拟医嘱复现。记录版本、模块、Windows 版本，以及浏览器或 OCR 语言环境。
- 不上传真实或脱敏后的病历、院内截图、单位名称、账号、本机路径、剪贴板记录、学习库、备份或导出结果。仅用完全虚构的材料。
- 安全问题请勿公开披露敏感细节。若仓库提供私密漏洞报告入口，请优先使用。
- 一次修改聚焦一个问题。规则变更请补充虚构测试，说明可能的误提取、漏项、单位或兼容性影响。请保留第三方许可原文。

## 在仓库根目录构建

Windows 开发机需具备 .NET Framework 4.8 编译器和系统 WinMetadata。网页构建需 Python 3、Node.js 和 npm，安装依赖需要联网。日常使用发行包无需安装开发工具。

```powershell
npm install --ignore-scripts --no-save --package-lock=false pdfjs-dist@5.6.205 jszip@3.10.1 pako@1.0.11
python build_web.py
. .\build_windows.ps1
```

输出为 `web/NeuroData.html`、`windows/NeuroCards.exe` 和 `windows/NeuroOCR.exe`。构建网页时请保留嵌入的组件许可。

## 测试

在同一个 PowerShell 窗口中继续执行。上面的点调用会保留编译变量。

```powershell
node web/test-notes.js
node web/test-labs.js
foreach ($t in 'TestOrders','TestStore') {
    & "$f\csc.exe" @refs "/main:$t" "/out:windows\$t.exe" @files "windows\$t.cs"
    if ($LASTEXITCODE) { throw "Compile failed: $t" }
    & ".\windows\$t.exe"
    if ($LASTEXITCODE) { throw "Test failed: $t" }
}
```

再用虚构示例人工检查受影响的界面。记录实际运行的测试与未覆盖范围。提交前查看 `git diff --cached` 和文件清单，避免误传本地资料。忽略规则无法识别源码或文档中粘贴的敏感文本。

## 维护者发布检查

更新中英文说明和 CHANGELOG，核对发行包、组件许可和 SHA-256。为经过检查的提交创建新标签，测试版勾选 Pre-release。上传 Windows ZIP 后，以未登录状态重新下载并比对哈希。保留历史版本和原始附件。
