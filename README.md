# 春秋 · 一季一会

[翻开作品集](https://2006chunqiu.github.io/chunqiu/)　·　[七件作品](https://2006chunqiu.github.io/chunqiu/?proj=1)　·　[秋日沉淀](https://2006chunqiu.github.io/chunqiu/?season=autumn)　·　[联系我](https://2006chunqiu.github.io/chunqiu/?tab=au-contact)

我是春秋，在设计与代码之间，边学边做。沿着同一座桥，看春花开，也看秋叶落。

[![春日生长，点击进入作品集](preview/hero-spring.jpg)](https://2006chunqiu.github.io/chunqiu/)

## 两卷山水

**春日生长**　从 [关于我](https://2006chunqiu.github.io/chunqiu/?view=spring) 读起，看看我的学习足迹、屏幕之外的爱好和七件作品。

**秋日沉淀**　从 [学年成绩](https://2006chunqiu.github.io/chunqiu/?view=autumn) 出发，了解我的竞赛成果和开发流程，或写信给我。

- 点左下角的春或秋换季。在封面向下滚动或上滑进入当前一卷。
- 选择右下角的“春秋对照”，拖动分界线看同一处湖光山色。
- 右上角可以开启环境音乐。回到封面，轻点湖面会响起琴音。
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

互动预览仅在当前页面运行。天气和通知使用示例数据，重描用两季插画演示对比效果。点击“打开项目”可访问完整应用。

[![重描互动预览](preview/spring-work-7.jpg)](https://2006chunqiu.github.io/chunqiu/?proj=7)

## 一处风景，两种季节

[![春秋对照](preview/compare.jpg)](https://2006chunqiu.github.io/chunqiu/)

[![秋日沉淀](preview/autumn-view.jpg)](https://2006chunqiu.github.io/chunqiu/?view=autumn)

## 开发与部署

使用原生 HTML、CSS 和 JavaScript，无构建步骤。GitHub Pages 从 `main` 分支根目录发布。预览可运行 `python -m http.server 8000`，随后访问 [localhost:8000](http://localhost:8000/)。

- `index.html` 包含双季封面、八个栏目和七个互动预览。
- `style.css` 负责排版、动效以及[竖屏布局](preview/hero-mobile.jpg)，支持系统的减少动态效果设置。
- `portfolio.js` 维护路由、键盘与触屏操作、项目数据和互动预览。可使用 `?season=autumn`、`?view=spring`、`?tab=sp-learn` 或 `?proj=3` 直接访问。
- `sound.js` 使用 Web Audio 在浏览器中合成声音，仅在用户开启后播放。
- `assets/` 存放两季的横竖版插画、标志与网页字体。插画由 AI 辅助创作。标题使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 字体子集，遵循 [SIL Open Font License 1.1](assets/OFL.txt)。

作品集无后端，不会上传预览中的输入内容。联系方式为 [3402990356@qq.com](mailto:3402990356@qq.com)。
