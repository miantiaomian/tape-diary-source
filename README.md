# Tape Diary · 磁带手记

[面条面的磁带架](https://miantiaomian.github.io/tape-diary/?v=19)　·　[素材来源与版权说明](NOTICES.md)

这是一个用磁带收藏听歌回忆的小网站。点一盒磁带，取出后它会立刻缓慢自转。用鼠标或手指转动，翻到背面看看专辑封面。放开手，磁带慢慢转下去。再点一下，透明盒盖打开，手记和照片从磁带下面展开。

![六盒示例磁带](shelf-tickets.png)

盒子里有一张演出地图。停在图钉上，或用手指点一下，盒盖就会显示那座城市的演出票根。点票根可以翻到同城下一场演出。

![示例磁带、盒盖中的票根、地图与纸条](preview.png)

## 源码导览

本仓库展示磁带手记的交互源码，使用六盒虚构的示例磁带。个人手记、现场照片、商业专辑封面和作者的发布服务均未包含在内。

| 文件 | 内容 |
| --- | --- |
| [src/diary.js](src/diary.js) | 取出、惯性、自转、开盒与归位 |
| [src/scene.js](src/scene.js) | 三维模型、材质、旋转和纸条动画 |
| [src/shelf.js](src/shelf.js) | 堆叠的磁带架 |
| [src/atlas.js](src/atlas.js) 和 [src/pins.js](src/pins.js) | 地图投影与图钉交互 |
| [src/ticket.js](src/ticket.js) 和 [src/ticket-shelf.js](src/ticket-shelf.js) | 票根排版和翻页 |
| [src/editor.js](src/editor.js) 和 [src/store.js](src/store.js) | 示例编辑器和本地草稿 |
| [tools/build.cjs](tools/build.cjs) | 将模型、地图和脚本构建为单页 |

## 版权

© 2026 miantiaomian。源码公开供查看，暂未授予第三方再使用、修改、分发或商业使用项目原创内容的许可。第三方组件及公共领域数据分别遵循各自条款。

## English

Tape Diary is a 3D collection of music memories and concert tickets. This repository shows the interface with fictional sample albums. Personal notes, live photos and the private publishing service are excluded.

Source available for viewing. No reuse license is granted for the original code or artwork. Third-party licenses remain in effect. See [NOTICES.md](NOTICES.md).
