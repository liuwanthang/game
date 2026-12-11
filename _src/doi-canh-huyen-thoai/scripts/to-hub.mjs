// Build xong thì chép dist/ sang thư mục game của trang tổng hợp (mặc định ../../doi-canh-huyen-thoai).
// Chạy: npm run hub
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const target = path.resolve(root, process.argv[2] || '../../doi-canh-huyen-thoai');
fs.mkdirSync(target, { recursive: true });
fs.cpSync(path.join(root, 'dist'), target, { recursive: true });
console.log(`Đã chép bản build vào ${target}`);
