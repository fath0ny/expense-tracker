pipeline {
    agent any

    environment {
        // definisikan variabel yang dipakai di banyak stage, misal:
        // region AWS, URL registry ECR, account ID, tag image (bisa pakai git commit SHA)
        AWS_REGION = "ap-southeast-3"
        AWS_ACCOUNT_ID = "642504869685"
        ECR_URL_REGISTRY = "${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
        REPO_FRONTEND = "frontend"
        REPO_EXPENSES = "expenses-service"
        REPO_CATEGORIES = "categories-service"
        IMAGE_TAG = "${BUILD_NUMBER}-${GIT_COMMIT.take(7)}"
        ALB_DNS_NAME = "http://expense-tracker-alb-77832374.ap-southeast-3.elb.amazonaws.com"
    }

    stages {
        stage('Checkout') {
          steps {
            // ambil source code terbaru dari repo (biasanya otomatis oleh Jenkins)
            checkout scm
          }
        }

        stage('Build Docker Images') {
          steps {
            // jalankan "docker build" untuk 3 bagian:
            // frontend, expenses-service, categories-service
            sh """
              docker build -t ${REPO_FRONTEND}:latest \\
                --build-arg VITE_EXPENSES_API_URL=${ALB_DNS_NAME} \\
                --build-arg VITE_CATEGORIES_API_URL=${ALB_DNS_NAME} \\
                ./frontend
              docker build -t ${REPO_EXPENSES}:latest ./services/expenses-service
              docker build -t ${REPO_CATEGORIES}:latest ./services/categories-service
            """
          }
        }

        stage('Login to ECR') {
          steps {
            // autentikasi docker ke AWS ECR
            // (pakai "aws ecr get-login-password" di-pipe ke "docker login")
            sh "aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${ECR_URL_REGISTRY}"
          }
        }

        stage('Push Images') {
          steps {
            // docker tag + docker push untuk ketiga image ke ECR masing-masing
            sh """
              docker tag ${REPO_FRONTEND}:latest ${ECR_URL_REGISTRY}/${REPO_FRONTEND}:${IMAGE_TAG}
              docker push ${ECR_URL_REGISTRY}/${REPO_FRONTEND}:${IMAGE_TAG}

              docker tag ${REPO_EXPENSES}:latest ${ECR_URL_REGISTRY}/${REPO_EXPENSES}:${IMAGE_TAG}
              docker push ${ECR_URL_REGISTRY}/${REPO_EXPENSES}:${IMAGE_TAG}

              docker tag ${REPO_CATEGORIES}:latest ${ECR_URL_REGISTRY}/${REPO_CATEGORIES}:${IMAGE_TAG}
              docker push ${ECR_URL_REGISTRY}/${REPO_CATEGORIES}:${IMAGE_TAG}
            """
          }
        }

        stage('Deploy to ECS') {
          when {
            branch 'master'
          }
          steps {
            sh "bash scripts/deploy-ecs.sh expense-tracker-cluster frontend-service-n6k43cuj ecs/task-def-frontend.json frontend ${ECR_URL_REGISTRY}/${REPO_FRONTEND}:${IMAGE_TAG}"
            sh "bash scripts/deploy-ecs.sh expense-tracker-cluster expenses-service-4xbf10pm ecs/task-def-expenses-service.json expenses-service ${ECR_URL_REGISTRY}/${REPO_EXPENSES}:${IMAGE_TAG}"
            sh "bash scripts/deploy-ecs.sh expense-tracker-cluster categories-service-p7l1vhev ecs/task-def-categories-service.json categories-service ${ECR_URL_REGISTRY}/${REPO_CATEGORIES}:${IMAGE_TAG}"
          }
        }
    }
}