variable "region" {
  type    = string
  default = "us-east-1"
}

variable "entorno" {
  type    = string
  default = "prod"
}

variable "vpc_cidr" {
  type    = string
  default = "10.20.0.0/16"
}

variable "image" {
  type        = string
  description = "URI de la imagen del API en ECR"
}

variable "db_password" {
  type      = string
  sensitive = true
}

variable "db_password_secret_arn" {
  type = string
}

variable "jwt_secret_arn" {
  type = string
}

variable "admin_token_arn" {
  type = string
}

variable "public_url" {
  type    = string
  default = "https://golosinas.example.com"
}

variable "cors_origins" {
  type    = string
  default = "https://golosinas.example.com"
}

variable "certificate_arn" {
  type    = string
  default = ""
}

variable "encryption_key_secret_arn" {
  type = string
}

variable "admin_password_secret_arn" {
  type = string
}
