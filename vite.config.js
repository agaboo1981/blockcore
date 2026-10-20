const { defineConfig } = require('vite');
const path = require('node:path');

module.exports = defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        docs: path.resolve(__dirname, 'docs.html'),
        developers: path.resolve(__dirname, 'developers.html'),
        explorer: path.resolve(__dirname, 'explorer.html'),
        governance: path.resolve(__dirname, 'governance.html'),
        status: path.resolve(__dirname, 'status.html'),
        terms: path.resolve(__dirname, 'terms.html'),
        privacy: path.resolve(__dirname, 'privacy.html'),
        notfound: path.resolve(__dirname, '404.html')
      }
    }
  }
});
