# 春秋 · 一季一会

[翻开作品集](https://2006chunqiu.github.io/chunqiu/)　·　[七件作品](https://2006chunqiu.github.io/chunqiu/?proj=1)　·　[秋日沉淀](https://2006chunqiu.github.io/chunqiu/?season=autumn)　·　[联系我](https://2006chunqiu.github.io/chunqiu/?tab=au-contact)

我是春秋，在设计与代码之间，边学边做。从这扇圆窗望出去，有春日檐下的白花，也有秋日枝头的红枫。

[![春日生长，点击进入作品集](preview/hero-spring.jpg)](https://2006chunqiu.github.io/chunqiu/)

## 窗里春秋

**春日生长**　从 [关于我](https://2006chunqiu.github.io/chunqiu/?view=spring) 读起，看看我的学习足迹、屏幕之外的爱好和七件作品。

**秋日沉淀**　从 [学年成绩](https://2006chunqiu.github.io/chunqiu/?view=autumn) 出发，了解我的竞赛成果和开发流程，或写信给我。

- 轻点圆窗换季，或左右拖动画面，让白花与枫叶在指下交替。长按圆窗可以看大图，松开回到封面。
- 在封面向下滚动或上滑入卷。点击内页照片可以翻到下一个栏目。
- 点击封面题字或“写一笔”打开字帖。用手指、鼠标或触控笔写下自己的字，加上落款，保存为 1440 × 2016 的 PNG 花笺。笔迹只在本页保留，刷新后清空。
- “春秋对照”可以在白花与红枫、树冠与庭院两组原始照片间切换。
- 右上角可以开启环境音乐。拖动季节刻度或轻点留白，会有琴音回应。
- 左右方向键可以在封面换季，在内页切换栏目。进入作品区后可左右滑动、使用翻页按钮或打开作品目录。按 Esc 返回封面或关闭弹窗。

## 七件作品

| 作品 | 技术 | 访问 |
| --- | --- | --- |
| [01　个人作品集网站](https://2006chunqiu.github.io/chunqiu/?proj=1) | React · TypeScript · Tailwind | [打开作品集](https://2006chunqiu.github.io/vibe-tools/) |
| [02　待办清单](https://2006chunqiu.github.io/chunqiu/?proj=2) | Zustand · date-fns · LocalStorage | [管理待办](https://2006chunqiu.github.io/vibe-tools/#/todo) |
| [03　Markdown 笔记](https://2006chunqiu.github.io/chunqiu/?proj=3) | react-markdown · Prism · LocalStorage | [写笔记](https://2006chunqiu.github.io/vibe-tools/#/notes) |
| [04　番茄钟](https://2006chunqiu.github.io/chunqiu/?proj=4) | Notification API · Web Audio · LocalStorage | [开始专注](https://2006chunqiu.github.io/vibe-tools/#/pomodoro) |
| [05　天气查询](https://2006chunqiu.github.io/chunqiu/?proj=5) | Open-Meteo API · Geolocation · LocalStorage | [查天气](https://2006chunqiu.github.io/vibe-tools/#/weather) |
| [06　智能通知系统](https://2006chunqiu.github.io/chunqiu/?proj=6) | Codex · AI 辅助开发 · Web | [打开系统](http://218.197.118.44:8848)（需登录） |
| [07　重描 Repaint](https://2006chunqiu.github.io/chunqiu/?proj=7) | DeepSeek · 图像模型 · 浏览器端 | [打开重描](https://2006chunqiu.github.io/repaint/) |

互动预览仅在当前页面运行。天气和通知使用示例数据，重描用两张封面照片演示对比效果。点击“打开项目”可访问完整应用。

[![重描互动预览](preview/spring-work-7.jpg)](https://2006chunqiu.github.io/chunqiu/?proj=7)

## 写一笔

[![临帖与花笺预览](preview/studio.jpg)](https://2006chunqiu.github.io/chunqiu/)

## 秋日沉淀

[![秋日封面](preview/hero-autumn.jpg)](https://2006chunqiu.github.io/chunqiu/?season=autumn)

[![春秋对照](preview/compare.jpg)](https://2006chunqiu.github.io/chunqiu/)

[![秋日沉淀](preview/autumn-view.jpg)](https://2006chunqiu.github.io/chunqiu/?view=autumn)

## 开发与部署

使用原生 HTML、CSS 和 JavaScript，无构建步骤。GitHub Pages 从 `main` 分支根目录发布。预览可运行 `python -m http.server 8000`，随后访问 [localhost:8000](http://localhost:8000/)。

- `index.html` 包含双季封面、八个栏目和七个互动预览。
- `style.css` 负责排版、动效以及[竖屏布局](preview/hero-mobile.jpg)，支持系统的减少动态效果设置。
- `portfolio.js` 维护路由、键盘与触屏操作、项目数据和互动预览。可使用 `?season=autumn`、`?view=spring`、`?tab=sp-learn` 或 `?proj=3` 直接访问。
- `sound.js` 使用 Web Audio 在浏览器中合成声音，仅在用户开启后播放。
- `ink.js` 在 Canvas 中绘制树影、逐笔题字与交互换季效果。`studio.js` 记录本次临写的笔画，在浏览器中合成花笺。
- `assets/` 中的四张原始 JPG 用作封面与内页。封面题字采用 [Zhi Mang Xing](https://github.com/google/fonts/tree/main/ofl/zhimangxing) 的两个字形，内页标题使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 子集。两者均依照 SIL Open Font License 1.1 使用，见 [题字许可](assets/OFL-ZhiMangXing.txt) 和 [内页字体许可](assets/OFL.txt)。

作品集无后端，不会上传预览中的输入内容。联系方式为 [3402990356@qq.com](mailto:3402990356@qq.com)。
