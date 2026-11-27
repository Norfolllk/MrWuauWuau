terraform {
  required_version = ">= 1.6"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.region
}

module "networking" {
  source   = "../../modules/networking"
  region   = var.region
  entorno  = var.entorno
  vpc_cidr = var.vpc_cidr
}

module "db" {
  source             = "../../modules/db"
  entorno            = var.entorno
  db_password        = var.db_password
  subnet_ids         = module.networking.private_subnet_ids
  security_group_ids = [module.networking.db_security_group_id]
}

module "compute" {
  source                    = "../../modules/compute"
  region                    = var.region
  entorno                   = var.entorno
  image                     = var.image
  vpc_id                    = module.networking.vpc_id
  public_subnet_ids         = module.networking.public_subnet_ids
  private_subnet_ids        = module.networking.private_subnet_ids
  security_group_ids        = [module.networking.api_security_group_id]
  db_host                   = module.db.endpoint
  db_name                   = module.db.database
  db_user                   = "golosinas"
  db_password_secret_arn    = var.db_password_secret_arn
  jwt_secret_arn            = var.jwt_secret_arn
  admin_token_arn           = var.admin_token_arn
  encryption_key_secret_arn = var.encryption_key_secret_arn
  admin_password_secret_arn = var.admin_password_secret_arn
  public_url                = var.public_url
  cors_origins              = var.cors_origins
  certificate_arn           = var.certificate_arn
}

output "api_url" {
  value = module.compute.url
}

output "db_endpoint" {
  value = module.db.endpoint
}
