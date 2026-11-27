variable "region" {
  type    = string
  default = "us-east-1"
}

variable "entorno" {
  type    = string
  default = "prod"
}

variable "image" {
  type        = string
  description = "Imagen del API (ECR)"
}

variable "vpc_id" {
  type = string
}

variable "public_subnet_ids" {
  type = list(string)
}

variable "private_subnet_ids" {
  type = list(string)
}

variable "security_group_ids" {
  type = list(string)
}

variable "db_host" {
  type = string
}

variable "db_name" {
  type    = string
  default = "golosinas"
}

variable "db_user" {
  type    = string
  default = "golosinas"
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

variable "encryption_key_secret_arn" {
  type = string
}

variable "admin_password_secret_arn" {
  type = string
}

variable "desired_count" {
  type    = number
  default = 2
}

variable "cpu" {
  type    = number
  default = 512
}

variable "memory" {
  type    = number
  default = 1024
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
  type        = string
  description = "ARN del certificado ACM para HTTPS (opcional)"
  default     = ""
}
