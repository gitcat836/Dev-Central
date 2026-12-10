import { defineConfig } from 'vite';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
const __dirname = dirname(fileURLToPath(import.meta.url));
export default defineConfig({
  root: '.',
  publicDir: 'public',
  server: { port: 5173, open: true, proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } } },
  preview: { port: 4173 },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: { input: {
      main: resolve(__dirname, 'index.html'),
      payment: resolve(__dirname, 'payment.html'),
      giveaways: resolve(__dirname, 'giveaways.html'),
      showcase: resolve(__dirname, 'showcase.html'),
      contact: resolve(__dirname, 'contact.html'),
      apply: resolve(__dirname, 'apply.html'),
      tos: resolve(__dirname, 'tos.html'),
      privacy: resolve(__dirname, 'privacy.html'),
      refunds: resolve(__dirname, 'refunds.html'),
      login: resolve(__dirname, 'login.html'),
      account: resolve(__dirname, 'account.html'),
      orders: resolve(__dirname, 'orders.html'),
      myGiveaways: resolve(__dirname, 'my-giveaways.html'),
      settings: resolve(__dirname, 'settings.html'),
      cart: resolve(__dirname, 'cart.html'),
      checkout: resolve(__dirname, 'checkout.html'),
      receipt: resolve(__dirname, 'receipt.html')
    } }
  }
});
