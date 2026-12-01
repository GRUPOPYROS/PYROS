import {ESLint} from 'eslint';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [{
    name: 'pyros-lint-al-editar',
    apply: 'serve',
    async handleHotUpdate({file}) {
      if (!/[/\\]src[/\\].*\.[cm]?[jt]sx?$/.test(file)) return;
      const lint = new ESLint();
      const results = await lint.lintFiles(file);
      if (results.some(result => result.errorCount > 0)) {
        const formatter = await lint.loadFormatter('stylish');
        throw new Error(await formatter.format(results));
      }
    }
  }]
});
