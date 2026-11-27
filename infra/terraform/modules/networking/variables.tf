variable "region" {
  type        = string
  description = "Region AWS"
  default     = "us-east-1"
}

variable "entorno" {
  type        = string
  description = "Nombre del entorno (prod, staging)"
  default     = "prod"
}

variable "vpc_cidr" {
  type        = string
  description = "CIDR de la VPC"
  default     = "10.20.0.0/16"
}
