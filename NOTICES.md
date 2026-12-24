# 素材来源与版权说明

© 2026 miantiaomian。项目原创代码、磁带模型、图像和音效仅公开展示，暂未授权再使用。仓库中保留的 Three.js 许可证仅适用于其所覆盖的第三方组件。

- **地图与地名** 使用 [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 公共领域矢量数据，包含 1:50m 陆地、水系和湖泊，以及 [1:10m 地名](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/)。地名有多种语言的写法。使用 `node tools/build-land.cjs --help` 或查看 `tools/build-cities.py` 的说明可重建数据。底图经过简化，适合个人回忆展示。
- **渲染** 使用 Three.js 及其加载器和室内环境模块，保留 [Three.js 许可证](assets/THREE-LICENSE.txt)。使用 esbuild 打包，依赖版本见锁文件。
- **专辑资料与封面** 在点击搜索后，浏览器会将搜索词发送给 [MusicBrainz](https://musicbrainz.org/doc/MusicBrainz_API)。封面链接来自 [Cover Art Archive](https://musicbrainz.org/doc/Cover_Art_Archive/API)。如果查询需要更长时间，也会尝试 [TheAudioDB 免费开发接口](https://www.theaudiodb.com/free_music_api)。备选接口使用服务公开提供的开发编号，主要按艺人搜索。请遵守 [TheAudioDB 服务条款](https://www.theaudiodb.com/docs_terms_of_use.php)，保留来源链接。大规模部署或应用商店分发前需检查适用条件。上线后外部封面可能失效。请仅分享有权展示的内容。
- **示例与个人内容** 六盒演示磁带是虚构的。初始的票根示例使用一场重庆演出的名称、场地和日期。预览图使用演示路线。个人站的真实手记、演出表、现场照片、专辑图片及本机发布服务未打包。
- **磁带与音效** 沿用原项目的 3D 磁带模型和两段轻音效。源码展示版没有录音歌曲或自动播放音乐的功能。

The offline map uses Natural Earth public-domain data. The app embeds Three.js with its MIT notice. Searches send only catalog requests to MusicBrainz and, if needed, TheAudioDB. Remote covers are loaded from the artwork providers by the browser. Keep attribution links and check the linked API terms before deploying. The template contains a cassette model and two sound effects from the project. Personal diary entries, concert photos, songs and private publishing credentials are excluded.
