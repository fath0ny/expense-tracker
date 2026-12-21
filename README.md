# 💸 Expense Tracker — Microservices on AWS ECS

![CI/CD Pipeline](https://github.com/fath0ny/expense-tracker/actions/workflows/placeholder.svg)

Aplikasi expense tracker berbasis **microservices**: frontend React (Vite) yang berkomunikasi dengan dua backend service independen (`expenses-service` dan `categories-service`). Di-deploy ke **AWS ECS (EC2 launch type)** di belakang **Application Load Balancer**, dengan pipeline **CI/CD lewat Jenkins** dan stack **monitoring & observability** penuh (Prometheus, Grafana, Alertmanager).

Kenapa microservices (bukan monolith): untuk mendemonstrasikan arsitektur yang lebih dekat dengan kondisi nyata yaitu dua service backend dengan tanggung jawab berbeda, bisa build, deploy, dan scale secara independen satu sama lain.

 **Live demo:** http://expense-tracker-alb-77832374.ap-southeast-3.elb.amazonaws.com/

![Tampilan aplikasi](docs/screenshots/app-frontend.png)

---

##  Arsitektur

### Alur aplikasi

```mermaid
flowchart LR
    U((User)) --> ALB[Application Load Balancer]
    ALB -->|default path| FE[frontend<br/>nginx, port 80]
    ALB -->|/expenses*| EX[expenses-service<br/>Express, port 4001]
    ALB -->|/categories*| CA[categories-service<br/>Express, port 4002]
    FE -.fetch dari browser.-> CA
    FE -.fetch dari browser.-> EX
```

Frontend adalah SPA statis — fetch ke backend terjadi langsung dari **browser pengguna**, bukan dari server, sehingga URL API di-build ke dalam bundle React saat image di-build (lihat bagian CI/CD).

### Alur CI/CD

```mermaid
flowchart TD
    Dev[Push / PR ke branch develop] --> CI[Jenkins: Build, Test, Push image ke ECR]
    Main[Merge PR ke branch master] --> CICD[Jenkins: Build, Push image ke ECR]
    CICD --> Deploy[Deploy to ECS<br/>register task-def baru + update service]
    CI -.tidak deploy, validasi saja.-> X((selesai))
```

- **`develop`** — tempat kerja berjalan. Tiap push/PR memicu Jenkins untuk build & push image (validasi), **tanpa** menyentuh production.
- **`master`** — basis production. Setelah merge, Jenkins build ulang dan **deploy ke ECS**.

### Alur monitoring

```mermaid
flowchart LR
    subgraph AppInfra[Infrastruktur aplikasi]
        ECS[ECS Container Instance]
        Jenkins[Jenkins EC2]
    end
    subgraph MonEC2[EC2 Monitoring - terpisah]
        Prom[Prometheus]
        Graf[Grafana]
        Alert[Alertmanager]
    end
    ECS -->|scrape metrics| Prom
    Jenkins -->|scrape metrics| Prom
    Prom --> Graf
    Prom --> Alert
    Alert -->|email| User((User))
    You((User via SSM<br/>port forwarding)) -.akses dashboard.-> Graf
    You -.akses.-> Prom
```

Monitoring stack sengaja ditaruh di **EC2 terpisah** — prinsip dasar observability: sistem yang memantau tidak boleh ikut down bersama sistem yang dipantaunya. Dashboard **tidak pernah dipublikasikan ke internet**; akses satu-satunya lewat **AWS SSM Port Forwarding** (nol port terbuka di security group).

---

## Tech Stack

| Komponen | Teknologi | Alasan |
|---|---|---|
| Frontend | React (Vite) | SPA ringan, build cepat |
| Backend | Express.js (Node) | Simpel untuk 2 microservice kecil |
| Container | Docker (multi-stage untuk frontend) | Image produksi kecil, konsisten di semua environment |
| Orkestrasi | AWS ECS (EC2 launch type) | Belajar kontrol penuh infrastruktur (dibanding Fargate yang serverless) |
| Load Balancer | AWS ALB, path-based routing | Satu domain publik untuk 3 komponen berbeda |
| CI/CD | Jenkins (Multibranch Pipeline) | Build, push ke ECR, deploy otomatis ke ECS |
| Registry | AWS ECR | Native terintegrasi dengan ECS/IAM |
| Metrics (app) | `express-prom-bundle` | Expose metric Prometheus otomatis tanpa banyak kode manual |
| Metrics (infra) | Node Exporter, cAdvisor | Standar open-source untuk metric OS & container |
| Monitoring | Prometheus, Grafana, Alertmanager | Stack observability open-source yang paling umum dipakai industri |
| Synthetic monitoring | Blackbox Exporter | Memantau ALB dari sudut pandang user (luar sistem), bukan cuma dari dalam |
| Metrics AWS-native | YACE (yet-another-cloudwatch-exporter) | Metric ALB level load balancer tidak tersedia dari exporter lain manapun |

---

## Struktur Project

```
expense-tracker/
├── ecs/
│   ├── task-def-frontend.json
│   ├── task-def-expenses-service.json
│   └── task-def-categories-service.json
├── frontend/
│   └── src/
│       ├── components/ (ExpenseForm, ExpenseList, Summary)
│       ├── App.jsx, api.js
├── services/
│   ├── expenses-service/
│   └── categories-service/
├── monitoring/
│   ├── docker-compose.yml
│   ├── prometheus.yml
│   ├── alert.rules.yml
│   ├── alertmanager.yml.example   # kredensial asli TIDAK di-commit
│   ├── blackbox.yml
│   └── yace-config.yml
├── scripts/
│   └── deploy-ecs.sh
├── docker-compose.yml              # untuk development lokal
├── Jenkinsfile
└── README.md
```

---

## Cara Menjalankan Secara Lokal

```bash
docker compose up --build
```

Buka `http://localhost:8080`. Frontend akan memanggil `expenses-service` (`localhost:4001`) dan `categories-service` (`localhost:4002`) secara langsung.

---

## Infrastruktur AWS

### Traffic flow & security group boundary

```mermaid
flowchart TB
    Internet((Internet))
    subgraph SG1["🔒 Security Group: alb-sg (inbound 80/443 dari 0.0.0.0/0)"]
        ALB[Application Load Balancer]
    end
    TGF[Target Group: frontend-tg]
    TGE[Target Group: expenses-service-tg]
    TGC[Target Group: categories-service-tg]
    subgraph SG2["🔒 Security Group: ECS instance SG (inbound HANYA dari SG ALB + SG Monitoring)"]
        direction TB
        EC2[EC2 Container Instance - t3.small]
    end

    Internet -->|HTTP 80| ALB
    ALB --> TGF
    ALB -->|path /expenses*| TGE
    ALB -->|path /categories*| TGC
    TGF --> EC2
    TGE --> EC2
    TGC --> EC2
```

Semua 3 task (frontend, expenses-service, categories-service) berjalan di **satu EC2 instance** yang sama, dengan **network mode `host`** untuk kedua backend service (port tetap: 4001/4002) — dipilih supaya Prometheus punya alamat scrape yang pasti, tidak berubah tiap kali ada deployment baru (beda dengan `bridge` + dynamic port yang portnya acak tiap deploy).

### Komponen yang dibutuhkan

- **ECS Cluster** (EC2 launch type, t3.small)
- **Application Load Balancer** + 3 Target Group (routing berbasis path)
- **ECR** — 3 repository (satu per image)
- **IAM Roles**: `ecsTaskExecutionRole` (task execution + pull image + logging), `ecsInstanceRole` (container instance)
- **Security Groups**: terpisah untuk ALB (publik) dan EC2 container instance (dibatasi hanya dari ALB + EC2 monitoring)

---

## CI/CD Pipeline

Pipeline (`Jenkinsfile`) terdiri dari 5 stage:

1. **Checkout** — ambil source code terbaru
2. **Build Docker Images** — build ketiga image; frontend menyertakan `--build-arg` untuk URL ALB (di-bake ke bundle React saat build)
3. **Login to ECR**
4. **Push Images** — tag `${BUILD_NUMBER}-${GIT_COMMIT_SHA}` (bukan `latest`), supaya tiap build punya identitas unik untuk rollback
5. **Deploy to ECS** — hanya jalan di branch `master`; memanggil `scripts/deploy-ecs.sh` 3x (1 per service), yang meng-*update* task definition (substitusi image via `jq`) lalu `update-service --force-new-deployment`

Job Jenkins bertipe **Multibranch Pipeline** — ini penting karena kondisi `when { branch 'master' }` di Jenkinsfile hanya berfungsi kalau Jenkins benar-benar tahu branch mana yang sedang di-build (`BRANCH_NAME`), yang hanya otomatis tersedia di tipe job ini.

---

## Monitoring & Observability

### Dashboard aplikasi (Prometheus + Grafana)

![Application Metrics dashboard](docs/screenshots/grafana-app-metrics.png)

Request rate dan latency p95 per service. Panel **Error rate (status 5xx) menunjukkan "No data"** — bukan dashboard yang rusak, melainkan bukti aplikasi memang defensif: input yang salah selalu direspons `400 Bad Request` (kesalahan sisi klien), bukan `500` (kesalahan sisi server), jadi secara jujur tidak ada datapoint 5xx untuk ditampilkan.

### Dashboard infrastruktur (Node Exporter)

![Node Exporter dashboard](docs/screenshots/grafana-node-exporter.png)

Dashboard komunitas "Node Exporter Full" (ID 1860) — CPU, memory, disk, network dari EC2 container instance.

### Dashboard ALB (CloudWatch Exporter)

![ALB Metrics dashboard](docs/screenshots/grafana-alb-metrics.png)

Request count dan response time **per target group** (`dimension_TargetGroup`), plus HTTP 5xx count di level ELB — melengkapi metric aplikasi dengan sudut pandang load balancer yang tidak bisa didapat dari exporter lain manapun.

### Komponen lengkap

| Komponen | Fungsi |
|---|---|
| Prometheus | Scrape & simpan semua metric, retention 15 hari |
| Grafana | Visualisasi dashboard |
| Alertmanager | Routing notifikasi alert ke email |
| Node Exporter | Metric OS (CPU/memory/disk) di tiap EC2 |
| cAdvisor | Metric per-container di ECS instance |
| Blackbox Exporter | Probe HTTP ke ALB dari luar (synthetic monitoring) |
| YACE | Metric ALB level AWS-native via CloudWatch API |

### Akses

Dashboard **tidak pernah dipublikasikan** — akses satu-satunya lewat SSM Port Forwarding

### Alerting

5 alert rule (ServiceDown, HighErrorRate, HighLatencyP95, HighCPUUsage, HighMemoryUsage) dikirim ke email lewat Alertmanager (SMTP Gmail). Kredensial SMTP **tidak pernah di-commit** — hanya `alertmanager.yml.example` (placeholder) yang di-track git; file asli dibuat manual di server dan masuk `.gitignore`.

---

## Known Limitations / Trade-offs

- **Data in-memory** — restart container = data hilang (tidak ada database persisten)
- **Network mode `host`** — cuma bisa 1 task per service per instance; rolling update tidak bisa jalan berdampingan (ada downtime singkat saat deploy, `minimumHealthyPercent: 0%`)
- **Single EC2 instance** — semua task jalan di 1 instance yang sama; tidak ada high availability di level instance (trade-off yang disengaja untuk skala belajar, bukan production sungguhan)

---

## Lessons Learned

- **Multibranch Pipeline vs Pipeline biasa** — `when { branch '...' }` di Jenkinsfile tidak berfungsi tanpa `BRANCH_NAME`, yang hanya otomatis ada di Multibranch Pipeline.
- **`docker-compose.yml` `command:` menggantikan total, bukan menambah** — override command tanpa menyertakan ulang flag default bisa diam-diam merusak konfigurasi penting (contoh: hampir kehilangan `--config.file` Prometheus).
- **Jangan percaya dokumentasi exporter pihak ketiga 100% tanpa verifikasi** — default path config YACE ternyata beda dari dokumentasi umum untuk versi image yang benar-benar dipakai; `docker inspect` adalah cara paling pasti untuk tahu command sebenarnya yang berjalan.
- **IAM role instance perlu di-refresh (reboot) setelah policy baru ditambahkan** kalau role itu di-attach setelah instance sudah running.
- **Security group untuk static port ≠ dynamic port range** — mengubah dari dynamic ke static host port di ECS mengharuskan rule security group baru, bukan otomatis "lebih permisif" dari rule yang sudah ada.
- **Kredensial sensitif tidak pernah masuk git** — pola `*.example` (placeholder, di-commit) + file asli di-gitignore, dipakai konsisten untuk Alertmanager.
- **Zero-exposed-port monitoring** — SSM Port Forwarding menghilangkan permukaan serangan sepenuhnya untuk dashboard internal, bukan sekadar menguranginya lewat IP whitelist.