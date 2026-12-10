# ========================================
# Stage 1: Build
# Tujuan stage ini: meng-compile React (Vite) menjadi file statis
# (HTML/CSS/JS) yang siap di-serve, tanpa perlu Node.js lagi nantinya.
# ========================================
FROM node:20-alpine AS builder
 
WORKDIR /app
 
# ARG = build-time variable, bisa di-override saat "docker build --build-arg ..."
# Ini penting karena Vite "membakar" (inline) env VITE_* ke dalam hasil
# build saat proses build dijalankan, BUKAN saat container jalan nanti.
# Jadi harus di-set sebagai build argument, bukan environment variable
# runtime biasa.
ARG VITE_EXPENSES_API_URL=http://localhost:4001
ARG VITE_CATEGORIES_API_URL=http://localhost:4002

# Jadikan ARG di atas sebagai ENV supaya terbaca oleh proses build Vite
ENV VITE_EXPENSES_API_URL=$VITE_EXPENSES_API_URL
ENV VITE_CATEGORIES_API_URL=$VITE_CATEGORIES_API_URL

# Copy package.json dulu untuk caching layer "npm install"
COPY package*.json ./
RUN npm install

# Copy seluruh source code frontend
COPY . .

# Build React app menjadi static files; hasilnya masuk ke folder /app/dist
RUN npm run build

# ========================================
# Stage 2: Production
# Tujuan stage ini: image akhir yang benar-benar dijalankan/di-deploy.
# Jauh lebih kecil karena tidak membawa Node.js/node_modules,
# hanya nginx + hasil build statis dari stage builder.
# ========================================
FROM nginx:alpine AS production

# Salin hasil build dari stage "builder" ke folder default yang
# dilayani oleh nginx
COPY --from=builder /app/dist /usr/share/nginx/html

# Memberi tahu Docker bahwa container ini akan listen di port 80
EXPOSE 80

# Menjalankan nginx di foreground ("daemon off") supaya container
# tidak langsung exit setelah nginx jalan di background
CMD ["nginx","-g", "daemon off;"]