#!/usr/bin/env node

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const fs = require('fs');
const path = require('path');
const { optimize } = require('svgo');

// 获取当前工作目录
const currentDir = process.cwd();

// 配置参数
const CONFIG = {
  svgDir: path.resolve(currentDir, './svgs'),
  newSvgDir: path.resolve(currentDir, './svgs-optimized'),
  outputDir: path.resolve(currentDir, './dist/icons'),
  fontName: 'myicon',
  classPrefix: 'my_icon_',
  targetFile: path.resolve(currentDir, './icon.wxss'),
  // 自定义SVGO配置 (优化SVG)
  svgoConfig: {
    plugins: [
      'removeXMLNS',
      'removeDimensions',
      'removeViewBox',
      'removeTitle',
      'removeDesc',
      'removeDoctype',
      'removeComments',
      'removeMetadata',
      'removeEditorsNSData',
      'removeEmptyAttrs',
      'removeHiddenElems',
      'removeEmptyText',
      'convertStyleToAttrs',
      'convertTransform',
      'cleanupNumericValues',
      'mergePaths',
      'removeUnknownsAndDefaults',
      'removeUselessDefs',
      'removeUselessStrokeAndFill',
      'removeUnusedNS',
      'removeXMLProcInst',
      {
        name: 'removeAttrs',
        params: {
          attrs: [
            'fill', 
            'stroke', 
            'class', 
            'style',
            't',
            'p-id',
            'version',
            'xmlns:xlink'
          ]
        }
      }
    ]
  }
};

// 1. 优化所有SVG文件并保存到新目录
function optimizeSVGs() {
  // 检查SVG目录是否存在
  if (!fs.existsSync(CONFIG.svgDir)) {
    console.error(`❌ 错误: 找不到 svgs 目录: ${CONFIG.svgDir}`);
    console.log(`💡 请确保当前目录下有 svgs 文件夹，并包含SVG文件`);
    process.exit(1);
  }
  
  // 确保新目录存在
  if (!fs.existsSync(CONFIG.newSvgDir)) {
    fs.mkdirSync(CONFIG.newSvgDir, { recursive: true });
  }
  
  const files = fs.readdirSync(CONFIG.svgDir);
  const svgFiles = files.filter(file => path.extname(file) === '.svg');
  
  if (svgFiles.length === 0) {
    console.error(`❌ 错误: 在 ${CONFIG.svgDir} 目录中没有找到SVG文件`);
    console.log(`💡 请将SVG图标文件放入 svgs 目录中`);
    process.exit(1);
  }
  
  console.log(`📁 找到 ${svgFiles.length} 个SVG文件`);
  
  svgFiles.forEach(file => {
    const sourcePath = path.join(CONFIG.svgDir, file);
    const targetPath = path.join(CONFIG.newSvgDir, file);
    const data = fs.readFileSync(sourcePath, 'utf8');
    const result = optimize(data, CONFIG.svgoConfig);
    fs.writeFileSync(targetPath, result.data);
    console.log(`✅ 优化并保存: ${file}`);
  });
}

// 3. 生成小程序专用CSS
function generateWXSS(base64Font) {
  const cssFile = path.join(CONFIG.outputDir, `${CONFIG.fontName}.css`);
  
  if (!fs.existsSync(cssFile)) {
    throw new Error(`CSS 文件未生成: ${cssFile}`);
  }
  
  // 读取生成的CSS
  let cssContent = fs.readFileSync(cssFile, 'utf8');
  
  // 移除不必要的样式块，只保留图标类定义
  cssContent = cssContent.replace(/\[class\^="myicon-"\],\s*\[class\*=" myicon-"\]\s*\{[\s\S]*?\}/g, '');
  
  // 提取图标类定义并替换前缀
  const iconClasses = cssContent.match(/\.\w+-\w+::before\s*{[^}]*}/g) || [];
  const iconCss = iconClasses.map(iconClass => {
    // 将 myicon- 前缀替换为 my_icon_
    return iconClass.replace(/\.myicon-(\w+)::before/g, '.my_icon_$1::before');
  }).join('\n\n');
  
  // 构建小程序专用CSS
  const wxss = `
[class^="${CONFIG.classPrefix}"], 
[class*=" ${CONFIG.classPrefix}"] {
  font-family: "${CONFIG.fontName}" !important;
  speak: never;
  font-style: normal;
  font-weight: normal;
  font-variant: normal;
  text-transform: none;
  line-height: 1;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

${iconCss}

@font-face {
  font-family: "${CONFIG.fontName}";
  src: url('data:font/woff2;charset=utf-8;base64,${base64Font}') format('woff2');
  font-weight: normal;
  font-style: normal;
  font-display: swap;
}
  `.trim();
  
  fs.writeFileSync(CONFIG.targetFile, wxss);
  console.log(`✅ 图标构建完成！输出文件: ${CONFIG.targetFile}`);
}

// 主执行函数
async function main() {
  try {
    console.log('🎨 图标字体生成器');
    console.log(`📂 工作目录: ${currentDir}`);
    console.log(`📁 SVG目录: ${CONFIG.svgDir}`);
    console.log('');
    
    console.log('🔄 开始优化 SVG 文件...');
    optimizeSVGs();
    
    // 动态导入 ESM 模块
    const { default: svgtofont } = await import('svgtofont');
    
    console.log('🔄 生成字体文件...');
    // 确保输出目录存在
    if (!fs.existsSync(CONFIG.outputDir)) {
      fs.mkdirSync(CONFIG.outputDir, { recursive: true });
    }
    
    await svgtofont({
      src: CONFIG.newSvgDir,
      dist: CONFIG.outputDir,
      fontName: CONFIG.fontName,
      css: true,
      outSVGReact: false,
      outSVGPath: false,
      svgicons2svgfont: {
        fontHeight: 1000,
        normalize: true
      },
      website: null,
      cssOptions: {
        cssPath: path.join(CONFIG.outputDir, `${CONFIG.fontName}.css`),
        fileName: CONFIG.fontName,
        fontPath: '',
        fontSize: '16px',
        classNamePrefix: CONFIG.classPrefix,
        cssString: true
      }
    });
    
    console.log('🔄 读取生成的 woff2 文件并转为 base64...');
    const woff2Path = path.join(CONFIG.outputDir, `${CONFIG.fontName}.woff2`);
    if (!fs.existsSync(woff2Path)) {
      throw new Error('WOFF2 文件未生成');
    }
    const woff2Data = fs.readFileSync(woff2Path);
    const base64Font = woff2Data.toString('base64');
    
    console.log('🔄 生成小程序样式文件...');
    generateWXSS(base64Font);
    
    console.log('');
    console.log('✨ 图标字体生成完成！');
    console.log(`📄 样式文件: ${CONFIG.targetFile}`);
    console.log(`📁 字体文件: ${CONFIG.outputDir}`);
    console.log('');
    console.log('💡 使用方法:');
    console.log('   1. 在小程序中引入 icon.wxss 文件');
    console.log('   2. 使用 <view class="my_icon_图标名"></view> 显示图标');
  } catch (error) {
    console.error('❌ 构建失败:', error);
    process.exit(1);
  }
}

// 执行主流程
main();