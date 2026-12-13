const tsJest = require('ts-jest').default.createTransformer();
const importMetaPathPattern = /\bimport\.meta\.(url|dirname|filename)\b/g;
const localRequirePattern =
  /\bconst require = createRequire\(import\.meta\.url\);/;

function prepareSource(sourceText) {
  if (!localRequirePattern.test(sourceText)) {
    return sourceText;
  }
  return sourceText
    .replace(localRequirePattern, 'const requireFromHere = createRequire(import.meta.url);')
    .replace(/\brequire\(/g, 'requireFromHere(');
}

function rewriteImportMeta(result) {
  if (typeof result === 'string') {
    return result.replace(importMetaPathPattern, (_, property) =>
      property === 'dirname'
        ? "require('node:path').dirname(__filename)"
        : '__filename',
    );
  }
  return {
    ...result,
    code: result.code.replace(importMetaPathPattern, (_, property) =>
      property === 'dirname'
        ? "require('node:path').dirname(__filename)"
        : '__filename',
    ),
  };
}

module.exports = {
  getCacheKey(...args) {
    return tsJest.getCacheKey(...args);
  },
  process(sourceText, sourcePath, options) {
    return rewriteImportMeta(
      tsJest.process(prepareSource(sourceText), sourcePath, options),
    );
  },
  async processAsync(sourceText, sourcePath, options) {
    return rewriteImportMeta(
      await tsJest.processAsync(
        prepareSource(sourceText),
        sourcePath,
        options,
      ),
    );
  },
};
