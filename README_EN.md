# NeuroData Toolkit

![Beta](https://img.shields.io/badge/v1.0.0-beta-b45309) ![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-155e75) ![Offline](https://img.shields.io/badge/Offline-local%20processing-047857) [![Downloads](https://img.shields.io/github/downloads/liaoyubing304-eng/NeuroData-Toolkit/total)](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/releases) [![Stars](https://img.shields.io/github/stars/liaoyubing304-eng/NeuroData-Toolkit?style=flat)](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/stargazers) [![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25196203.svg)](https://doi.org/10.5281/zenodo.25196203)

[简体中文](README.md) · [Windows beta](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/releases/tag/v1.0.0-beta) · [Discussions](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/discussions) · [How to cite](#author-and-citation) · [Build and test](CONTRIBUTING.md)

An offline, portable toolkit for clinical data extraction, laboratory data processing, medical OCR, and neurology learning. The interface and extraction rules target Simplified Chinese.

> [!WARNING]
> This prerelease has undergone limited testing with fictional data. It has not been adequately validated in real hospital environments. Manually verify every OCR and extraction result. Use only for learning and organizing research data. Never use it for diagnosis, treatment decisions, or executing medical orders.

![Reviewing fictional laboratory values alongside the source text](docs/labs.png)

## Try the sample

Use Windows 10 or 11, .NET Framework 4.8, and a current Edge or Chrome browser. Image recognition requires the Windows Simplified Chinese OCR component. Both executables are unsigned. Download the **Windows** ZIP under Release assets, extract the entire archive, and read `00_先读我.txt`.

| Open | First task |
| --- | --- |
| **NeuroData.html** | Select 载入虚构示例 and 提取并核对. Review the history and lab tabs against the original text. Choose the intended time point for repeated measurements, tick the confirmation box, then select 确认本次就诊 and 导出 Excel. Only confirmed visits are exported. |
| **NeuroCards.exe** | Open CASE-001, choose 医嘱与备注 → 截图识别 → 选择图片 and load `示例/模拟医嘱.png`. Correct the transcription, check column assignments and annotate each row. Link cases, diseases and drugs in both directions. |
| **NeuroOCR.exe** | Open the same PNG, a JPG or a pasted screenshot. Check the inferred rows and columns before copying text. |

Batch import accepts single-sheet XLSX, CSV and TSV templates grouped by study ID and visit ID. Try `示例/模拟批量.xlsx`. Single-visit input also accepts TXT, DOCX and PDFs with a text layer.

[Sample input](docs/entry.png) · [History review](docs/review.png)

![Research data review workflow](docs/workflow-en.svg)

## Privacy and limitations

Follow local hospital information security and patient privacy rules. Use only authorized devices, locations and de-identified material. The toolkit has no direct hospital connection. Never post real case material in a public issue.

Save an encrypted project (.ndx) before closing or refreshing. Unprocessed drafts are excluded. Excel cannot restore a project. Cards use a separate encrypted library (.ncard). Keep passwords safe. Excluded items can still appear in the review log. Text, spreadsheets and clipboard contents are plaintext. Check download folders, history and cloud sync settings.

Rules may miss negation or confuse family history with personal history. Missing results do not imply negative findings. Units are kept separate. OCR may omit columns or misread decimal points. Scanned PDFs require separate transcription.

## Author and citation

**Yubing Liao (廖雨冰)** · Southern Medical University

[ORCID 0009-0003-1714-3024](https://orcid.org/0009-0003-1714-3024) · [Academic contact](mailto:liaoyubing304@gmail.com)

> If you use NeuroData Toolkit or a Skill developed by Yubing Liao in your research, please acknowledge Yubing Liao and name the tool in your paper, or cite the version of the tool you used.

**Sample acknowledgment for the toolkit**

> We thank Yubing Liao (Southern Medical University) for developing NeuroData Toolkit, which we used in this study.

**Software citation for v1.0.0-beta**

Liao, Y. (2026). *NeuroData Toolkit* (1.0.0-beta) [Computer software]. Zenodo. [https://doi.org/10.5281/zenodo.25196203](https://doi.org/10.5281/zenodo.25196203)

Cite the version DOI above for this beta. Use the [all-versions DOI](https://doi.org/10.5281/zenodo.25196202) when referring to the project as a whole.

Select **Cite this repository** on GitHub for APA and BibTeX formats. See [citation metadata](CITATION.cff). If you used a separate Skill, identify that Skill by its own name and version.

## Community

[General discussion](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/discussions/categories/general) · [Q&A](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/discussions/categories/q-a) · [Ideas](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/discussions/categories/ideas) · [Bug reports](https://github.com/liaoyubing304-eng/NeuroData-Toolkit/issues/new/choose)

Use only fictional examples in public discussions and issues. Never share patient information, hospital screenshots or internal files. The download badge counts asset downloads, including test downloads. It does not measure unique users.

## Roadmap

All items below are planned and remain unimplemented.

- [ ] Custom research variable templates
- [ ] Recognition of additional lab markers
- [ ] Automatic calculation of NLR, PLR, SII and SIRI
- [ ] Improved recognition of order screenshots
- [ ] Support for additional hospital report layouts
- [ ] Missing-value and outlier checks
- [ ] Disease-specific neurology databases
- [ ] Offline AI assistance for structuring clinical notes
- [ ] Improved R and SPSS exports
- [ ] Official data interfaces subject to hospital authorization

## Repository

[web/](web/) contains NeuroData and its rule tests. [windows/](windows/) contains the C# programs and parser and storage tests. [docs/](docs/) contains the Chinese guide, screenshots, release notes and [third-party notices](docs/THIRD_PARTY.txt). See the [changelog](CHANGELOG.md) and [contribution guide](CONTRIBUTING.md). No open-source license has been assigned to the project itself.
