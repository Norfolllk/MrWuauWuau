# Infraestructura

| Carpeta | Contenido |
| --- | --- |
| `docker/dev` | Compose de desarrollo (API + IA, sin PostgreSQL, `USE_MEMORY=true`) |
| `docker/prod` | Compose de produccion (PostgreSQL + API) |
| `k8s/base` | API, web, PostgreSQL (StatefulSet), IA, Ingress, HPA y Secret de ejemplo |
| `terraform/envs/prod` | Composición VPC + RDS + ECS Fargate + ALB |
| `nginx` | Reverse proxy del sitio + API |
| `monitoring` | Prometheus + Alertmanager (scrape del API) |
| `localstack` | Servicios AWS simulados para desarrollo |
| `terraform/modules` | Modulos de red, computo y base de datos |
| `vercel` | Notas de despliegue en Vercel |
| `security` | Firewall / WAF / cabeceras |
| `respaldos` | Politica de respaldos |

Arranque local sin Docker: `npm run dev` (API + sitio en http://localhost:4000).

## Kubernetes

```bash
# Crea el secreto primero (o usa secret.example.yaml con valores reales)
kubectl create namespace golosinas
kubectl -n golosinas create secret generic golosinas-secrets --from-env-file=.env.prod
kubectl apply -k infra/k8s/base
```

## Terraform

```bash
cd infra/terraform/envs/prod
terraform init
terraform plan  -var-file=terraform.tfvars
terraform apply -var-file=terraform.tfvars
```

## Métricas

La API expone `GET /metrics` (Prometheus). `infra/monitoring/prometheus.yml` lo
consume en `api:4000`; en Kubernetes el servicio interno es `golosinas-api:4000`.
