# Zotero 图片批注拖入思源

从 Zotero 阅读器的批注侧栏或 PDF 正文中，将已框选的图片批注拖到思源的可编辑段落。思源会在该段落下方保存图片，并依次显示两行链接。

- `(pdf)` 打开 PDF，定位到原批注。
- 作者引用链接在 Zotero 文献库中选中对应条目。显示文字由 Zotero 根据条目元数据和批注页码生成。

## 安装

1. 下载 [Zotero 插件安装包](./zotero-siyuan-image-drag.xpi)。在 Zotero 的「工具 → 插件」中打开插件管理菜单，选择从文件安装。
2. 在思源「设置 → 外观 → 代码片段」中新建 JS 片段，将 [思源端脚本](./siyuan/zotero-image-drop.js) 全文粘贴并启用，同时开启 JS 代码片段。
3. 从 Zotero 拖一张图片批注到思源正文，点击图下的两行链接分别检查定位和条目选择。可以保留 Zotero 原有快速复制设置。

已在 Windows 的 Zotero 10.0.8 和思源 3.8.12 上验证。此版本处理单张图片批注。图片保存在思源工作空间的 assets 资源目录。

## 源码

[zotero](./zotero/) 中的 manifest.json 和 bootstrap.js 对应安装包 1.2.1。将这两个文件直接放在 ZIP 根目录并使用 .xpi 扩展名即可重新打包。
