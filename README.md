# Palette from Image · 从图取色

[在线使用 · Open the app](https://missmudodo.github.io/palette-from-image/)

从旅行照片、水彩作品或其他图片中提取主色。选图或拖入图片，调节滑块选择 3–12 色。点击色块可复制十六进制色值，也可以下载带色值的 PNG 色卡、复制 CSS 变量或下载 `palette.css`。图片在浏览器中处理。

Extract a palette from a travel photo, a watercolour painting, or any other image. Choose or drop an image and use the slider to request 3–12 colours. Click a swatch to copy its hex code, download a labelled PNG card, or copy or download CSS custom properties. Images are processed in your browser.

## 截图 · Screenshot

<!-- 在这里放应用截图。Add the app screenshot here. -->

## 本地运行 · Run locally

使用 Node.js 22.12 或更高的 LTS 版本。打开终端中 Vite 显示的网址。

Use Node.js 22.12 or a newer LTS release. Open the URL Vite prints in the terminal.

```sh
npm install
npm run dev
```

运行 `npm run build` 将静态文件输出到 `dist/`。

Run `npm run build` to generate the static site in `dist/`.

## 取色方法 · How it works

Canvas 读取缩小后的图片像素，再用加权 k-means 将相近的 RGB 像素分组。每组的平均颜色就是一个色块，按像素比重从高到低排序。纯色或接近纯色的图片可能只生成少量色块。

Canvas samples pixels from a downscaled image. Weighted k-means groups similar RGB colours, then uses each group's weighted average as a swatch. Swatches are ordered by their share of the sampled pixels. Images with limited colour variation can yield fewer swatches than requested.

## 开发过程 · Development notes

<!-- 留给作者记录开发过程。Reserved for the author's development notes. -->
