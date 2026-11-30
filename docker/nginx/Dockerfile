FROM nginx:1.25-alpine

# Remove default configuration and insert load balancer configuration
RUN rm /etc/nginx/conf.d/default.conf

COPY nginx.conf /etc/nginx/nginx.conf

# Expose HTTP port 80
EXPOSE 80

# Healthcheck to verify load balancer is up
HEALTHCHECK --interval=10s --timeout=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://127.0.0.1/lb-health || exit 1

CMD ["nginx", "-g", "daemon off;"]

