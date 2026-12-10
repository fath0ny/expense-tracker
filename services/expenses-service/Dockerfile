# Base image resmi Node.js versi LTS, varian alpine (ukurannya kecil/ringan)
FROM node:20-alpine
 
# Direktori kerja di dalam container; semua perintah COPY/RUN berikutnya
# berjalan relatif terhadap folder ini
WORKDIR /app
 
# Copy package.json (dan package-lock.json kalau ada) LEBIH DULU,
# sebelum copy source code. Ini trik caching Docker: kalau nanti hanya
# source code yang berubah, layer "npm install" di bawah tidak perlu
# dijalankan ulang (build jadi lebih cepat).
COPY package*.json ./
 
# Install dependency. --omit=dev supaya devDependencies tidak ikut
# terbawa ke image production (image jadi lebih kecil).
RUN npm install --omit=dev
 
# Baru copy seluruh source code service ke dalam container
COPY . .
 
# Dokumentasi port yang dipakai service ini (tidak otomatis publish,
# hanya metadata/informasi)
EXPOSE 4001
 
# Perintah yang dijalankan saat container start
CMD ["node", "server.js"]