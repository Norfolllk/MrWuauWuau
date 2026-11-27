# Modulo de base de datos administrada (RDS PostgreSQL).
# El proyecto usa Render (render.yaml) por defecto; este modulo documenta
# el equivalente en AWS para despliegues alternativos.

resource "aws_db_subnet_group" "golosinas" {
  count      = length(var.subnet_ids) > 0 ? 1 : 0
  name       = "golosinas-${var.entorno}"
  subnet_ids = var.subnet_ids
}

resource "aws_db_instance" "golosinas" {
  identifier                = "golosinas-${var.entorno}"
  engine                    = "postgres"
  engine_version            = "16"
  instance_class            = "db.t4g.micro"
  allocated_storage         = 20
  max_allocated_storage     = 100
  storage_encrypted         = true
  db_name                   = "golosinas"
  username                  = "golosinas"
  password                  = var.db_password
  db_subnet_group_name      = length(var.subnet_ids) > 0 ? aws_db_subnet_group.golosinas[0].name : null
  vpc_security_group_ids    = var.security_group_ids
  backup_retention_period   = 7
  skip_final_snapshot       = false
  final_snapshot_identifier = "golosinas-${var.entorno}-final"
  deletion_protection       = false
  apply_immediately         = false
}
