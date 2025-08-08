# 图标字体生成器使用说明

## 安装

```bash
npm install -g .
```

## 使用方法

### 1. 准备SVG文件
在任意目录下创建 `svgs` 文件夹，并放入SVG图标文件：

```
your-project/
├── svgs/
│   ├── home.svg
│   ├── user.svg
│   ├── settings.svg
│   └── search.svg
└── ...
```

### 2. 运行生成命令
在项目目录下运行：

```bash
generate
```

### 3. 查看生成的文件
命令执行完成后，会在当前目录生成以下文件：

```
your-project/
├── svgs/                    # 原始SVG文件
├── svgs-optimized/          # 优化后的SVG文件
├── dist/
│   └── icons/              # 字体文件
│       ├── myicon.woff2
│       ├── myicon.woff
│       ├── myicon.ttf
│       ├── myicon.eot
│       └── myicon.svg
└── icon.wxss               # 小程序样式文件
```

### 4. 在小程序中使用

1. 将 `icon.wxss` 文件复制到小程序项目中
2. 在页面中引入样式文件
3. 使用图标：

```html
<view class="my_icon_home"></view>
<view class="my_icon_user"></view>
<view class="my_icon_member"></view>
<view class="my_icon_settings"></view>
<view class="my_icon_search"></view>
```

**注意：** SVG文件名会自动转换为CSS类名，使用 `my_icon_` 前缀
- `home.svg` → `my_icon_home`
- `user.svg` → `my_icon_user`
- `member.svg` → `my_icon_member`

## 注意事项

- SVG文件名会转换为CSS类名（如：`home.svg` → `my_icon_home`）
- 原始SVG文件不会被修改，优化后的文件保存在 `svgs-optimized` 目录
- 生成的样式文件包含base64编码的字体数据，可以直接使用
- 支持所有常见的SVG文件格式

## 错误处理

如果遇到错误，请检查：
1. 当前目录下是否有 `svgs` 文件夹
2. `svgs` 文件夹中是否有SVG文件
3. SVG文件格式是否正确 