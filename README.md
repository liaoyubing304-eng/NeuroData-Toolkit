# NeuroData Toolkit

![Beta](https://img.shields.io/badge/v1.0.0-beta-b45309) ![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-155e75) ![Offline](https://img.shields.io/badge/Offline-local%20processing-047857) [![Downloads](https://img.shields.io/github/downloads/liaoyubing304-eng/NeuroData-Toolkit/total)](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/releases) [![Stars](https://img.shields.io/github/stars/liaoyubing304-eng/NeuroData-Toolkit?style=flat)](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/stargazers) [![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25196203.svg)](https://doi.org/10.5281/zenodo.25196203)

**在 Windows 上离线整理中文病历、核对检验结果，建立自己的神经内科学习卡片。**

[下载 Windows 测试版](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/releases/tag/v1.0.0-beta) · [中文操作手册](docs/使用说明.txt) · [更新日志](CHANGELOG.md) · [讨论区](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/discussions) · [如何引用](#作者与引用) · [English](README_EN.md)

> [!WARNING]
> **Beta 预发布版**仅完成部分虚构数据测试，尚未在真实医院环境充分验证。OCR 和自动提取结果必须逐项人工核对。仅供学习和科研数据整理，禁止用于临床诊断、治疗决策或医嘱执行。

![NeuroData 在 DEMO01 中对照检验原文核对结果和单位](docs/labs.png)

## 选择入口

| 想做什么 | 打开文件 | 可以得到什么 |
| --- | --- | --- |
| 从中文病历和检验单整理研究变量 | **NeuroData.html** | 按就诊提取候选值、统一检验项目名称、核对重复结果，导出含明细和变量字典的 Excel |
| 围绕病例复习疾病和药物 | **NeuroCards.exe** | 双向关联的疾病、病例、药物卡片。可转录模拟医嘱截图、自动分列并逐条备注 |
| 从单张图片提取中文 | **NeuroOCR.exe** | 在本机识别 PNG、JPG 或手动粘贴的截图，按文字位置估算行列，校对后复制 |

## 第一次试用

建议使用 Windows 10 或 11、.NET Framework 4.8 和新版 Edge 或 Chrome。图片识别还需 Windows 简体中文 OCR 组件。请在获准的设备上运行，两个 EXE 均未签名。

1. 在 [Release 附件](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/releases/tag/v1.0.0-beta) 中选择名称含 **Windows** 的 ZIP。完整解压，阅读 `00_先读我.txt`。GitHub 的 Source code 供开发者构建。
2. 双击 **NeuroData.html**，依次点「载入虚构示例」「提取并核对」。切换「病历变量」和「检验结果」，对照左侧原文检查否定词、单位和采样时间。
3. 示例中白细胞有两次检测。先按研究方案确定时间点，再手选进入分析宽表的结果。勾选页底确认框，点「确认本次就诊」，再点「导出 Excel」。待核对的就诊不会导出。
4. 想继续编辑时，先点「加密保存」并确认下载完成。刷新或关闭会丢失内存记录，尚未提取的输入草稿不会保存。Excel 无法恢复项目。

<details>
<summary>查看录入和病历核对界面 · 发行包内置虚构示例 DEMO01</summary>

![录入一次虚构就诊](docs/entry.png)

![病历变量与输入原文对照](docs/review.png)

</details>

**批量整理**　用「批量导入」打开 `示例/模拟批量.xlsx`。批量模板支持单工作表 XLSX、CSV、TSV，研究编号与就诊序号共同确定一次就诊。单次录入还支持 TXT、DOCX 和带文字层的 PDF。

**医嘱复盘**　在 NeuroCards 选择 CASE-001，打开「医嘱与备注 → 截图识别 → 选择图片」，选取 `示例/模拟医嘱.png`。对照原图修正文字，再导入校对页，检查每列并逐行备注。也可用 NeuroOCR 单独打开同一图片。

## 科研采集流程

![科研采集与核对流程](docs/workflow-zh.svg)

## 隐私与局限

- 遵守所在医院的信息安全与患者隐私规定。仅在授权设备和目录处理获准且已去标识的资料。程序不直接连接医院系统。公开反馈只用自编虚构数据。
- 科研项目 `.ndx` 和学习库 `.ncard` 分开加密，妥善保管密码。未勾选纳入的条目仍可出现在核对记录中。Excel、文本和剪贴板是明文，检查下载路径、云同步及剪贴板历史。
- OCR 可能漏列、错行或误读小数点。扫描 PDF 无法直接提取文字。规则可能误判否定句和家族史，未提取不代表阴性。不同检验单位分列，不自动换算。
- 修改原文后重新提取会替换人工修改。请保留获准的备份，演示数据与研究数据分开使用。

## 作者与引用

**廖雨冰（Yubing Liao）** · 南方医科大学（Southern Medical University）

[ORCID 0009-0003-1714-3024](https://orcid.org/0009-0003-1714-3024) · [学术联系邮箱](mailto:liaoyubing304@gmail.com)

> 如果你的论文研究使用了 NeuroData Toolkit 或我开发的 Skill，请在论文致谢中注明作者廖雨冰和所用工具的名称，或在参考文献中引用所用工具的对应版本。

**英文致谢示例**（使用本工具包时）

> We thank Yubing Liao (Southern Medical University) for developing NeuroData Toolkit, which we used in this study.

**软件引用示例**（v1.0.0-beta）

Liao, Y. (2026). *NeuroData Toolkit* (1.0.0-beta) [Computer software]. Zenodo. [https://doi.org/10.5281/zenodo.25196203](https://doi.org/10.5281/zenodo.25196203)

论文使用本次 Beta 时，请引用上方版本 DOI。仅在泛指整个项目时使用[跨版本 DOI](https://doi.org/10.5281/zenodo.25196202)。

可在仓库主页点击 **Cite this repository** 复制 APA 或 BibTeX 格式。[查看引用信息](CITATION.cff)。如仅使用独立 Skill，请写明该 Skill 的实际名称和版本。

## 交流与反馈

[使用交流](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/discussions/categories/general) · [提问](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/discussions/categories/q-a) · [功能建议](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/discussions/categories/ideas) · [报告 Bug](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/issues/new/choose)

讨论区和 Issues 均为公开页面。请只用完全虚构的示例，勿上传患者资料、医院截图或内部文件。下载徽章统计发行附件下载次数，包含测试下载，不能代表用户人数。

## Roadmap

以下均为尚未实现的计划。

- [ ] 自定义临床科研变量模板
- [ ] 扩展检验指标识别范围
- [ ] 自动计算 NLR、PLR、SII、SIRI 等衍生指标
- [ ] 优化医嘱截图识别准确性
- [ ] 适配不同医院的报告格式
- [ ] 增加临床数据缺失值与异常值质控
- [ ] 建立神经内科专病数据库
- [ ] 使用离线本地 AI 模型辅助病历结构化
- [ ] 优化 R 和 SPSS 分析格式
- [ ] 获得医院授权后对接官方数据接口

## 源码与协作

| 目录或文件 | 内容 |
| --- | --- |
| [web/](web/) | NeuroData 页面、提取规则、文件读写与测试 |
| [windows/](windows/) | NeuroCards、NeuroOCR、医嘱解析及存储测试 |
| [docs/](docs/) | 使用说明、虚构示例截图、发布说明与第三方许可 |
| [.github/ISSUE_TEMPLATE/](.github/ISSUE_TEMPLATE/) | Bug 反馈和功能建议 |
| `build_web.py`、`build_windows.ps1` | 网页与 Windows 构建脚本 |

[构建、测试和贡献指南](CONTRIBUTING.md) · [第三方许可原文](docs/THIRD_PARTY.txt)

PDF.js、JSZip 和 pako 保留各自许可。项目自身暂未指定开源许可证。
