# DiffStage

[English](README.md)

把 Git 补丁做成带字幕的代码演示。选出关键改动，调整节奏，导出适合放在合并请求、更新日志或产品演示中的短片。剪辑和渲染都在本机完成。

**[下载源码压缩包](https://github.com/qupengyu0808/diffstage/archive/refs/heads/main.zip)**，解压后双击 `index.html`。也可以在 GitHub 上打开 [index.html](index.html)，点击 **Download raw file** 下载单个网页。无需安装依赖、启动服务器或注册账号。

![三段分镜展示如何修复重试次数问题](docs/preview.png)

## 导入一次真实改动

1. 播放[内置示例](examples/retry.diff)，拖动进度条或点击分镜，查看每一段的增删内容。
2. 在目标仓库执行 `git diff --no-color -U2 HEAD~1 HEAD`。点击「导入」粘贴输出，也可把 UTF-8 补丁或保存过的 JSON 项目拖入网页。
3. 修改标题与字幕，用箭头调整顺序，点击眼睛图标排除无关片段。选择宽屏、方形或竖屏比例。
4. 点击「导出」。页面仅在内存中保存编辑进度，若要继续修改，请在离开前导出 JSON。

| 格式 | 用途 |
| --- | --- |
| MP4 | 24 帧/秒的 H.264 无声短片，最长 120 秒。需要浏览器支持 WebCodecs 的 H.264 编码，建议使用桌面版 Chrome 或 Edge。 |
| HTML | 内置播放、暂停和进度控制的离线播放器。包含所选分镜中的完整代码行，包括画面里因过长而被省略的文字。 |
| PNG | 按原始分辨率保存当前预览帧。 |
| JSON | 保存全部分镜和设置，包括隐藏片段，下次可重新导入。 |

**分享前请核对代码。** 隐藏的片段不会进入播放器或短片。工具不识别或自动遮盖敏感信息。

## 命令行

安装 Node.js 22 或更高版本后，在 DiffStage 源码目录里执行以下命令，即可直接生成可播放的独立 HTML 文件。

```sh
node bin/diffstage.mjs examples/retry.diff --title "重试策略" > replay.html
git -C ../my-project diff --no-color -U2 --cached | node bin/diffstage.mjs > review.html
```

请使用支持 UTF-8 的终端重定向输出。Windows 推荐使用 PowerShell 7.4 或更高版本。输入无效时退出码为 2。命令行输出 HTML，导出 MP4 请使用网页编辑器。

## 检查范围

- 支持普通 unified diff 和 Git 补丁，包括带引号的 UTF-8 路径、重命名和二进制变更摘要。暂不支持合并提交的组合差异和二进制补丁载荷。
- 输入上限 10 万行、4,194,304 个 UTF-16 代码单元，最多生成 120 个片段。大型提交建议限定目录或文件。
- 长补丁按每段最多十行拆分，可能省略未改变的上下文。长行会缩短显示，相邻替换行尽可能聚焦在首个差异处。
- 输出尺寸为 1600 × 900、1080 × 1080 或 900 × 1600。字体和视频编码能力取决于设备。

## 开发

修改 `web/` 或 `lib/` 后，运行 `npm run build` 更新独立网页。运行 `npm run check` 检查网页是否与代码一致并执行测试。运行时无第三方依赖。

[MIT 许可证](LICENSE)
