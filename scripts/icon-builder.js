import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const fs = require('fs');
const path = require('path');
const { optimize } = require('svgo');

// 配置参数
const CONFIG = {
  svgDir: path.resolve('./src/svgs'),
  newSvgDir: path.resolve('./src/newSvgs'),
  outputDir: path.resolve('./dist/icons'),
  fontName: 'myicon',
  classPrefix: 'my_icon_',
  targetFile: path.resolve('./styles/icon.wxss'),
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
  // 确保新目录存在
  if (!fs.existsSync(CONFIG.newSvgDir)) {
    fs.mkdirSync(CONFIG.newSvgDir, { recursive: true });
  }
  
  const files = fs.readdirSync(CONFIG.svgDir);
  files.forEach(file => {
    if (path.extname(file) === '.svg') {
      const sourcePath = path.join(CONFIG.svgDir, file);
      const targetPath = path.join(CONFIG.newSvgDir, file);
      const data = fs.readFileSync(sourcePath, 'utf8');
      const result = optimize(data, CONFIG.svgoConfig);
      fs.writeFileSync(targetPath, result.data);
      console.log(`✅ 优化并保存: ${file}`);
    }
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
  
  // 提取图标类定义（.icon-name::before { content: "..." }）
  const iconClasses = cssContent.match(/\.\w+-\w+::before\s*{[^}]*}/g) || [];
  const iconCss = iconClasses.join('\n\n');
  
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
    
    console.log('✨ 所有操作已完成！');
  } catch (error) {
    console.error('❌ 构建失败:', error);
    process.exit(1);
  }
}

// 执行主流程
main();