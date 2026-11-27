# Terraform (AWS)

Despliegue alternativo a Render/Vercel: VPC + RDS PostgreSQL + ECS Fargate + ALB.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `modules/networking` | VPC, subredes públicas/privadas, security groups |
| `modules/db` | RDS PostgreSQL 16 con cifrado y backups |
| `modules/compute` | ECR image, ECS Fargate, ALB y CloudWatch Logs |
| `envs/prod` | Composición de los módulos para producción |

## Uso

```bash
cd infra/terraform/envs/prod
cp terraform.tfvars.example terraform.tfvars   # completa valores
terraform init
terraform plan
terraform apply
```

Los secretos (`DB_PASSWORD`, `JWT_SECRET`, `ADMIN_TOKEN`) se inyectan desde AWS
Secrets Manager. La app no arranca sin `JWT_SECRET` en producción.

> El camino por defecto del proyecto sigue siendo Vercel (web + función API) +
> Render (PostgreSQL) + Docker Compose en `infra/docker/prod`.
