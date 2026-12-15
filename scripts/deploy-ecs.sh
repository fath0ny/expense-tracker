#!/bin/bash
set -e  # langsung berhenti kalau ada command yang gagal (exit code != 0)

# ============================================
# Script generik untuk deploy 1 service ke ECS.
# Dipanggil dengan 5 argumen:
#   $1 = nama cluster ECS
#   $2 = nama service ECS
#   $3 = path file task-definition JSON (template, tanpa tag image final)
#   $4 = nama container di dalam task definition
#   $5 = URI image lengkap (termasuk tag), misal:
#        <account_id>.dkr.ecr.<region>.amazonaws.com/expense-tracker-frontend:ab12cd3
#
# Contoh pemanggilan:
#   ./deploy-ecs.sh expense-tracker-cluster frontend-service \
#       ecs/task-def-frontend.json frontend <image-uri>
# ============================================

CLUSTER_NAME=$1
SERVICE_NAME=$2
TASK_DEF_FILE=$3
CONTAINER_NAME=$4
IMAGE_URI=$5
AWS_REGION=${AWS_REGION:-ap-southeast-3}  # fallback kalau env var belum di-set

if [ -z "$CLUSTER_NAME" ] || [ -z "$SERVICE_NAME" ] || [ -z "$TASK_DEF_FILE" ] || [ -z "$CONTAINER_NAME" ] || [ -z "$IMAGE_URI" ]; then
  echo "Usage: $0 <cluster> <service> <task-def-file> <container-name> <image-uri>"
  exit 1
fi

echo ">> Menyiapkan task definition untuk $SERVICE_NAME dengan image: $IMAGE_URI"

# Buat file sementara, isi "image" di-replace sesuai tag yang baru di-push.
# jq dipakai supaya aman secara JSON (bukan sekadar text replace via sed).
TMP_TASK_DEF=$(mktemp)
jq --arg CONTAINER_NAME "$CONTAINER_NAME" \
   --arg IMAGE_URI "$IMAGE_URI" \
   '(.containerDefinitions[] | select(.name == $CONTAINER_NAME) | .image) = $IMAGE_URI' \
   "$TASK_DEF_FILE" > "$TMP_TASK_DEF"

echo ">> Registering task definition baru..."

# Register task definition baru ke ECS, lalu ambil ARN-nya langsung dari output
# (--query + --output text supaya hasilnya bisa langsung dipakai variabel bash)
NEW_TASK_DEF_ARN=$(aws ecs register-task-definition \
  --cli-input-json file://"$TMP_TASK_DEF" \
  --region "$AWS_REGION" \
  --query 'taskDefinition.taskDefinitionArn' \
  --output text)

echo ">> Task definition baru: $NEW_TASK_DEF_ARN"

rm -f "$TMP_TASK_DEF"  # bersihkan file sementara

echo ">> Updating service $SERVICE_NAME di cluster $CLUSTER_NAME..."

# Update service supaya pakai revision task definition yang baru.
# --force-new-deployment memastikan ECS benar-benar start task baru,
# bukan cuma "menerima" task definition baru tanpa aksi.
aws ecs update-service \
  --cluster "$CLUSTER_NAME" \
  --service "$SERVICE_NAME" \
  --task-definition "$NEW_TASK_DEF_ARN" \
  --force-new-deployment \
  --region "$AWS_REGION"

echo ">> Deployment untuk $SERVICE_NAME selesai dikirim ke ECS."