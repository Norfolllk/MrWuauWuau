output "url" {
  value = "http://${aws_lb.api.dns_name}"
}

output "cluster_name" {
  value = aws_ecs_cluster.main.name
}

output "service_name" {
  value = aws_ecs_service.api.name
}

output "task_definition" {
  value = aws_ecs_task_definition.api.arn
}
