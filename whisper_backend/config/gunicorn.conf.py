
# Gunicorn configuration for production deployment

bind = "0.0.0.0:5000"
workers = 2
worker_class = "sync"
worker_connections = 1000
threads = 4
timeout = 300
keepalive = 60
max_requests = 1000
max_requests_jitter = 100
preload_app = True

# Logging
loglevel = "info"
accesslog = "-"
errorlog = "-"
access_log_format = '%(h)s %(l)s %(u)s %(t)s "%(r)s" %(s)s %(b)s "%(f)s" "%(a)s" %(D)s'

# Process naming
proc_name = "whisper-backend"

# Memory management
worker_tmp_dir = "/dev/shm"

# Security
limit_request_line = 0
limit_request_field_size = 0

# Performance tuning for AI workloads
worker_rlimit_nofile = 65535
