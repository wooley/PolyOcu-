# PolyOcu - 本地图片浏览和管理系统

PolyOcu 是一个基于 Electron 的本地图片浏览和管理系统。它旨在提供快速的图片浏览体验，并允许用户为图片添加文本描述和标签，方便管理和检索。

## 功能特性

*   **快速图片浏览**: 高效加载和显示本地图片。
*   **文本描述编辑**: 为每张图片添加、编辑和保存自定义描述。
*   **标签管理**: 创建自定义标签，并为单张或多张图片添加/移除标签。
*   **目录树视图**: 在侧边栏显示已添加图片文件夹的目录结构，并可按目录筛选图片。
*   **从 TXT 导入描述**: 支持从与图片同名的 `.txt` 文件中自动导入图片描述。
*   **批量操作**: (待开发)
*   **Electron 桌面应用**: 跨平台支持 (Windows, macOS, Linux)。
*   **SQLite 本地存储**: 所有图片元数据 (描述、标签、目录信息) 安全存储在本地数据库中。

## 技术栈

*   **前端**: HTML, CSS, JavaScript
*   **应用框架**: Electron
*   **后端/数据库**: Node.js, SQLite3

## 目录结构

```
PolyOcu/
├── src/
│   ├── main/
│   │   ├── main.js         # Electron主进程，应用入口
│   │   ├── preload.js      # 预加载脚本，桥接主进程和渲染进程
│   │   └── database.js     # 数据库操作模块 (SQLite)
│   │
│   └── renderer/
│       ├── index.html      # 应用主页面
│       ├── renderer.js     # 渲染进程脚本，处理UI交互
│       └── style.css       # 样式表
│
├── database/
│   └── polyocu.sqlite    # SQLite 数据库文件存放位置
│
├── logo/
│   └── logo.png          # 应用Logo图片 (请替换为您的实际Logo)
│
├── package.json          # 项目配置和依赖
├── README.md             # 项目说明文件
```

## 如何运行

1.  **克隆仓库 (如果适用) 或进入项目目录: **
    ```bash
    cd D:\PolyOcu
    ```

2.  **安装依赖:**
    ```bash
    npm install
    ```

3.  **启动应用:**
    ```bash
    npm start
    ```

    应用启动后，您会看到 PolyOcu 的主界面。

## 如何使用

1.  **添加图片文件夹:**
    *   点击侧边栏左下角的 `⚙️` (设置) 按钮。
    *   在弹出的设置面板中，点击 "添加图片文件夹" 按钮。
    *   选择您希望导入图片的根目录。应用将递归扫描该目录下的所有图片文件并添加到数据库中。

2.  **浏览图片:**
    *   图片将显示在主内容区域的网格中。
    *   点击侧边栏中的目录树节点可以筛选显示特定目录下的图片。

3.  **编辑图片描述:**
    *   点击任意图片，进入图片详情视图。
    *   在描述文本框中输入或修改描述。
    *   点击 "保存描述" 按钮保存更改。

4.  **从 TXT 文件导入描述:**
    *   确保在图片文件所在的目录中，有一个与图片同名的 `.txt` 文件 (例如，`my_image.jpg` 对应 `my_image.txt`)，其中包含您希望导入的描述文本。
    *   在图片详情视图中，点击 "从TXT导入描述" 按钮。

5.  **标签管理:**
    *   在侧边栏的 "标签管理" 部分，输入新标签名并点击 "添加标签"。
    *   在图片详情视图中，点击标签可以为当前图片添加或移除该标签。

## 如何打包发布 (Windows 示例)

要将您的 Electron 应用打包成可执行文件，您可以使用 `electron-builder` 或 `electron-packager` 等工具。这里以 `electron-builder` 为例：

1.  **安装 `electron-builder`:**
    ```bash
    npm install electron-builder --save-dev
    ```

2.  **在 `package.json` 中添加配置:**
    在 `package.json` 文件中添加 `build` 字段，例如：
    ```json
    {
      "name": "polyocu",
      "version": "1.0.0",
      "description": "本地图片浏览和管理系统",
      "main": "src/main/main.js",
      "scripts": {
        "start": "electron .",
        "test": "echo \"Error: no test specified\" && exit 1",
        "dist": "electron-builder"
      },
      "build": {
        "appId": "com.yourcompany.polyocu",
        "productName": "PolyOcu",
        "directories": {
          "output": "dist"
        },
        "files": [
          "./src/**",
          "./database/**",
          "./logo/**",
          "./package.json"
        ],
        "win": {
          "target": "nsis",
          "icon": "./logo/icon.ico"  // 请替换为您的Windows图标文件
        },
        "mac": {
          "target": "dmg",
          "icon": "./logo/icon.icns" // 请替换为您的macOS图标文件
        },
        "linux": {
          "target": "AppImage",
          "icon": "./logo/icon.png"  // 请替换为您的Linux图标文件
        }
      },
      "keywords": [],
      "author": "",
      "license": "ISC",
      "type": "commonjs",
      "dependencies": {
        "electron": "^38.1.2",
        "sqlite3": "^5.1.7"
      },
      "devDependencies": {
        "electron-builder": "^24.9.1" // 确保版本匹配
      }
    }
    ```
    **注意:**
    *   `appId` 和 `productName` 请根据您的实际情况修改。
    *   `icon` 路径需要指向您准备好的图标文件。
    *   `files` 字段确保包含了所有需要打包的文件和目录。

3.  **创建图标文件:**
    *   为 Windows 创建 `icon.ico` (例如，使用在线工具将 `logo.png` 转换为 `.ico` 格式)。
    *   为 macOS 创建 `icon.icns`。
    *   为 Linux 创建 `icon.png`。
    *   将这些图标文件放置在 `logo/` 目录下。

4.  **运行打包命令:**
    ```bash
    npm run dist
    ```
    打包完成后，可执行文件会生成在项目根目录下的 `dist` 文件夹中。

## 待办事项

*   实现批量添加/移除标签功能。
*   优化图片加载性能，例如懒加载、虚拟滚动。
*   实现图片删除功能。
*   实现 AI 自动生成描述功能 (集成外部 AI API)。
*   用户界面主题切换。

## 贡献

欢迎任何形式的贡献！如果您有任何建议或发现 Bug，请提交 Issue 或 Pull Request。
