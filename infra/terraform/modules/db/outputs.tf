output "endpoint" {
  value = aws_db_instance.golosinas.address
}

output "port" {
  value = aws_db_instance.golosinas.port
}

output "database" {
  value = aws_db_instance.golosinas.db_name
}
